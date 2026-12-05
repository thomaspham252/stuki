import os
import sys
import uuid
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import create_access_token
from app.database.session import SessionLocal
from app.models.cart import Cart
from app.models.category import Category
from app.models.order import Order, Payment
from app.models.product import Product, ProductColor, ProductImage, ProductVariant
from app.models.user import User

ORIGIN_HEADERS = {"Origin": "http://localhost:3000"}


@pytest.fixture
def order_test_data():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]
    cat_slug = f"ord-test-cat-{suffix}"
    sku_prefix = f"ORD-TEST-{suffix}"
    created_cart_ids = []
    created_order_ids = []
    created_user_ids = []

    try:
        cat = Category(name=f"Order Test Cat {suffix}", slug=cat_slug)
        db.add(cat)
        db.flush()

        product = Product(
            category_id=cat.id,
            sku=f"{sku_prefix}-PROD",
            slug=f"ord-test-prod-{suffix}",
            name="Áo Polo Order Test",
            base_price=300000,
            sale_price=250000,
            status="active",
        )
        db.add(product)
        db.flush()

        color = ProductColor(
            product_id=product.id,
            name="Xanh Navy",
            hex_code="#0A1F44",
            thumbnail="https://example.com/polo.jpg",
            sort_order=0,
        )
        db.add(color)
        db.flush()

        img = ProductImage(
            product_id=product.id,
            color_id=color.id,
            url="https://example.com/polo-main.jpg",
            sort_order=0,
        )
        db.add(img)

        v1 = ProductVariant(
            product_id=product.id,
            color_id=color.id,
            size="M",
            sku=f"{sku_prefix}-M",
            stock=5,
            price_override=None,  # 250,000đ (< 399k -> +30k ship)
        )
        v2 = ProductVariant(
            product_id=product.id,
            color_id=color.id,
            size="L",
            sku=f"{sku_prefix}-L",
            stock=1,
            price_override=450000,  # 450,000đ (>= 399k -> freeship)
        )
        db.add_all([v1, v2])

        u1 = User(role="customer", status="active")
        db.add(u1)
        db.commit()
        db.refresh(v1)
        db.refresh(v2)
        db.refresh(u1)
        created_user_ids.append(u1.id)

        yield {
            "v1_id": v1.id,
            "v2_id": v2.id,
            "u1_id": u1.id,
            "u1_token": create_access_token(u1.id),
            "created_cart_ids": created_cart_ids,
            "created_order_ids": created_order_ids,
        }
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
        if created_user_ids:
            db.query(User).filter(User.id.in_(created_user_ids)).delete(
                synchronize_session=False
            )
        db.commit()
        db.close()


def _valid_order_payload(idem_key: str | None = None):
    payload = {
        "recipient_name": "Nguyễn Văn Khách",
        "phone": "0987654321",
        "address_line": "10 Phố Huế",
        "province_code": "01",
        "ward_code": "00004",
        "note": "Giao giờ hành chính",
        "payment_method": "cod",
    }
    if idem_key:
        payload["idempotency_key"] = idem_key
    return payload


def test_shipping_config_and_guest_csrf_origin_check():
    client = TestClient(app)

    res_cfg = client.get("/api/v1/orders/shipping-config")
    assert res_cfg.status_code == 200
    cfg_data = res_cfg.json()
    assert cfg_data["freeship_threshold"] == 399000
    assert cfg_data["default_shipping_fee"] == 30000
    assert isinstance(cfg_data["sepay_enabled"], bool)

    # Guest POST /orders without Origin -> 403
    res_no_origin = client.post("/api/v1/orders", json=_valid_order_payload())
    assert res_no_origin.status_code == 403

    # Guest POST /orders with foreign Origin -> 403
    res_evil = client.post(
        "/api/v1/orders",
        headers={"Origin": "https://evil.com"},
        json=_valid_order_payload(),
    )
    assert res_evil.status_code == 403

    # Empty cart with valid Origin -> 400 CART_EMPTY
    res_empty = client.post(
        "/api/v1/orders",
        headers=ORIGIN_HEADERS,
        json=_valid_order_payload(),
    )
    assert res_empty.status_code == 400
    assert res_empty.json()["errors"][0]["code"] == "CART_EMPTY"


def test_guest_cod_order_multi_orders_idempotency_and_isolation(order_test_data):
    guest_a = TestClient(app)
    guest_b = TestClient(app)
    v1_id = order_test_data["v1_id"]
    v2_id = order_test_data["v2_id"]

    # 1. Guest A adds v1 (250k < 399k) and places COD order with Idempotency-Key
    c1 = guest_a.post("/api/v1/cart/items", json={"variant_id": v1_id, "quantity": 1})
    assert c1.status_code == 200
    order_test_data["created_cart_ids"].append(uuid.UUID(c1.json()["id"]))

    idem_key = f"idem-{uuid.uuid4().hex}"
    res_o1 = guest_a.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": idem_key},
        json=_valid_order_payload(),
    )
    assert res_o1.status_code == 201, res_o1.text
    o1 = res_o1.json()
    order_test_data["created_order_ids"].append(o1["id"])

    assert o1["subtotal"] == 250000.0
    assert o1["shipping_fee"] == 30000.0
    assert o1["discount_amount"] == 0.0
    assert o1["total_amount"] == 280000.0
    assert o1["order_status"] == "pending"
    assert o1["payment_status"] == "unpaid"
    assert o1["shipping_status"] == "pending"
    assert o1["province_name"] == "Thành phố Hà Nội"
    assert o1["ward_name"] == "Phường Ba Đình"
    assert len(o1["items"]) == 1

    # Verify guest_order_token cookie attributes
    set_cookie = res_o1.headers.get("set-cookie", "")
    assert "guest_order_token=" in set_cookie
    assert "HttpOnly" in set_cookie
    assert "Path=/" in set_cookie
    assert "SameSite=lax" in set_cookie
    assert "Max-Age=2592000" in set_cookie

    # Verify DB stores SHA-256 hash, NOT raw token, and cart is cleared
    db = SessionLocal()
    try:
        db_order = db.query(Order).filter(Order.id == o1["id"]).first()
        assert db_order.guest_token_hash is not None
        assert len(db_order.guest_token_hash) == 64
        raw_cookie_val = guest_a.cookies.get("guest_order_token")
        assert db_order.guest_token_hash != raw_cookie_val

        db_variant = db.query(ProductVariant).filter(ProductVariant.id == v1_id).first()
        assert db_variant.stock == 4  # 5 - 1

        db_payment = db.query(Payment).filter(Payment.order_id == o1["id"]).first()
        assert db_payment.provider == "cod"
        assert db_payment.status == "pending"
        assert float(db_payment.amount) == 280000.0
    finally:
        db.close()

    # Cart is now empty
    assert guest_a.get("/api/v1/cart").json()["items"] == []

    # 2. Retry with SAME Idempotency-Key -> returns same order, does NOT fail CART_EMPTY or deduct stock
    res_retry = guest_a.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": idem_key},
        json=_valid_order_payload(),
    )
    assert res_retry.status_code == 201
    assert res_retry.json()["order_code"] == o1["order_code"]

    # 3. Guest A places a SECOND order (v2 = 450k >= 399k -> freeship)
    c2 = guest_a.post("/api/v1/cart/items", json={"variant_id": v2_id, "quantity": 1})
    assert c2.status_code == 200
    res_o2 = guest_a.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": f"idem-{uuid.uuid4().hex}"},
        json=_valid_order_payload(),
    )
    assert res_o2.status_code == 201
    o2 = res_o2.json()
    order_test_data["created_order_ids"].append(o2["id"])
    assert o2["shipping_fee"] == 0.0
    assert o2["total_amount"] == 450000.0

    # Guest A sees BOTH orders in GET /api/v1/orders and can view both
    listed_a = guest_a.get("/api/v1/orders").json()
    codes_a = {x["order_code"] for x in listed_a}
    assert o1["order_code"] in codes_a
    assert o2["order_code"] in codes_a
    assert guest_a.get(f"/api/v1/orders/{o1['order_code']}").status_code == 200
    assert guest_a.get(f"/api/v1/orders/{o2['order_code']}").status_code == 200

    # Guest B gets 404 (not 403) when trying to view Guest A's order
    assert guest_b.get(f"/api/v1/orders/{o1['order_code']}").status_code == 404
    assert guest_b.get("/api/v1/orders").json() == []


def test_concurrent_orders_competing_for_last_stock(order_test_data):
    v2_id = order_test_data["v2_id"]  # stock = 1

    c_a = TestClient(app)
    c_b = TestClient(app)

    r_ca = c_a.post("/api/v1/cart/items", json={"variant_id": v2_id, "quantity": 1})
    r_cb = c_b.post("/api/v1/cart/items", json={"variant_id": v2_id, "quantity": 1})
    assert r_ca.status_code == 200
    assert r_cb.status_code == 200
    order_test_data["created_cart_ids"].append(uuid.UUID(r_ca.json()["id"]))
    order_test_data["created_cart_ids"].append(uuid.UUID(r_cb.json()["id"]))

    def place(client: TestClient):
        return client.post(
            "/api/v1/orders",
            headers={**ORIGIN_HEADERS, "Idempotency-Key": f"conc-{uuid.uuid4().hex}"},
            json=_valid_order_payload(),
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(place, c_a)
        f2 = pool.submit(place, c_b)
        res1, res2 = f1.result(), f2.result()

    for r in (res1, res2):
        if r.status_code == 201:
            order_test_data["created_order_ids"].append(r.json()["id"])

    statuses = sorted([res1.status_code, res2.status_code])
    assert statuses == [201, 400], f"Expected [201, 400], got {statuses}"

    db = SessionLocal()
    try:
        v2 = db.query(ProductVariant).filter(ProductVariant.id == v2_id).first()
        assert v2.stock == 0
    finally:
        db.close()


def test_idempotency_key_isolated_between_customers(order_test_data):
    v1_id = order_test_data["v1_id"]
    shared_idem_key = f"shared-{uuid.uuid4().hex}"

    guest_a = TestClient(app)
    guest_b = TestClient(app)

    ra_cart = guest_a.post("/api/v1/cart/items", json={"variant_id": v1_id, "quantity": 1})
    assert ra_cart.status_code == 200
    order_test_data["created_cart_ids"].append(uuid.UUID(ra_cart.json()["id"]))

    res_a = guest_a.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": shared_idem_key},
        json=_valid_order_payload(),
    )
    assert res_a.status_code == 201
    order_a = res_a.json()
    order_test_data["created_order_ids"].append(order_a["id"])

    # Guest B with empty cart sending the SAME Idempotency-Key MUST NOT get Guest A's order
    res_b_empty = guest_b.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": shared_idem_key},
        json=_valid_order_payload(),
    )
    assert res_b_empty.status_code == 400

    # Guest B with their own cart sending the SAME Idempotency-Key creates their own distinct order
    rb_cart = guest_b.post("/api/v1/cart/items", json={"variant_id": v1_id, "quantity": 1})
    assert rb_cart.status_code == 200
    order_test_data["created_cart_ids"].append(uuid.UUID(rb_cart.json()["id"]))

    res_b_own = guest_b.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": shared_idem_key},
        json=_valid_order_payload(),
    )
    assert res_b_own.status_code == 201
    order_b = res_b_own.json()
    order_test_data["created_order_ids"].append(order_b["id"])
    assert order_b["order_code"] != order_a["order_code"]


def test_concurrent_orders_same_cart_different_keys_creates_only_one(order_test_data):
    v1_id = order_test_data["v1_id"]  # stock = 5

    client = TestClient(app)
    r_cart = client.post("/api/v1/cart/items", json={"variant_id": v1_id, "quantity": 2})
    assert r_cart.status_code == 200
    cart_cookie = client.cookies.get("cart_id")
    order_test_data["created_cart_ids"].append(uuid.UUID(r_cart.json()["id"]))

    def place_with_same_cart(idx: int):
        c = TestClient(app)
        c.cookies.set("cart_id", cart_cookie)
        return c.post(
            "/api/v1/orders",
            headers={**ORIGIN_HEADERS, "Idempotency-Key": f"same-cart-{idx}-{uuid.uuid4().hex}"},
            json=_valid_order_payload(),
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(place_with_same_cart, 1)
        f2 = pool.submit(place_with_same_cart, 2)
        res1, res2 = f1.result(), f2.result()

    for r in (res1, res2):
        if r.status_code == 201:
            order_test_data["created_order_ids"].append(r.json()["id"])

    statuses = sorted([res1.status_code, res2.status_code])
    assert statuses == [201, 400], f"Expected [201, 400], got {statuses}"

    db = SessionLocal()
    try:
        v1 = db.query(ProductVariant).filter(ProductVariant.id == v1_id).first()
        assert v1.stock == 3  # 5 - 2 deducted exactly once
    finally:
        db.close()


def test_cancel_cod_order_restocks_once_and_checks_ownership_and_csrf(order_test_data):
    v1_id = order_test_data["v1_id"]  # stock = 5
    guest_a = TestClient(app)
    guest_b = TestClient(app)

    r_cart = guest_a.post("/api/v1/cart/items", json={"variant_id": v1_id, "quantity": 2})
    assert r_cart.status_code == 200
    order_test_data["created_cart_ids"].append(uuid.UUID(r_cart.json()["id"]))

    res_create = guest_a.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": f"cancel-{uuid.uuid4().hex}"},
        json=_valid_order_payload(),
    )
    assert res_create.status_code == 201
    order = res_create.json()
    order_test_data["created_order_ids"].append(order["id"])
    order_code = order["order_code"]

    # 1. Missing Origin on cancel -> 403 CSRF
    r_no_origin = guest_a.post(f"/api/v1/orders/{order_code}/cancel")
    assert r_no_origin.status_code == 403

    # 2. Another guest cannot cancel -> 404
    r_other = guest_b.post(
        f"/api/v1/orders/{order_code}/cancel",
        headers=ORIGIN_HEADERS,
    )
    assert r_other.status_code == 404

    # 3. Concurrent cancel by owner -> only ONE succeeds (200), other gets 400, stock restored once
    guest_cookie = guest_a.cookies.get("guest_order_token")

    def do_cancel():
        c = TestClient(app)
        c.cookies.set("guest_order_token", guest_cookie)
        return c.post(f"/api/v1/orders/{order_code}/cancel", headers=ORIGIN_HEADERS)

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(do_cancel)
        f2 = pool.submit(do_cancel)
        r1, r2 = f1.result(), f2.result()

    assert sorted([r1.status_code, r2.status_code]) == [200, 400]

    db = SessionLocal()
    try:
        v1 = db.query(ProductVariant).filter(ProductVariant.id == v1_id).first()
        assert v1.stock == 5  # restored from 3 back to 5 exactly once
        db_order = db.query(Order).filter(Order.id == order["id"]).first()
        assert db_order.order_status == "cancelled"
    finally:
        db.close()
