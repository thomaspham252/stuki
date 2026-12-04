import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.database.session import SessionLocal
from app.models.category import Category
from app.models.product import Product

client = TestClient(app)
ADMIN_HEADERS = {"X-Admin-Key": settings.ADMIN_API_KEY}


def setup_admin_category():
    db = SessionLocal()
    try:
        db.query(Product).filter(Product.sku.like("ADMIN-PROD-%")).delete(synchronize_session=False)
        db.query(Category).filter(Category.slug == "admin-test-category").delete(synchronize_session=False)
        db.commit()

        cat = Category(name="Danh mục Admin Test", slug="admin-test-category")
        db.add(cat)
        db.commit()
        db.refresh(cat)
        return cat.id
    finally:
        db.close()


def test_admin_auth_forbidden():
    # Without header -> 403
    res = client.post("/api/v1/admin/products", json={})
    assert res.status_code == 403

    # With wrong key -> 403
    res_wrong = client.post("/api/v1/admin/products", headers={"X-Admin-Key": "wrong-secret-key"}, json={})
    assert res_wrong.status_code == 403


def test_admin_create_product_price_check():
    cat_id = setup_admin_category()
    payload = {
        "category_id": cat_id,
        "sku": "ADMIN-PROD-INVALID-PRICE",
        "slug": "admin-prod-invalid-price",
        "name": "Invalid Price Product",
        "base_price": 500000,
        "sale_price": 600000,  # Greater than base price -> Should fail
        "colors": [],
        "variants": [],
    }
    res = client.post("/api/v1/admin/products", headers=ADMIN_HEADERS, json=payload)
    assert res.status_code == 400, res.text
    assert res.json()["errors"][0]["code"] == "SALE_PRICE_GREATER_THAN_BASE"


def test_admin_atomic_creation_and_xss_sanitization():
    cat_id = setup_admin_category()
    payload = {
        "category_id": cat_id,
        "sku": "ADMIN-PROD-XSS-1",
        "slug": "admin-prod-xss-1",
        "name": "Sản Phẩm Test XSS & Atomic",
        "base_price": 450000,
        "sale_price": 350000,
        "detail": {
            "description": "<p>Nội dung an toàn.</p><script>alert('MALICIOUS');</script><img src=x onerror=alert(1)>",
            "overview_image": "https://example.com/overview.jpg",
            "fabric_title": "Cotton Blend",
            "fabric_desc": "Mô tả chất liệu an toàn",
            "size_guide_url": "https://example.com/guide"
        },
        "attributes": [
            {"attr_key": "Chất liệu", "attr_value": "Cotton 100%", "sort_order": 0}
        ],
        "features": [
            {"group_type": "highlight", "title": "Bền bỉ", "icon": "shield-check", "sort_order": 0},
            {"group_type": "fabric", "title": "Thoáng mát", "icon": "wind", "sort_order": 0}
        ],
        "colors": [
            {"name": "Xám Khói", "hex_code": "#6B7280", "sort_order": 0}
        ],
        "images": [
            {"color_name": "Xám Khói", "url": "https://example.com/gray-front.jpg", "sort_order": 0},
            {"color_name": None, "url": "https://example.com/common-tag.jpg", "sort_order": 99}
        ],
        "variants": [
            {"color_name": "Xám Khói", "size": "L", "sku": "ADMIN-PROD-GRY-L", "stock": 25}
        ]
    }

    res = client.post("/api/v1/admin/products", headers=ADMIN_HEADERS, json=payload)
    assert res.status_code == 201, res.text
    data = res.json()

    # 1. Verify XSS Sanitization: <script> and <img> onerror stripped
    sanitized_desc = data["detail"]["description"]
    assert "<script>" not in sanitized_desc
    assert "alert" not in sanitized_desc
    assert "<p>Nội dung an toàn.</p>" in sanitized_desc

    # 2. Verify all entities created
    assert data["sku"] == "ADMIN-PROD-XSS-1"
    assert len(data["colors"]) == 1
    assert data["colors"][0]["name"] == "Xám Khói"
    assert len(data["colors"][0]["images"]) == 1
    assert len(data["colors"][0]["sizes"]) == 1
    assert data["colors"][0]["sizes"][0]["stock"] == 25
    assert len(data["common_images"]) == 1

    prod_id = data["id"]
    variant_id = data["colors"][0]["sizes"][0]["variant_id"]

    # 3. Test Patch Variant Stock
    res_stock = client.patch(
        f"/api/v1/admin/variants/{variant_id}/stock",
        headers=ADMIN_HEADERS,
        json={"stock": 0}
    )
    assert res_stock.status_code == 200, res_stock.text
    assert res_stock.json()["stock"] == 0
    assert res_stock.json()["in_stock"] is False

    # 4. Test Toggle Status
    res_status = client.patch(
        f"/api/v1/admin/products/{prod_id}/status",
        headers=ADMIN_HEADERS,
        json={"status": "hidden"}
    )
    assert res_status.status_code == 200
    assert res_status.json()["status"] == "hidden"

    # 5. Public GET /{slug} should now return 404 because product is hidden
    res_pub = client.get("/api/v1/products/admin-prod-xss-1")
    assert res_pub.status_code == 404


if __name__ == "__main__":
    test_admin_auth_forbidden()
    test_admin_create_product_price_check()
    test_admin_atomic_creation_and_xss_sanitization()
    print("ALL ADMIN PRODUCTS TESTS PASSED!")
