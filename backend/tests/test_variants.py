import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database.session import SessionLocal
from app.models.category import Category
from app.models.product import (
    Product, ProductColor, ProductImage, ProductVariant
)

client = TestClient(app)


def test_variant_stock_and_color_galleries():
    db = SessionLocal()
    try:
        # Clean up
        db.query(ProductVariant).filter(ProductVariant.sku.like("VAR-TEST-%")).delete(synchronize_session=False)
        db.query(Product).filter(Product.sku == "VAR-TEST-PROD").delete(synchronize_session=False)
        db.query(Category).filter(Category.slug == "var-test-cat").delete(synchronize_session=False)
        db.commit()

        # Category
        cat = Category(name="Category Test Var", slug="var-test-cat")
        db.add(cat)
        db.flush()

        # Product
        prod = Product(
            category_id=cat.id,
            sku="VAR-TEST-PROD",
            slug="var-test-prod",
            name="Áo Test Biến Thể",
            base_price=300000,
            sale_price=None,
            status="active"
        )
        db.add(prod)
        db.flush()

        # 2 Colors: Đen and Trắng
        c_black = ProductColor(product_id=prod.id, name="Đen", hex_code="#000000", sort_order=0)
        c_white = ProductColor(product_id=prod.id, name="Trắng", hex_code="#FFFFFF", sort_order=1)
        db.add_all([c_black, c_white])
        db.flush()

        # Images
        img1 = ProductImage(product_id=prod.id, color_id=c_black.id, url="https://example.com/black1.jpg", sort_order=0)
        img2 = ProductImage(product_id=prod.id, color_id=c_black.id, url="https://example.com/black2.jpg", sort_order=1)
        img3 = ProductImage(product_id=prod.id, color_id=c_white.id, url="https://example.com/white1.jpg", sort_order=0)
        common_img = ProductImage(product_id=prod.id, color_id=None, url="https://example.com/common_size_chart.jpg", sort_order=9)
        db.add_all([img1, img2, img3, common_img])

        # Variants:
        # Đen: Size M (stock=5), Size L (stock=0)
        # Trắng: Size M (stock=0), Size L (stock=0) -> Trắng has all sizes out of stock
        v1 = ProductVariant(product_id=prod.id, color_id=c_black.id, size="M", sku="VAR-TEST-BLK-M", stock=5)
        v2 = ProductVariant(product_id=prod.id, color_id=c_black.id, size="L", sku="VAR-TEST-BLK-L", stock=0)
        v3 = ProductVariant(product_id=prod.id, color_id=c_white.id, size="M", sku="VAR-TEST-WHT-M", stock=0)
        v4 = ProductVariant(product_id=prod.id, color_id=c_white.id, size="L", sku="VAR-TEST-WHT-L", stock=0)
        db.add_all([v1, v2, v3, v4])
        db.commit()

        # Query API
        res = client.get("/api/v1/products/var-test-prod")
        assert res.status_code == 200, res.text
        data = res.json()

        # Overall product in_stock should be True because Black-M has 5 in stock
        assert data["in_stock"] is True

        # Check Black color
        black_color = next(c for c in data["colors"] if c["name"] == "Đen")
        assert len(black_color["images"]) == 2
        assert black_color["images"][0]["url"] == "https://example.com/black1.jpg"

        black_sizes = {s["size"]: s for s in black_color["sizes"]}
        assert black_sizes["M"]["in_stock"] is True
        assert black_sizes["M"]["stock"] == 5
        assert black_sizes["M"]["sku"] == "VAR-TEST-BLK-M"
        assert black_sizes["L"]["in_stock"] is False
        assert black_sizes["L"]["stock"] == 0
        assert black_sizes["L"]["sku"] == "VAR-TEST-BLK-L"

        # Check White color
        white_color = next(c for c in data["colors"] if c["name"] == "Trắng")
        assert len(white_color["images"]) == 1
        assert white_color["images"][0]["url"] == "https://example.com/white1.jpg"

        white_sizes = {s["size"]: s for s in white_color["sizes"]}
        assert white_sizes["M"]["in_stock"] is False
        assert white_sizes["L"]["in_stock"] is False

        # Common image
        assert len(data["common_images"]) == 1
        assert data["common_images"][0]["url"] == "https://example.com/common_size_chart.jpg"

    finally:
        db.close()


if __name__ == "__main__":
    test_variant_stock_and_color_galleries()
    print("ALL VARIANT AND COLOR TESTS PASSED!")
