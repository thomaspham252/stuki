import os
import sys
import uuid
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.core.config import settings
from app.core.security import create_access_token
from app.database.session import SessionLocal
from app.main import app
from app.models.cart import Cart
from app.models.category import Category
from app.models.order import Order, Payment
from app.models.product import Product, ProductColor, ProductImage, ProductVariant
from app.models.user import User
from app.models.user_profile import UserProfile

ORIGIN_HEADERS = {"Origin": "http://localhost:3000"}
TEST_SEPAY_KEY = "admin-test-sepay-key"
TEST_BANK_CODE = "BIDV"
TEST_ACC = "0000000004"


@pytest.fixture
def admin_orders_data(monkeypatch):
    monkeypatch.setattr(settings, "SEPAY_API_KEY", TEST_SEPAY_KEY)
    monkeypatch.setattr(settings, "SEPAY_BANK_CODE", TEST_BANK_CODE)
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NUMBER", TEST_ACC)
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NAME", "HO KINH DOANH TEST STUKI")

    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]
    cat_slug = f"adm-ord-cat-{suffix}"
    sku_prefix = f"ADM-ORD-{suffix}"
    created_cart_ids = []
    created_order_ids = []
    created_user_ids = []
    created_tx_ids = []

    try:
        cat = Category(name=f"Admin Order Cat {suffix}", slug=cat_slug)
        db.add(cat)
        db.flush()

        product = Product(
            category_id=cat.id,
            sku=f"{sku_prefix}-PROD",
            slug=f"adm-ord-prod-{suffix}",
            name="Áo Khoác Admin Order Test",
            base_price=500000,
            sale_price=450000,
            status="active",
        )
        db.add(product)
        db.flush()

        color = ProductColor(
            product_id=product.id,
            name="Đen",
            hex_code="#111111",
            thumbnail="https://example.com/a.jpg",
            sort_order=0,
        )
        db.add(color)
        db.flush()

        db.add(
            ProductImage(
                product_id=product.id,
                color_id=color.id,
                url="https://example.com/a-main.jpg",
                sort_order=0,
            )
        )

        v1 = ProductVariant(
            product_id=product.id,
            color_id=color.id,
            size="L",
            sku=f"{sku_prefix}-L",
            stock=10,
            price_override=450000,
        )
        db.add(v1)

        admin1 = User(role="admin", status="active")
        admin2 = User(role="admin", status="active")
        customer = User(role="customer", status="active")
        staff = User(role="staff", status="active")
        db.add_all([admin1, admin2, customer, staff])
        db.flush()

        db.add(UserProfile(user_id=admin1.id, full_name="Admin Một"))
        db.add(UserProfile(user_id=admin2.id, full_name="Admin Hai"))
        db.commit()
        db.refresh(v1)
        created_user_ids.extend([admin1.id, admin2.id, customer.id, staff.id])

        yield {
            "v1_id": v1.id,
            "admin1_id": admin1.id,
            "admin1_token": create_access_token(admin1.id),
            "admin2_token": create_access_token(admin2.id),
            "customer_token": create_access_token(customer.id),
            "staff_token": create_access_token(staff.id),
            "created_cart_ids": created_cart_ids,
            "created_order_ids": created_order_ids,
            "created_tx_ids": created_tx_ids,
            "suffix": suffix,
        }
    finally:
        if created_tx_ids:
            db.query(Payment).filter(
                Payment.provider == "sepay",
                Payment.provider_tx_id.in_(created_tx_ids),
            ).delete(synchronize_session=False)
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


def _place_order(data: dict, payment_method: str = "cod", phone: str = "0912345678", qty: int = 2):
    c = TestClient(app)
    rc = c.post("/api/v1/cart/items", json={"variant_id": data["v1_id"], "quantity": qty})
    assert rc.status_code == 200
    data["created_cart_ids"].append(uuid.UUID(rc.json()["id"]))

    ro = c.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": uuid.uuid4().hex},
        json={
            "recipient_name": "Khách Test Admin",
            "phone": phone,
            "address_line": "99 Hai Bà Trưng",
            "province_code": "01",
            "ward_code": "00004",
            "payment_method": payment_method,
        },
    )
    assert ro.status_code == 201, ro.text
    order = ro.json()
    data["created_order_ids"].append(order["id"])
    return order


def test_admin_orders_auth_list_search_and_payment_issues(admin_orders_data):
    anon = TestClient(app)
    assert anon.get("/api/v1/admin/orders").status_code == 401

    cust = TestClient(app)
    cust.cookies.set(settings.AUTH_COOKIE_NAME, admin_orders_data["customer_token"])
    assert cust.get("/api/v1/admin/orders").status_code == 403

    staff = TestClient(app)
    staff.cookies.set(settings.AUTH_COOKIE_NAME, admin_orders_data["staff_token"])
    assert staff.get("/api/v1/admin/orders").status_code == 403

    unique_phone = "0988112233"
    order = _place_order(admin_orders_data, payment_method="cod", phone=unique_phone, qty=1)

    # Create an unmatched SePay payment issue
    tx_unmatched = f"adm-unmatched-{admin_orders_data['suffix']}"
    admin_orders_data["created_tx_ids"].append(tx_unmatched)
    r_wh = anon.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_SEPAY_KEY}"},
        json={
            "id": tx_unmatched,
            "accountNumber": TEST_ACC,
            "content": "CHUYEN KHOAN KHONG MA DON",
            "transferType": "in",
            "transferAmount": 123000,
        },
    )
    assert r_wh.status_code == 200

    adm = TestClient(app)
    adm.cookies.set(settings.AUTH_COOKIE_NAME, admin_orders_data["admin1_token"])

    # Search by phone & order_code
    r_search_phone = adm.get(f"/api/v1/admin/orders?q={unique_phone}&page=1&page_size=10")
    assert r_search_phone.status_code == 200
    assert any(x["order_code"] == order["order_code"] for x in r_search_phone.json()["items"])

    r_search_code = adm.get(f"/api/v1/admin/orders?q={order['order_code']}")
    assert r_search_code.status_code == 200
    assert len(r_search_code.json()["items"]) == 1

    # Payment issues route must NOT be shadowed by /{order_code}
    r_issues = adm.get("/api/v1/admin/orders/payment-issues")
    assert r_issues.status_code == 200
    assert any(p["provider_tx_id"] == tx_unmatched for p in r_issues.json()["items"])


def test_admin_order_transitions_sepay_guard_cod_paid_and_concurrent(admin_orders_data):
    adm1 = TestClient(app)
    adm1.cookies.set(settings.AUTH_COOKIE_NAME, admin_orders_data["admin1_token"])

    # 1. SePay unpaid cannot be confirmed or shipped
    sepay_order = _place_order(admin_orders_data, payment_method="sepay", qty=1)
    r_bad_confirm = adm1.patch(
        f"/api/v1/admin/orders/{sepay_order['order_code']}/status",
        headers=ORIGIN_HEADERS,
        json={"to_status": "confirmed"},
    )
    assert r_bad_confirm.status_code == 400

    # Pay via webhook -> auto confirmed + logged
    tx_ok = f"adm-paid-{admin_orders_data['suffix']}"
    admin_orders_data["created_tx_ids"].append(tx_ok)
    r_wh = TestClient(app).post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_SEPAY_KEY}"},
        json={
            "id": tx_ok,
            "accountNumber": TEST_ACC,
            "content": sepay_order["order_code"],
            "transferType": "in",
            "transferAmount": sepay_order["total_amount"],
        },
    )
    assert r_wh.status_code == 200

    # In confirmed, cannot skip to delivered or stay confirmed
    assert (
        adm1.patch(
            f"/api/v1/admin/orders/{sepay_order['order_code']}/status",
            headers=ORIGIN_HEADERS,
            json={"to_status": "delivered"},
        ).status_code
        == 400
    )
    # Can move confirmed -> shipping
    r_ship = adm1.patch(
        f"/api/v1/admin/orders/{sepay_order['order_code']}/status",
        headers=ORIGIN_HEADERS,
        json={"to_status": "shipping", "tracking_code": "GHN12345"},
    )
    assert r_ship.status_code == 200
    assert r_ship.json()["order_status"] == "shipping"
    assert r_ship.json()["shipping_status"] == "shipping"
    assert r_ship.json()["tracking_code"] == "GHN12345"

    # 2. COD order: concurrent confirm by two admins -> [200, 400], then shipping -> delivered marks paid
    cod_order = _place_order(admin_orders_data, payment_method="cod", qty=1)

    def confirm_by(token: str):
        c = TestClient(app)
        c.cookies.set(settings.AUTH_COOKIE_NAME, token)
        return c.patch(
            f"/api/v1/admin/orders/{cod_order['order_code']}/status",
            headers=ORIGIN_HEADERS,
            json={"to_status": "confirmed"},
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(confirm_by, admin_orders_data["admin1_token"])
        f2 = pool.submit(confirm_by, admin_orders_data["admin2_token"])
        r1, r2 = f1.result(), f2.result()

    assert sorted([r1.status_code, r2.status_code]) == [200, 400]

    # Finish COD shipping -> delivered -> payment_status becomes paid
    assert (
        adm1.patch(
            f"/api/v1/admin/orders/{cod_order['order_code']}/status",
            headers=ORIGIN_HEADERS,
            json={"to_status": "shipping"},
        ).status_code
        == 200
    )
    r_deliv = adm1.patch(
        f"/api/v1/admin/orders/{cod_order['order_code']}/status",
        headers=ORIGIN_HEADERS,
        json={"to_status": "delivered"},
    )
    assert r_deliv.status_code == 200
    body_deliv = r_deliv.json()
    assert body_deliv["order_status"] == "delivered"
    assert body_deliv["shipping_status"] == "delivered"
    assert body_deliv["payment_status"] == "paid"
    assert body_deliv["paid_at"] is not None
    assert any(p["status"] == "paid" for p in body_deliv["payments"])
    assert len(body_deliv["status_logs"]) >= 4


def test_admin_cancel_refund_and_return_stock_idempotency(admin_orders_data):
    adm = TestClient(app)
    adm.cookies.set(settings.AUTH_COOKIE_NAME, admin_orders_data["admin1_token"])

    # Paid SePay order moved to shipping, then cancelled by admin
    order = _place_order(admin_orders_data, payment_method="sepay", qty=3)  # stock 10 -> 7
    tx = f"adm-ref-{admin_orders_data['suffix']}"
    admin_orders_data["created_tx_ids"].append(tx)
    assert (
        TestClient(app)
        .post(
            "/api/v1/payments/sepay/webhook",
            headers={"Authorization": f"Apikey {TEST_SEPAY_KEY}"},
            json={
                "id": tx,
                "accountNumber": TEST_ACC,
                "content": order["order_code"],
                "transferType": "in",
                "transferAmount": order["total_amount"],
            },
        )
        .status_code
        == 200
    )
    assert (
        adm.patch(
            f"/api/v1/admin/orders/{order['order_code']}/status",
            headers=ORIGIN_HEADERS,
            json={"to_status": "shipping"},
        ).status_code
        == 200
    )

    # Cancel while shipping -> refund_pending, NO auto-restock
    r_cancel = adm.post(
        f"/api/v1/admin/orders/{order['order_code']}/cancel",
        headers=ORIGIN_HEADERS,
        json={"note": "Khách bom hàng"},
    )
    assert r_cancel.status_code == 200
    assert r_cancel.json()["order_status"] == "cancelled"
    assert r_cancel.json()["payment_status"] == "refund_pending"
    assert r_cancel.json()["restocked_at"] is None

    db = SessionLocal()
    try:
        v = db.query(ProductVariant).filter(ProductVariant.id == admin_orders_data["v1_id"]).first()
        assert v.stock == 7  # NOT restocked yet
    finally:
        db.close()

    # Cancel a second time -> 400
    assert (
        adm.post(
            f"/api/v1/admin/orders/{order['order_code']}/cancel",
            headers=ORIGIN_HEADERS,
        ).status_code
        == 400
    )

    # Late webhook does NOT overwrite refund_pending
    tx_late = f"adm-late-ref-{admin_orders_data['suffix']}"
    admin_orders_data["created_tx_ids"].append(tx_late)
    TestClient(app).post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_SEPAY_KEY}"},
        json={
            "id": tx_late,
            "accountNumber": TEST_ACC,
            "content": order["order_code"],
            "transferType": "in",
            "transferAmount": order["total_amount"],
        },
    )
    assert adm.get(f"/api/v1/admin/orders/{order['order_code']}").json()["payment_status"] == "refund_pending"

    # Mark refunded twice -> [200, 400]
    r_ref1 = adm.post(
        f"/api/v1/admin/orders/{order['order_code']}/mark-refunded",
        headers=ORIGIN_HEADERS,
        json={"note": "Đã chuyển khoản hoàn"},
    )
    assert r_ref1.status_code == 200
    assert r_ref1.json()["payment_status"] == "refunded"
    r_ref2 = adm.post(
        f"/api/v1/admin/orders/{order['order_code']}/mark-refunded",
        headers=ORIGIN_HEADERS,
    )
    assert r_ref2.status_code == 400

    # Return stock twice -> [200, 400], stock restored once (7 -> 10)
    r_ret1 = adm.post(
        f"/api/v1/admin/orders/{order['order_code']}/return-stock",
        headers=ORIGIN_HEADERS,
        json={"note": "Kho đã nhận hàng hoàn"},
    )
    assert r_ret1.status_code == 200
    assert r_ret1.json()["restocked_at"] is not None

    r_ret2 = adm.post(
        f"/api/v1/admin/orders/{order['order_code']}/return-stock",
        headers=ORIGIN_HEADERS,
    )
    assert r_ret2.status_code == 400

    db = SessionLocal()
    try:
        v = db.query(ProductVariant).filter(ProductVariant.id == admin_orders_data["v1_id"]).first()
        assert v.stock == 10
    finally:
        db.close()


def test_pre_migration_cancelled_order_cannot_return_stock_again(admin_orders_data):
    """
    Legacy cancelled/expired orders from before restocked_at migration have
    restocked_at=None and shipping_status='pending' (no shipping->cancelled log).
    They must NOT appear in return_pending and must NOT be restocked again.
    """
    order = _place_order(admin_orders_data, "sepay", qty=2)
    order_row_id = order["id"]
    legacy_code = order["order_code"]

    db = SessionLocal()
    try:
        legacy_order = db.query(Order).filter(Order.id == order_row_id).first()
        assert legacy_order is not None
        # Simulate pre-migration expired/cancelled order whose stock was already restored
        # before restocked_at column existed:
        legacy_order.order_status = "cancelled"
        legacy_order.payment_status = "expired"
        legacy_order.shipping_status = "pending"
        legacy_order.restocked_at = None
        v = db.query(ProductVariant).filter(ProductVariant.id == admin_orders_data["v1_id"]).first()
        v.stock = 10
        db.commit()
    finally:
        db.close()

    adm = TestClient(app)
    adm.cookies.set("access_token", admin_orders_data["admin1_token"])
    detail = adm.get(f"/api/v1/admin/orders/{legacy_code}").json()
    assert detail["can_return_stock"] is False

    # Not listed in return_pending
    ret_list = adm.get("/api/v1/admin/orders?status=return_pending&page_size=100").json()
    assert all(item["order_code"] != legacy_code for item in ret_list["items"])

    # Attempting return-stock must fail with 400 and NOT touch variant stock
    res = adm.post(
        f"/api/v1/admin/orders/{legacy_code}/return-stock",
        headers=ORIGIN_HEADERS,
    )
    assert res.status_code == 400
    assert res.json()["errors"][0]["code"] == "ORDER_NOT_CANCELLED_WHILE_SHIPPING"

    db = SessionLocal()
    try:
        v = db.query(ProductVariant).filter(ProductVariant.id == admin_orders_data["v1_id"]).first()
        assert v.stock == 10
        row = db.query(Order).filter(Order.id == order_row_id).first()
        assert row.restocked_at is None
    finally:
        db.close()


def test_admin_summary_counts_match_list_filters(admin_orders_data):
    adm = TestClient(app)
    adm.cookies.set("access_token", admin_orders_data["admin1_token"])
    summary_res = adm.get("/api/v1/admin/orders/summary")
    assert summary_res.status_code == 200
    summary = summary_res.json()

    for key in (
        "all",
        "awaiting_payment",
        "processing",
        "shipping",
        "delivered",
        "cancelled",
        "refund_pending",
        "return_pending",
    ):
        list_res = adm.get(f"/api/v1/admin/orders?status={key}&page_size=1")
        assert list_res.status_code == 200
        assert summary[key] == list_res.json()["total"], f"Mismatch for status={key}"

    issues_res = adm.get("/api/v1/admin/orders/payment-issues?page_size=1")
    assert issues_res.status_code == 200
    assert summary["payment_issues"] == issues_res.json()["total"]

