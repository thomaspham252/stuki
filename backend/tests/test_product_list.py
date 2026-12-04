import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database.session import SessionLocal
from app.models.category import Category
from app.models.product import Product

client = TestClient(app)


def setup_list_test_data():
    db = SessionLocal()
    try:
        # Cleanup
        db.query(Product).filter(Product.sku.like("LIST-TEST-%")).delete(synchronize_session=False)
        db.query(Category).filter(Category.slug.in_(["cat-parent-test", "cat-child1-test", "cat-child2-test"])).delete(synchronize_session=False)
        db.commit()

        # Hierarchy: Parent -> Child 1 and Child 2
        p_cat = Category(name="Thời Trang Nam Test", slug="cat-parent-test")
        db.add(p_cat)
        db.flush()

        c1 = Category(name="Áo Khoác Test", slug="cat-child1-test", parent_id=p_cat.id)
        c2 = Category(name="Quần Jeans Test", slug="cat-child2-test", parent_id=p_cat.id)
        db.add_all([c1, c2])
        db.flush()

        # 4 products with high sold_count so test is independent of seeded DB products:
        # P1: in c1, sold=1000050, price=500k, sale=400k, status='active'
        p1 = Product(category_id=c1.id, sku="LIST-TEST-1", slug="list-test-p1", name="P1", base_price=500000, sale_price=400000, sold_count=1000050, status="active")
        # P2: in c2, sold=1000200, price=300k, sale=None, status='active'
        p2 = Product(category_id=c2.id, sku="LIST-TEST-2", slug="list-test-p2", name="P2", base_price=300000, sale_price=None, sold_count=1000200, status="active")
        # P3: in c2, sold=1000500, price=100k, sale=None, status='hidden' (Should NOT appear in public APIs)
        p3 = Product(category_id=c2.id, sku="LIST-TEST-3", slug="list-test-p3", name="P3", base_price=100000, sale_price=None, sold_count=1000500, status="hidden")
        # P4: in c1, sold=1000010, price=800k, sale=700k, status='active'
        p4 = Product(category_id=c1.id, sku="LIST-TEST-4", slug="list-test-p4", name="P4", base_price=800000, sale_price=700000, sold_count=1000010, status="active")

        db.add_all([p1, p2, p3, p4])
        db.commit()
    finally:
        db.close()


def test_bestsellers_endpoint():
    setup_list_test_data()
    res = client.get("/api/v1/products/bestsellers?limit=20")
    assert res.status_code == 200, res.text
    data = res.json()
    assert isinstance(data, list)

    # Check P3 (hidden) is NOT in the list even though it has sold_count=500
    skus = [p["sku"] for p in data]
    assert "LIST-TEST-3" not in skus

    # Verify descending sort by sold_count among our items
    our_items = [p for p in data if p["sku"] in ["LIST-TEST-2", "LIST-TEST-1", "LIST-TEST-4"]]
    assert len(our_items) == 3
    assert our_items[0]["sku"] == "LIST-TEST-2"  # sold=200
    assert our_items[1]["sku"] == "LIST-TEST-1"  # sold=50
    assert our_items[2]["sku"] == "LIST-TEST-4"  # sold=10


def test_category_descendants_filtering_and_sorting():
    setup_list_test_data()

    # 1. Filter by parent category -> should return products in child1 and child2 (P1, P2, P4)
    res = client.get("/api/v1/products?category=cat-parent-test&sort=price_asc")
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["total"] == 3
    items = data["items"]
    # Effective price: P2=300k, P1=400k (sale), P4=700k (sale)
    assert items[0]["sku"] == "LIST-TEST-2"
    assert items[1]["sku"] == "LIST-TEST-1"
    assert items[2]["sku"] == "LIST-TEST-4"

    # 2. Filter by child1 only -> should return P1 and P4
    res_child = client.get("/api/v1/products?category=cat-child1-test")
    assert res_child.status_code == 200
    data_child = res_child.json()
    assert data_child["total"] == 2
    child_skus = {p["sku"] for p in data_child["items"]}
    assert child_skus == {"LIST-TEST-1", "LIST-TEST-4"}

    # 3. Sort by price_desc
    res_desc = client.get("/api/v1/products?category=cat-parent-test&sort=price_desc")
    assert res_desc.status_code == 200
    items_desc = res_desc.json()["items"]
    assert items_desc[0]["sku"] == "LIST-TEST-4"
    assert items_desc[-1]["sku"] == "LIST-TEST-2"


if __name__ == "__main__":
    test_bestsellers_endpoint()
    test_category_descendants_filtering_and_sorting()
    print("ALL BESTSELLERS AND LIST TESTS PASSED!")
