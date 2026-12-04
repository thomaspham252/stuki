import os
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database.session import SessionLocal
from app.models.cart import Cart
from app.models.category import Category
from app.models.product import Product, ProductColor, ProductImage, ProductVariant


@pytest.fixture
def cart_test_data():
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]
    cat_slug = f"cart-test-cat-{suffix}"
    sku_prefix = f"CART-TEST-{suffix}"
    created_cart_ids = []

    try:
        cat = Category(name=f"Cart Test Cat {suffix}", slug=cat_slug)
        db.add(cat)
        db.flush()

        product = Product(
            category_id=cat.id,
            sku=f"{sku_prefix}-PROD",
            slug=f"cart-test-prod-{suffix}",
            name="Áo Khoác Cart Test",
            base_price=500000,
            sale_price=400000,
            status="active",
        )
        db.add(product)
        db.flush()

        color = ProductColor(
            product_id=product.id,
            name="Đen",
            hex_code="#111111",
            thumbnail="https://example.com/thumb.jpg",
            sort_order=0,
        )
        db.add(color)
        db.flush()

        img = ProductImage(
            product_id=product.id,
            color_id=color.id,
            url="https://example.com/color-img.jpg",
            sort_order=0,
        )
        db.add(img)

        v_normal = ProductVariant(
            product_id=product.id,
            color_id=color.id,
            size="M",
            sku=f"{sku_prefix}-M",
            stock=3,
            price_override=None,
        )
        v_override = ProductVariant(
            product_id=product.id,
            color_id=color.id,
            size="L",
            sku=f"{sku_prefix}-L",
            stock=2,
            price_override=350000,
        )
        db.add_all([v_normal, v_override])
        db.commit()
        db.refresh(product)
        db.refresh(v_normal)
        db.refresh(v_override)

        yield {
            "product_id": product.id,
            "product_slug": product.slug,
            "variant_normal_id": v_normal.id,
            "variant_override_id": v_override.id,
            "created_cart_ids": created_cart_ids,
        }
    finally:
        # Clean up only test rows created during this test
        if created_cart_ids:
            db.query(Cart).filter(Cart.id.in_(created_cart_ids)).delete(synchronize_session=False)
        db.query(Product).filter(Product.sku.like(f"{sku_prefix}%")).delete(synchronize_session=False)
        db.query(Category).filter(Category.slug == cat_slug).delete(synchronize_session=False)
        db.commit()
        db.close()


def test_get_cart_no_cookie_and_invalid_cookie():
    client = TestClient(app)

    # No cookie -> 200 (no 307 redirect), empty cart
    res = client.get("/api/v1/cart", follow_redirects=False)
    assert res.status_code == 200
    assert res.json() == {
        "id": None,
        "items": [],
        "total_quantity": 0,
        "subtotal": 0.0,
        "has_warnings": False,
    }
    assert "cart_id" not in res.cookies

    # Invalid UUID cookie -> empty cart
    res_bad = client.get("/api/v1/cart", cookies={"cart_id": "invalid-uuid-format"})
    assert res_bad.status_code == 200
    assert res_bad.json()["items"] == []
    assert res_bad.json()["id"] is None

    # Non-existent UUID cookie -> empty cart
    res_missing = client.get("/api/v1/cart", cookies={"cart_id": str(uuid.uuid4())})
    assert res_missing.status_code == 200
    assert res_missing.json()["items"] == []
    assert res_missing.json()["id"] is None


def test_add_same_variant_twice_accumulates_and_updates_timestamp(cart_test_data):
    client = TestClient(app)
    v_id = cart_test_data["variant_normal_id"]

    # First add creates cart and sets cookie
    res1 = client.post("/api/v1/cart/items", json={"variant_id": v_id, "quantity": 1})
    assert res1.status_code == 200, res1.text
    data1 = res1.json()
    cart_id = data1["id"]
    assert cart_id is not None
    cart_test_data["created_cart_ids"].append(uuid.UUID(cart_id))

    # Verify cookie attributes
    set_cookie = res1.headers.get("set-cookie", "")
    assert f"cart_id={cart_id}" in set_cookie
    assert "HttpOnly" in set_cookie
    assert "Path=/" in set_cookie
    assert "SameSite=lax" in set_cookie
    assert "Max-Age=2592000" in set_cookie

    assert len(data1["items"]) == 1
    assert data1["items"][0]["quantity"] == 1
    assert data1["items"][0]["unit_price"] == 400000.0
    assert data1["items"][0]["product_name"] == "Áo Khoác Cart Test"
    assert data1["items"][0]["color_name"] == "Đen"
    assert data1["items"][0]["size"] == "M"
    assert data1["items"][0]["image"] == "https://example.com/color-img.jpg"
    assert data1["items"][0]["stock"] == 3
    assert data1["total_quantity"] == 1
    assert data1["subtotal"] == 400000.0

    db = SessionLocal()
    try:
        cart_row = db.query(Cart).filter(Cart.id == uuid.UUID(cart_id)).first()
        first_updated_at = cart_row.updated_at
    finally:
        db.close()

    time.sleep(0.05)

    # Second add of same variant accumulates to quantity 2
    res2 = client.post("/api/v1/cart/items", json={"variant_id": v_id, "quantity": 1})
    assert res2.status_code == 200, res2.text
    data2 = res2.json()
    assert len(data2["items"]) == 1
    assert data2["items"][0]["quantity"] == 2
    assert data2["total_quantity"] == 2
    assert data2["subtotal"] == 800000.0

    db = SessionLocal()
    try:
        cart_row = db.query(Cart).filter(Cart.id == uuid.UUID(cart_id)).first()
        assert cart_row.updated_at > first_updated_at
    finally:
        db.close()


def test_exceed_stock_rejected_without_changing_cart(cart_test_data):
    client = TestClient(app)
    v_override_id = cart_test_data["variant_override_id"]  # stock = 2, price_override = 350000

    # Try adding 3 when stock=2 before cart exists -> 400, no cart created
    res_fail_init = client.post("/api/v1/cart/items", json={"variant_id": v_override_id, "quantity": 3})
    assert res_fail_init.status_code == 400
    assert res_fail_init.json()["errors"][0]["code"] == "INSUFFICIENT_STOCK"
    assert "cart_id" not in res_fail_init.cookies

    # Add 1 -> succeeds with price_override 350000
    res_ok = client.post("/api/v1/cart/items", json={"variant_id": v_override_id, "quantity": 1})
    assert res_ok.status_code == 200
    cart_id = res_ok.json()["id"]
    cart_test_data["created_cart_ids"].append(uuid.UUID(cart_id))
    assert res_ok.json()["items"][0]["unit_price"] == 350000.0

    # Try adding 2 more (total 3 > stock 2) -> 400, cart stays at qty 1
    res_fail_add = client.post("/api/v1/cart/items", json={"variant_id": v_override_id, "quantity": 2})
    assert res_fail_add.status_code == 400
    assert res_fail_add.json()["errors"][0]["code"] == "INSUFFICIENT_STOCK"

    # Try patching to 5 -> 400, cart stays at qty 1
    res_fail_patch = client.patch(f"/api/v1/cart/items/{v_override_id}", json={"quantity": 5})
    assert res_fail_patch.status_code == 400

    res_get = client.get("/api/v1/cart")
    assert res_get.status_code == 200
    assert res_get.json()["total_quantity"] == 1
    assert res_get.json()["items"][0]["quantity"] == 1


def test_cannot_modify_or_delete_other_cart_item(cart_test_data):
    client_a = TestClient(app)
    client_b = TestClient(app)
    v_id = cart_test_data["variant_normal_id"]

    # Client A creates cart with v_id
    res_a = client_a.post("/api/v1/cart/items", json={"variant_id": v_id, "quantity": 1})
    assert res_a.status_code == 200
    cart_a_id = res_a.json()["id"]
    cart_test_data["created_cart_ids"].append(uuid.UUID(cart_a_id))

    # Client B (different/no cookie) tries to PATCH or DELETE Client A's item
    res_b_patch = client_b.patch(f"/api/v1/cart/items/{v_id}", json={"quantity": 2})
    assert res_b_patch.status_code == 404

    res_b_del = client_b.delete(f"/api/v1/cart/items/{v_id}")
    assert res_b_del.status_code == 404

    # Client B creates its own cart with a different variant
    res_b_own = client_b.post(
        "/api/v1/cart/items",
        json={"variant_id": cart_test_data["variant_override_id"], "quantity": 1},
    )
    assert res_b_own.status_code == 200
    cart_test_data["created_cart_ids"].append(uuid.UUID(res_b_own.json()["id"]))

    # Client B still cannot PATCH or DELETE v_id (which is only in Client A's cart)
    res_b_patch2 = client_b.patch(f"/api/v1/cart/items/{v_id}", json={"quantity": 2})
    assert res_b_patch2.status_code == 404
    res_b_del2 = client_b.delete(f"/api/v1/cart/items/{v_id}")
    assert res_b_del2.status_code == 404

    # Client A's cart is untouched
    assert client_a.get("/api/v1/cart").json()["items"][0]["quantity"] == 1


def test_concurrent_add_does_not_exceed_stock(cart_test_data):
    v_override_id = cart_test_data["variant_override_id"]  # stock = 2

    # Create cart first with 0 -> actually add normal item so both concurrent requests share the same cart_id
    setup_client = TestClient(app)
    res_init = setup_client.post(
        "/api/v1/cart/items",
        json={"variant_id": cart_test_data["variant_normal_id"], "quantity": 1},
    )
    assert res_init.status_code == 200
    cart_id = res_init.json()["id"]
    cart_test_data["created_cart_ids"].append(uuid.UUID(cart_id))

    def worker():
        c = TestClient(app)
        return c.post(
            "/api/v1/cart/items",
            json={"variant_id": v_override_id, "quantity": 2},
            cookies={"cart_id": cart_id},
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        f1 = pool.submit(worker)
        f2 = pool.submit(worker)
        results = [f1.result(), f2.result()]

    statuses = sorted([r.status_code for r in results])
    assert statuses == [200, 400], f"Expected [200, 400], got {statuses}"

    # Verify final quantity in cart is 2 (never 4)
    final_cart = setup_client.get("/api/v1/cart").json()
    override_items = [i for i in final_cart["items"] if i["variant_id"] == v_override_id]
    assert len(override_items) == 1
    assert override_items[0]["quantity"] == 2


def test_get_cart_marks_out_of_stock_and_unavailable(cart_test_data):
    client = TestClient(app)
    v_id = cart_test_data["variant_normal_id"]

    res = client.post("/api/v1/cart/items", json={"variant_id": v_id, "quantity": 2})
    assert res.status_code == 200
    cart_test_data["created_cart_ids"].append(uuid.UUID(res.json()["id"]))

    # Simulate stock drop to 1 in DB
    db = SessionLocal()
    try:
        v = db.query(ProductVariant).filter(ProductVariant.id == v_id).first()
        v.stock = 1
        db.commit()
    finally:
        db.close()

    res_low = client.get("/api/v1/cart").json()
    assert res_low["has_warnings"] is True
    assert res_low["items"][0]["is_available"] is False
    assert "1" in res_low["items"][0]["warning"]

    # Simulate product deactivated
    db = SessionLocal()
    try:
        p = db.query(Product).filter(Product.id == cart_test_data["product_id"]).first()
        p.status = "hidden"
        db.commit()
    finally:
        db.close()

    res_hidden = client.get("/api/v1/cart").json()
    assert res_hidden["has_warnings"] is True
    assert res_hidden["items"][0]["is_available"] is False
    assert res_hidden["items"][0]["warning"] == "Sản phẩm đã ngừng bán"
