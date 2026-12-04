import os
import sys
from datetime import datetime, timezone

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database.session import SessionLocal
from app.models.category import Category
from app.models.product import (
    Product, ProductDetail, ProductAttribute, ProductFeature,
    ProductColor, ProductImage, ProductVariant
)

client = TestClient(app)


def setup_sample_product():
    db = SessionLocal()
    try:
        # Clean up existing test data
        db.query(ProductVariant).filter(ProductVariant.sku.like("TEST-SKU-%")).delete(synchronize_session=False)
        db.query(Product).filter(Product.sku == "TEST-SKU-JN-1").delete(synchronize_session=False)
        db.query(Category).filter(Category.slug.in_(["test-quan-nam", "test-quan-jeans"])).delete(synchronize_session=False)
        db.commit()

        # 1. Create Categories (Parent -> Child)
        parent_cat = Category(name="Quần nam Test", slug="test-quan-nam", parent_id=None)
        db.add(parent_cat)
        db.flush()

        child_cat = Category(name="Quần Jeans Test", slug="test-quan-jeans", parent_id=parent_cat.id)
        db.add(child_cat)
        db.flush()

        # 2. Create Product (Base price: 650000, Sale price: 495000 -> 24% discount)
        product = Product(
            category_id=child_cat.id,
            sku="TEST-SKU-JN-1",
            slug="quan-jeans-test-slim-fit",
            name="Quần Jeans Test Nam Slim-fit Co Giãn",
            base_price=650000,
            sale_price=495000,
            status="active",
            sold_count=150,
        )
        db.add(product)
        db.flush()

        # 3. Create ProductDetail
        detail = ProductDetail(
            product_id=product.id,
            description="<p>Mô tả chi tiết bộ sưu tập Thu Đông.</p>",
            overview_image="https://example.com/model-overview.jpg",
            fabric_title="Denim Cotton Cao Cấp",
            fabric_desc="Chất liệu 98% cotton thoáng mát và 2% spandex co giãn tối ưu.",
            size_guide_url="https://example.com/size-guide",
        )
        db.add(detail)

        # 4. Attributes
        db.add(ProductAttribute(product_id=product.id, attr_key="Chất liệu", attr_value="98% Cotton, 2% Spandex", sort_order=0))
        db.add(ProductAttribute(product_id=product.id, attr_key="Kiểu dáng", attr_value="Slim-fit", sort_order=1))

        # 5. Features (highlight & fabric)
        db.add(ProductFeature(product_id=product.id, group_type="highlight", title="Năng động", icon="activity", sort_order=0))
        db.add(ProductFeature(product_id=product.id, group_type="highlight", title="Dễ layer", icon="layers", sort_order=1))
        db.add(ProductFeature(product_id=product.id, group_type="highlight", title="Giữ ấm", icon="thermometer", sort_order=2))

        db.add(ProductFeature(product_id=product.id, group_type="fabric", title="Mềm mại", icon="feather", sort_order=0))
        db.add(ProductFeature(product_id=product.id, group_type="fabric", title="Dày vừa", icon="layers", sort_order=1))
        db.add(ProductFeature(product_id=product.id, group_type="fabric", title="Ấm áp", icon="thermometer", sort_order=2))
        db.add(ProductFeature(product_id=product.id, group_type="fabric", title="Dễ chịu", icon="sparkles", sort_order=3))

        # 6. Colors
        c1 = ProductColor(product_id=product.id, name="Xanh Đậm", hex_code="#1E3A8A", sort_order=0)
        c2 = ProductColor(product_id=product.id, name="Xanh Nhạt", hex_code="#93C5FD", sort_order=1)
        db.add_all([c1, c2])
        db.flush()

        # 7. Images
        db.add(ProductImage(product_id=product.id, color_id=c1.id, url="https://example.com/c1-1.jpg", sort_order=0))
        db.add(ProductImage(product_id=product.id, color_id=c1.id, url="https://example.com/c1-2.jpg", sort_order=1))
        db.add(ProductImage(product_id=product.id, color_id=c2.id, url="https://example.com/c2-1.jpg", sort_order=0))
        db.add(ProductImage(product_id=product.id, color_id=None, url="https://example.com/common.jpg", sort_order=99))

        # 8. Variants
        db.add(ProductVariant(product_id=product.id, color_id=c1.id, size="29", sku="TEST-SKU-C1-29", stock=10))
        db.add(ProductVariant(product_id=product.id, color_id=c1.id, size="30", sku="TEST-SKU-C1-30", stock=0))  # Out of stock
        db.add(ProductVariant(product_id=product.id, color_id=c2.id, size="29", sku="TEST-SKU-C2-29", stock=5))

        db.commit()
    finally:
        db.close()


def test_category_tree():
    setup_sample_product()
    res = client.get("/api/v1/categories")
    assert res.status_code == 200, res.text
    data = res.json()
    assert isinstance(data, list)
    found_parent = next((c for c in data if c["slug"] == "test-quan-nam"), None)
    assert found_parent is not None, "Parent category not found in tree"
    assert len(found_parent["children"]) >= 1, "Child category not nested in children"
    assert found_parent["children"][0]["slug"] == "test-quan-jeans"


def test_product_detail_aggregated_success():
    setup_sample_product()
    res = client.get("/api/v1/products/quan-jeans-test-slim-fit")
    assert res.status_code == 200, res.text
    data = res.json()

    # Core info & dynamic fields
    assert data["sku"] == "TEST-SKU-JN-1"
    assert data["name"] == "Quần Jeans Test Nam Slim-fit Co Giãn"
    assert data["base_price"] == 650000
    assert data["sale_price"] == 495000
    assert data["discount_percent"] == 24
    assert data["is_sale"] is True
    assert data["is_new"] is True
    assert data["in_stock"] is True

    # Breadcrumb
    breadcrumb = data["breadcrumb"]
    assert len(breadcrumb) == 2
    assert breadcrumb[0]["slug"] == "test-quan-nam"
    assert breadcrumb[1]["slug"] == "test-quan-jeans"

    # Detail
    detail = data["detail"]
    assert detail is not None
    assert detail["overview_image"] == "https://example.com/model-overview.jpg"
    assert detail["fabric_title"] == "Denim Cotton Cao Cấp"
    assert detail["size_guide_url"] == "https://example.com/size-guide"

    # Attributes
    assert len(data["attributes"]) == 2
    assert data["attributes"][0]["attr_key"] == "Chất liệu"

    # Features split
    features = data["features"]
    assert len(features["highlight"]) == 3
    assert len(features["fabric"]) == 4
    assert features["highlight"][0]["title"] == "Năng động"
    assert features["fabric"][0]["title"] == "Mềm mại"

    # Colors & Nested data
    colors = data["colors"]
    assert len(colors) == 2
    c1 = next(c for c in colors if c["name"] == "Xanh Đậm")
    assert len(c1["images"]) == 2
    assert len(c1["sizes"]) == 2
    size_29 = next(s for s in c1["sizes"] if s["size"] == "29")
    size_30 = next(s for s in c1["sizes"] if s["size"] == "30")
    assert size_29["in_stock"] is True
    assert size_29["stock"] == 10
    assert size_30["in_stock"] is False
    assert size_30["stock"] == 0

    # Common images
    assert len(data["common_images"]) == 1
    assert data["common_images"][0]["url"] == "https://example.com/common.jpg"


def test_product_detail_not_found():
    res = client.get("/api/v1/products/non-existent-product-slug-xyz")
    assert res.status_code == 404
    err = res.json()
    assert err["success"] is False
    assert err["errors"][0]["code"] == "NOT_FOUND"


if __name__ == "__main__":
    test_category_tree()
    test_product_detail_aggregated_success()
    test_product_detail_not_found()
    print("ALL PRODUCT DETAIL TESTS PASSED!")
