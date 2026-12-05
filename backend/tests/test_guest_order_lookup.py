import os
import sys
import uuid

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.core.rate_limit import lookup_ip_limiter, lookup_order_fail_limiter
from app.database.session import SessionLocal
from app.main import app
from app.models.cart import Cart
from app.models.category import Category
from app.models.order import Order
from app.models.product import Product, ProductColor, ProductImage, ProductVariant

ORIGIN_HEADERS = {"Origin": "http://localhost:3000"}


@pytest.fixture(autouse=True)
def reset_lookup_limiters():
    lookup_ip_limiter.clear()
    lookup_order_fail_limiter.clear()
    yield
    lookup_ip_limiter.clear()
    lookup_order_fail_limiter.clear()


@pytest.fixture
def guest_order_fixture():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]
    cat_slug = f"guest-cat-{suffix}"
    sku_prefix = f"GUEST-SKU-{suffix}"
    created_cart_ids = []
    created_order_ids = []
    try:
        cat = Category(name=f"Guest Cat {suffix}", slug=cat_slug)
        db.add(cat)
        db.flush()

        prod = Product(
            category_id=cat.id,
            sku=f"{sku_prefix}-P",
            slug=f"guest-prod-{suffix}",
            name="Áo Thun Guest Test",
            base_price=350000,
            sale_price=290000,
            status="active",
        )
        db.add(prod)
        db.flush()

        col = ProductColor(
            product_id=prod.id,
            name="Trắng",
            hex_code="#FFFFFF",
            thumbnail="https://example.com/t.jpg",
            sort_order=0,
        )
        db.add(col)
        db.flush()

        db.add(
            ProductImage(
                product_id=prod.id,
                color_id=col.id,
                url="https://example.com/t.jpg",
                sort_order=0,
            )
        )
        v = ProductVariant(
            product_id=prod.id,
            color_id=col.id,
            size="M",
            sku=f"{sku_prefix}-M",
            stock=10,
            price_override=290000,
        )
        db.add(v)
        db.commit()
        db.refresh(v)

        c = TestClient(app)
        rc = c.post("/api/v1/cart/items", json={"variant_id": v.id, "quantity": 1})
        assert rc.status_code == 200
        created_cart_ids.append(uuid.UUID(rc.json()["id"]))

        ro = c.post(
            "/api/v1/orders",
            headers={**ORIGIN_HEADERS, "Idempotency-Key": uuid.uuid4().hex},
            json={
                "recipient_name": "Nguyễn Văn Ẩn",
                "phone": "0912345678",
                "address_line": "123 Đường Bí Mật",
                "province_code": "01",
                "ward_code": "00004",
                "note": "Ghi chú riêng tư của khách",
                "payment_method": "cod",
            },
        )
        assert ro.status_code == 201, ro.text
        order = ro.json()
        created_order_ids.append(order["id"])

        yield {"client": c, "order": order}
    finally:
        if created_order_ids:
            db.query(Order).filter(Order.id.in_(created_order_ids)).delete(
                synchronize_session=False
            )
        if created_cart_ids:
            db.query(Cart).filter(Cart.id.in_(created_cart_ids)).delete(
                synchronize_session=False
            )
        db.query(Product).filter(Product.sku.like(f"{sku_prefix}%")).delete(
            synchronize_session=False
        )
        db.query(Category).filter(Category.slug == cat_slug).delete(
            synchronize_session=False
        )
        db.commit()
        db.close()


def test_guest_orders_list_and_lookup_privacy(guest_order_fixture):
    guest_client = guest_order_fixture["client"]
    order = guest_order_fixture["order"]

    # 1. Cookie-based /orders works without login
    list_res = guest_client.get("/api/v1/orders")
    assert list_res.status_code == 200
    assert any(o["order_code"] == order["order_code"] for o in list_res.json())

    # 2. Public /lookup without Origin -> 403 CSRF
    anon = TestClient(app)
    no_origin_res = anon.post(
        "/api/v1/orders/lookup",
        json={"order_code": order["order_code"], "phone": "0912345678"},
    )
    assert no_origin_res.status_code == 403

    # 3. Valid lookup returns masked phone/address and omits recipient_name, note, sepay_qr
    ok_res = anon.post(
        "/api/v1/orders/lookup",
        headers=ORIGIN_HEADERS,
        json={"order_code": f"#{order['order_code']}", "phone": "0912345678"},
    )
    assert ok_res.status_code == 200
    body = ok_res.json()
    assert body["order_code"] == order["order_code"]
    assert body["masked_phone"] == "091****678"
    assert "123 Đường Bí Mật" not in body["masked_address"]
    assert body["masked_address"].startswith("***, ")
    assert "recipient_name" not in body
    assert "note" not in body
    assert "sepay_qr" not in body
    assert len(body["items"]) == 1
    assert body["total_amount"] == order["total_amount"]

    # 4. Cannot cancel order without guest_order_token cookie
    cancel_res = anon.post(
        f"/api/v1/orders/{order['order_code']}/cancel",
        headers=ORIGIN_HEADERS,
    )
    assert cancel_res.status_code == 404


def test_lookup_unified_error_and_spoofed_xff_cannot_bypass_limit(guest_order_fixture):
    order = guest_order_fixture["order"]
    anon = TestClient(app)

    wrong_code = anon.post(
        "/api/v1/orders/lookup",
        headers={**ORIGIN_HEADERS, "X-Forwarded-For": "10.0.0.1"},
        json={"order_code": "STK999999ZZZZZZ", "phone": "0912345678"},
    )
    wrong_phone = anon.post(
        "/api/v1/orders/lookup",
        headers={**ORIGIN_HEADERS, "X-Forwarded-For": "10.0.0.2"},
        json={"order_code": order["order_code"], "phone": "0988888888"},
    )
    assert wrong_code.status_code == 404
    assert wrong_phone.status_code == 404
    assert wrong_code.json() == wrong_phone.json()
    assert wrong_code.json()["errors"][0]["code"] == "ORDER_LOOKUP_NOT_FOUND"

    # Continue sending spoofed X-Forwarded-For values up to IP limit (30/60s);
    # use distinct non-existent codes so per-order_code limit (5) is not hit first.
    for i in range(3, 31):
        r = anon.post(
            "/api/v1/orders/lookup",
            headers={**ORIGIN_HEADERS, "X-Forwarded-For": f"10.0.0.{i}"},
            json={"order_code": f"STK999999ZZ{i:04d}", "phone": "0912345678"},
        )
        assert r.status_code == 404

    blocked = anon.post(
        "/api/v1/orders/lookup",
        headers={**ORIGIN_HEADERS, "X-Forwarded-For": "10.0.0.99"},
        json={"order_code": order["order_code"], "phone": "0912345678"},
    )
    assert blocked.status_code == 429
    assert blocked.json()["errors"][0]["code"] == "RATE_LIMITED"


def test_lookup_per_order_code_fail_limit_blocks_across_ips(guest_order_fixture, monkeypatch):
    order = guest_order_fixture["order"]
    anon = TestClient(app)
    ip_counter = {"n": 0}

    def fake_extract_ip(_req):
        ip_counter["n"] += 1
        return f"203.0.113.{ip_counter['n']}"

    monkeypatch.setattr("app.api.v1.endpoints.orders.extract_client_ip", fake_extract_ip)

    for _ in range(5):
        r = anon.post(
            "/api/v1/orders/lookup",
            headers=ORIGIN_HEADERS,
            json={"order_code": order["order_code"], "phone": "0988888888"},
        )
        assert r.status_code == 404

    # 6th attempt from a brand-new IP must still be blocked for this order_code
    blocked = anon.post(
        "/api/v1/orders/lookup",
        headers=ORIGIN_HEADERS,
        json={"order_code": order["order_code"], "phone": "0912345678"},
    )
    assert blocked.status_code == 429
    assert blocked.json()["errors"][0]["code"] == "RATE_LIMITED"
