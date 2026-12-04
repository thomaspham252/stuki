import os
import sys
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.core.config import settings
from app.database.session import SessionLocal
from app.main import app
from app.models.cart import Cart
from app.models.category import Category
from app.models.order import Order, Payment
from app.models.product import Product, ProductColor, ProductImage, ProductVariant
from app.services.payment_service import (
    cancel_expired_order_and_restock,
    expire_overdue_sepay_orders,
)

ORIGIN_HEADERS = {"Origin": "http://localhost:3000"}
TEST_API_KEY = "test-sepay-secret-key-12345"
TEST_BANK_CODE = "MBBank"
TEST_ACCOUNT_NUM = "0999888777"
TEST_ACCOUNT_NAME = "CONG TY STUKI"


@pytest.fixture
def sepay_test_data(monkeypatch):
    monkeypatch.setattr(settings, "SEPAY_API_KEY", TEST_API_KEY)
    monkeypatch.setattr(settings, "SEPAY_BANK_CODE", TEST_BANK_CODE)
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NUMBER", TEST_ACCOUNT_NUM)
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NAME", TEST_ACCOUNT_NAME)
    monkeypatch.setattr(settings, "SEPAY_ORDER_EXPIRE_MINUTES", 15)

    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]
    cat_slug = f"sepay-test-cat-{suffix}"
    sku_prefix = f"SEPAY-TEST-{suffix}"
    created_cart_ids = []
    created_order_ids = []
    created_tx_ids = []

    try:
        cat = Category(name=f"Sepay Test Cat {suffix}", slug=cat_slug)
        db.add(cat)
        db.flush()

        product = Product(
            category_id=cat.id,
            sku=f"{sku_prefix}-PROD",
            slug=f"sepay-test-prod-{suffix}",
            name="Áo Khoác SePay Test",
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
            thumbnail="https://example.com/jacket.jpg",
            sort_order=0,
        )
        db.add(color)
        db.flush()

        img = ProductImage(
            product_id=product.id,
            color_id=color.id,
            url="https://example.com/jacket-main.jpg",
            sort_order=0,
        )
        db.add(img)

        v1 = ProductVariant(
            product_id=product.id,
            color_id=color.id,
            size="M",
            sku=f"{sku_prefix}-M",
            stock=10,
            price_override=450000,  # >= 399k -> freeship
        )
        db.add(v1)
        db.commit()
        db.refresh(v1)

        yield {
            "v1_id": v1.id,
            "created_cart_ids": created_cart_ids,
            "created_order_ids": created_order_ids,
            "created_tx_ids": created_tx_ids,
            "tx_prefix": suffix,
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
        db.commit()
        db.close()


def _create_sepay_order(client: TestClient, data: dict, qty: int = 1):
    res = client.post(
        "/api/v1/cart/items",
        json={"variant_id": data["v1_id"], "quantity": qty},
    )
    assert res.status_code == 200
    if "cart_id" in client.cookies:
        data["created_cart_ids"].append(client.cookies["cart_id"])

    order_res = client.post(
        "/api/v1/orders",
        headers={**ORIGIN_HEADERS, "Idempotency-Key": uuid.uuid4().hex},
        json={
            "recipient_name": "Trần SePay",
            "phone": "0912345678",
            "address_line": "123 Lê Lợi",
            "province_code": "01",
            "ward_code": "00004",
            "payment_method": "sepay",
        },
    )
    assert order_res.status_code == 201, order_res.text
    order = order_res.json()
    data["created_order_ids"].append(order["id"])
    return order


def test_sepay_order_qr_webhook_auth_wrong_account_and_duplicate(sepay_test_data):
    client = TestClient(app)
    order = _create_sepay_order(client, sepay_test_data, qty=1)

    assert order["payment_method"] == "sepay"
    assert order["order_status"] == "pending"
    assert order["payment_status"] == "unpaid"
    assert order["payment_expires_at"] is not None
    assert order["sepay_qr"] is not None
    assert order["sepay_qr"]["bank_code"] == TEST_BANK_CODE
    assert order["sepay_qr"]["account_number"] == TEST_ACCOUNT_NUM
    assert order["sepay_qr"]["account_name"] == TEST_ACCOUNT_NAME
    assert order["sepay_qr"]["transfer_content"] == order["order_code"]
    assert f"des={order['order_code']}" in order["sepay_qr"]["qr_url"]

    # 1. Fake webhook (missing / invalid Apikey) -> 401
    r_no_auth = client.post("/api/v1/payments/sepay/webhook", json={"id": 1})
    assert r_no_auth.status_code == 401

    r_bad_auth = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": "Apikey wrong-key"},
        json={"id": 1},
    )
    assert r_bad_auth.status_code == 401

    # 2. Wrong destination account -> logged unmatched, order remains unpaid
    tx_wrong_acc = f"tx-wrong-{sepay_test_data['tx_prefix']}"
    sepay_test_data["created_tx_ids"].append(tx_wrong_acc)
    r_wrong_acc = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_API_KEY}"},
        json={
            "id": tx_wrong_acc,
            "gateway": "MBBank",
            "accountNumber": "0000000000",
            "content": f"Thanh toan {order['order_code']}",
            "transferType": "in",
            "transferAmount": order["total_amount"],
        },
    )
    assert r_wrong_acc.status_code == 200
    assert r_wrong_acc.json()["status"] == "wrong_account"

    r_check1 = client.get(f"/api/v1/orders/{order['order_code']}")
    assert r_check1.json()["payment_status"] == "unpaid"

    # 3. Valid webhook -> marks paid & confirmed
    tx_valid = f"tx-ok-{sepay_test_data['tx_prefix']}"
    sepay_test_data["created_tx_ids"].append(tx_valid)
    webhook_payload = {
        "id": tx_valid,
        "gateway": "MBBank",
        "accountNumber": TEST_ACCOUNT_NUM,
        "code": order["order_code"],
        "content": f"CHUYEN KHOAN {order['order_code']}",
        "transferType": "in",
        "transferAmount": order["total_amount"],
    }
    r_ok = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_API_KEY}"},
        json=webhook_payload,
    )
    assert r_ok.status_code == 200
    assert r_ok.json()["status"] == "paid"

    r_check2 = client.get(f"/api/v1/orders/{order['order_code']}")
    assert r_check2.status_code == 200
    body2 = r_check2.json()
    assert body2["payment_status"] == "paid"
    assert body2["order_status"] == "confirmed"
    assert body2["paid_at"] is not None
    assert body2["sepay_qr"] is None

    # 4. Duplicate webhook with same tx_id -> idempotent, only 1 paid payment
    r_dup = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_API_KEY}"},
        json=webhook_payload,
    )
    assert r_dup.status_code == 200
    assert r_dup.json()["status"] == "duplicate"

    db = SessionLocal()
    try:
        paid_count = (
            db.query(Payment)
            .filter(Payment.order_id == order["id"], Payment.status == "paid")
            .count()
        )
        assert paid_count == 1
    finally:
        db.close()


def test_sepay_underpaid_and_overpaid_do_not_mark_paid(sepay_test_data):
    client = TestClient(app)
    order = _create_sepay_order(client, sepay_test_data, qty=1)

    tx_under = f"tx-under-{sepay_test_data['tx_prefix']}"
    tx_over = f"tx-over-{sepay_test_data['tx_prefix']}"
    sepay_test_data["created_tx_ids"].extend([tx_under, tx_over])

    r_under = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_API_KEY}"},
        json={
            "id": tx_under,
            "accountNumber": TEST_ACCOUNT_NUM,
            "content": order["order_code"],
            "transferType": "in",
            "transferAmount": order["total_amount"] - 10000,
        },
    )
    assert r_under.status_code == 200
    assert r_under.json()["status"] == "underpaid"

    r_over = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_API_KEY}"},
        json={
            "id": tx_over,
            "accountNumber": TEST_ACCOUNT_NUM,
            "content": order["order_code"],
            "transferType": "in",
            "transferAmount": order["total_amount"] + 50000,
        },
    )
    assert r_over.status_code == 200
    assert r_over.json()["status"] == "overpaid"

    r_check = client.get(f"/api/v1/orders/{order['order_code']}")
    assert r_check.json()["payment_status"] == "unpaid"
    assert r_check.json()["order_status"] == "pending"


def test_sepay_expiry_restocks_once_and_late_webhook_never_restores(sepay_test_data):
    client = TestClient(app)
    order = _create_sepay_order(client, sepay_test_data, qty=3)

    # Stock started at 10, deducted 3 -> 7
    db = SessionLocal()
    try:
        v = db.query(ProductVariant).filter(ProductVariant.id == sepay_test_data["v1_id"]).first()
        assert v.stock == 7

        # Simulate order expired 1 minute ago
        db_order = db.query(Order).filter(Order.id == order["id"]).first()
        db_order.payment_expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        db.commit()
    finally:
        db.close()

    # Concurrent expiry cancellation / GET calls -> restocks EXACTLY once (7 + 3 = 10)
    def trigger_expire():
        s = SessionLocal()
        try:
            res = cancel_expired_order_and_restock(s, order["id"])
            s.commit()
            return res
        finally:
            s.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: trigger_expire(), range(2)))

    assert results.count(True) == 1
    assert results.count(False) == 1

    db = SessionLocal()
    try:
        v = db.query(ProductVariant).filter(ProductVariant.id == sepay_test_data["v1_id"]).first()
        assert v.stock == 10
    finally:
        db.close()

    # Late webhook arrives after expiry -> logged expired_late, order stays cancelled
    tx_late = f"tx-late-{sepay_test_data['tx_prefix']}"
    sepay_test_data["created_tx_ids"].append(tx_late)
    r_late = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_API_KEY}"},
        json={
            "id": tx_late,
            "accountNumber": TEST_ACCOUNT_NUM,
            "content": order["order_code"],
            "transferType": "in",
            "transferAmount": order["total_amount"],
        },
    )
    assert r_late.status_code == 200
    assert r_late.json()["status"] == "expired_late"

    r_check = client.get(f"/api/v1/orders/{order['order_code']}")
    assert r_check.status_code == 200
    assert r_check.json()["order_status"] == "cancelled"
    assert r_check.json()["payment_status"] == "expired"


def test_sepay_empty_api_key_rejects_all_requests(sepay_test_data, monkeypatch):
    monkeypatch.setattr(settings, "SEPAY_API_KEY", "")
    client = TestClient(app)

    r1 = client.post("/api/v1/payments/sepay/webhook", json={"id": 1})
    assert r1.status_code == 401

    r2 = client.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": "Apikey "},
        json={"id": 2},
    )
    assert r2.status_code == 401


def test_sepay_periodic_sweep_and_concurrent_webhook_vs_cancel(sepay_test_data):
    client = TestClient(app)

    # Part A: Periodic sweep cancels overdue order without any GET or webhook
    order_a = _create_sepay_order(client, sepay_test_data, qty=2)
    db = SessionLocal()
    try:
        db_order_a = db.query(Order).filter(Order.id == order_a["id"]).first()
        db_order_a.payment_expires_at = datetime.now(timezone.utc) - timedelta(minutes=2)
        db.commit()

        cancelled_count = expire_overdue_sepay_orders(db)
        assert cancelled_count >= 1

        db.refresh(db_order_a)
        assert db_order_a.order_status == "cancelled"
        assert db_order_a.payment_status == "expired"
        v = db.query(ProductVariant).filter(ProductVariant.id == sepay_test_data["v1_id"]).first()
        assert v.stock == 10
    finally:
        db.close()

    # Part B: Concurrent webhook vs cancel_expired_order_and_restock on same order
    order_b = _create_sepay_order(client, sepay_test_data, qty=2)  # stock: 10 -> 8
    db = SessionLocal()
    try:
        db_order_b = db.query(Order).filter(Order.id == order_b["id"]).first()
        # Set expiry in the future so webhook is valid if it wins, or test at exact boundary
        # Even if expiry already passed, order must NEVER end up both paid AND restocked.
        db_order_b.payment_expires_at = datetime.now(timezone.utc) + timedelta(minutes=5)
        db.commit()
    finally:
        db.close()

    tx_race = f"tx-race-{sepay_test_data['tx_prefix']}"
    sepay_test_data["created_tx_ids"].append(tx_race)

    def run_webhook():
        c = TestClient(app)
        return c.post(
            "/api/v1/payments/sepay/webhook",
            headers={"Authorization": f"Apikey {TEST_API_KEY}"},
            json={
                "id": tx_race,
                "accountNumber": TEST_ACCOUNT_NUM,
                "content": order_b["order_code"],
                "transferType": "in",
                "transferAmount": order_b["total_amount"],
            },
        )

    def run_cancel():
        s = SessionLocal()
        try:
            res = cancel_expired_order_and_restock(
                s,
                order_b["id"],
                now=datetime.now(timezone.utc) + timedelta(minutes=10),
            )
            s.commit()
            return res
        finally:
            s.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        f_wh = pool.submit(run_webhook)
        f_cn = pool.submit(run_cancel)
        wh_res = f_wh.result()
        cn_res = f_cn.result()

    assert wh_res.status_code == 200
    db = SessionLocal()
    try:
        final_order = db.query(Order).filter(Order.id == order_b["id"]).first()
        final_variant = db.query(ProductVariant).filter(ProductVariant.id == sepay_test_data["v1_id"]).first()
        if final_order.payment_status == "paid":
            assert final_order.order_status == "confirmed"
            assert cn_res is False
            assert final_variant.stock == 8
        else:
            assert final_order.order_status == "cancelled"
            assert final_order.payment_status == "expired"
            assert cn_res is True
            assert final_variant.stock == 10
    finally:
        db.close()


def test_sepay_late_webhook_after_user_cancel_and_concurrent_cancel_vs_webhook(sepay_test_data):
    # Part A: User cancels SePay order -> webhook arrives later -> logged for manual handling, NOT restored
    client_a = TestClient(app)
    order_a = _create_sepay_order(client_a, sepay_test_data, qty=2)  # stock 10 -> 8

    r_cancel = client_a.post(
        f"/api/v1/orders/{order_a['order_code']}/cancel",
        headers=ORIGIN_HEADERS,
    )
    assert r_cancel.status_code == 200
    assert r_cancel.json()["order_status"] == "cancelled"

    tx_after_cancel = f"tx-after-cancel-{sepay_test_data['tx_prefix']}"
    sepay_test_data["created_tx_ids"].append(tx_after_cancel)
    r_wh_after = client_a.post(
        "/api/v1/payments/sepay/webhook",
        headers={"Authorization": f"Apikey {TEST_API_KEY}"},
        json={
            "id": tx_after_cancel,
            "accountNumber": TEST_ACCOUNT_NUM,
            "content": order_a["order_code"],
            "transferType": "in",
            "transferAmount": order_a["total_amount"],
        },
    )
    assert r_wh_after.status_code == 200
    assert r_wh_after.json()["status"] == "expired_late"

    db = SessionLocal()
    try:
        v = db.query(ProductVariant).filter(ProductVariant.id == sepay_test_data["v1_id"]).first()
        assert v.stock == 10
        db_order_a = db.query(Order).filter(Order.id == order_a["id"]).first()
        assert db_order_a.order_status == "cancelled"
        assert db_order_a.payment_status == "unpaid"
    finally:
        db.close()

    # Part B: Concurrent user cancel + SePay webhook on same order -> never both paid and restocked
    client_b = TestClient(app)
    order_b = _create_sepay_order(client_b, sepay_test_data, qty=2)  # stock 10 -> 8
    guest_cookie = client_b.cookies.get("guest_order_token")
    tx_conc = f"tx-user-conc-{sepay_test_data['tx_prefix']}"
    sepay_test_data["created_tx_ids"].append(tx_conc)

    def run_user_cancel():
        c = TestClient(app)
        c.cookies.set("guest_order_token", guest_cookie)
        return c.post(f"/api/v1/orders/{order_b['order_code']}/cancel", headers=ORIGIN_HEADERS)

    def run_webhook():
        c = TestClient(app)
        return c.post(
            "/api/v1/payments/sepay/webhook",
            headers={"Authorization": f"Apikey {TEST_API_KEY}"},
            json={
                "id": tx_conc,
                "accountNumber": TEST_ACCOUNT_NUM,
                "content": order_b["order_code"],
                "transferType": "in",
                "transferAmount": order_b["total_amount"],
            },
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f_cn = pool.submit(run_user_cancel)
        f_wh = pool.submit(run_webhook)
        cn_res = f_cn.result()
        wh_res = f_wh.result()

    assert wh_res.status_code == 200
    db = SessionLocal()
    try:
        final_order = db.query(Order).filter(Order.id == order_b["id"]).first()
        final_variant = db.query(ProductVariant).filter(ProductVariant.id == sepay_test_data["v1_id"]).first()
        if final_order.payment_status == "paid":
            assert final_order.order_status == "confirmed"
            assert cn_res.status_code == 400
            assert final_variant.stock == 8
        else:
            assert final_order.order_status == "cancelled"
            assert cn_res.status_code == 200
            assert final_variant.stock == 10
    finally:
        db.close()
