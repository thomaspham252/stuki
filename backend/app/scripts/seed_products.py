import sys
import os

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from app.database.session import SessionLocal
from app.models.category import Category
from app.models.product import (
    Product, ProductDetail, ProductAttribute, ProductFeature,
    ProductColor, ProductImage, ProductVariant
)


def seed_data():
    db = SessionLocal()
    try:
        print(">>> Starting Comprehensive Product Seeding from Mock Data...")

        # 1. Categories
        def get_or_create_category(name: str, slug: str, parent_id=None):
            cat = db.query(Category).filter(Category.slug == slug).first()
            if not cat:
                cat = Category(name=name, slug=slug, parent_id=parent_id)
                db.add(cat)
                db.flush()
                print(f"  + Category created: {name} ({slug})")
            return cat

        cat_men = get_or_create_category("Thời trang nam", "thoi-trang-nam")
        cat_tops = get_or_create_category("Áo nam", "ao-nam", parent_id=cat_men.id)
        cat_jackets = get_or_create_category("Áo khoác", "ao-khoac", parent_id=cat_tops.id)
        cat_tshirts = get_or_create_category("Áo thun", "ao-thun", parent_id=cat_tops.id)
        cat_polos = get_or_create_category("Áo polo", "ao-polo", parent_id=cat_tops.id)
        cat_shirts = get_or_create_category("Áo sơ mi", "ao-so-mi", parent_id=cat_tops.id)
        cat_autumn = get_or_create_category("Đồ thu", "do-thu", parent_id=cat_tops.id)

        cat_bottoms = get_or_create_category("Quần nam", "quan-nam", parent_id=cat_men.id)
        cat_jeans = get_or_create_category("Jeans", "jeans", parent_id=cat_bottoms.id)
        cat_trousers = get_or_create_category("Quần tây", "quan-tay", parent_id=cat_bottoms.id)
        cat_shorts = get_or_create_category("Quần short", "quan-short", parent_id=cat_bottoms.id)
        cat_pants = get_or_create_category("Quần", "quan", parent_id=cat_bottoms.id)

        category_slug_map = {
            "Áo khoác": cat_jackets,
            "Áo thun": cat_tshirts,
            "Áo polo": cat_polos,
            "Áo sơ mi": cat_shirts,
            "Đồ thu": cat_autumn,
            "Jeans": cat_jeans,
            "Quần": cat_pants,
            "Quần tây": cat_trousers,
            "Quần short": cat_shorts,
        }

        # 2. Seed Flagship Product: BELVAR JACKET
        belvar_slug = "ao-khoac-ni-nam-belvar-form-regular"
        belvar = db.query(Product).filter(Product.slug == belvar_slug).first()

        if not belvar:
            belvar = Product(
                category_id=cat_jackets.id,
                sku="AK-0225041",
                slug=belvar_slug,
                name="Áo Khoác Nỉ Nam Belvar Form Regular",
                base_price=850000,
                sale_price=695000,
                status="active",
                sold_count=520,
            )
            db.add(belvar)
            db.flush()

            belvar_html_desc = (
                "<h3>BỘ SƯU TẬP SPORTCATION COLLECTION</h3>"
                "<h4>“No Chill. Just Thrill.” | FW2026</h4>"
                "<p>Lấy cảm hứng từ tinh thần thể thao năng động kết hợp cùng hơi thở thời trang đường phố hiện đại, "
                "Sportcation Collection mang đến những thiết kế phóng khoáng, trẻ trung và tràn đầy năng lượng tích cực cho nam giới hiện đại.</p>"
                "<p>Từng chi tiết may đo đều được chăm chút tỉ mỉ từ chất liệu vải nỉ da cá cao cấp, giữ ấm vừa phải cho thời tiết giao mùa, "
                "tôn dáng chuẩn thể thao nhưng vẫn thoải mái tuyệt đối trong mọi vận động.</p>"
                "<ul>"
                "<li>Áo Khoác Nỉ Nam Belvar Form Regular</li>"
                "<li>Chất liệu: Nỉ Da Cá (100% Cotton)</li>"
                "<li>Form: Regular Fit thoải mái</li>"
                "<li>Màu sắc: Xanh Đen, Xám Tiêu, Đen Tuyền</li>"
                "</ul>"
            )

            detail = ProductDetail(
                product_id=belvar.id,
                description=belvar_html_desc,
                overview_image="https://images.unsplash.com/photo-1516257984-b1b4d707412e?q=80&w=900&h=1200&auto=format&fit=crop",
                fabric_title="CHẤT LIỆU VẢI",
                fabric_desc="Vải nỉ da cá dệt chéo tay cao cấp giúp hạn chế cảm giác lạnh buốt và cực kỳ phù hợp cho những ngày tiết trời giao mùa se lạnh.",
                size_guide_url="/huong-dan-chon-size",
            )
            db.add(detail)

            # Attributes
            specs = [
                ("Chất liệu", "Vải nỉ da cá (100% Cotton)", 0),
                ("Màu sắc", "Xanh đen phối tay kem", 1),
                ("Kiểu dáng", "Regular Fit tôn dáng", 2),
                ("Phù hợp", "Mặc hàng ngày, đi chơi, thể thao", 3),
            ]
            for k, v, order in specs:
                db.add(ProductAttribute(product_id=belvar.id, attr_key=k, attr_value=v, sort_order=order))

            # Features - Highlight (3 icon badges)
            highlights = [
                ("NĂNG ĐỘNG", "activity", 0),
                ("DỄ LAYER", "layers", 1),
                ("GIỮ ẤM", "thermometer", 2),
            ]
            for t, icon, order in highlights:
                db.add(ProductFeature(product_id=belvar.id, group_type="highlight", title=t, icon=icon, sort_order=order))

            # Features - Fabric (4 icon badges)
            fabrics = [
                ("Mềm mại", "sparkles", 0),
                ("Dày vừa", "layers", 1),
                ("Ấm áp", "thermometer", 2),
                ("Dễ chịu", "feather", 3),
            ]
            for t, icon, order in fabrics:
                db.add(ProductFeature(product_id=belvar.id, group_type="fabric", title=t, icon=icon, sort_order=order))

            # Colors and their galleries
            color_data = [
                (
                    "Xanh Đen",
                    "#18263E",
                    "https://images.unsplash.com/photo-1548883354-7622d03aca27?q=80&w=300&h=400&auto=format&fit=crop",
                    [
                        "https://images.unsplash.com/photo-1548883354-7622d03aca27?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1516257984-b1b4d707412e?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=900&auto=format&fit=crop",
                    ],
                ),
                (
                    "Xám Tiêu",
                    "#6B7280",
                    "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=300&h=400&auto=format&fit=crop",
                    [
                        "https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?q=80&w=900&auto=format&fit=crop",
                    ],
                ),
                (
                    "Đen Tuyền",
                    "#111111",
                    "https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=300&h=400&auto=format&fit=crop",
                    [
                        "https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1548883354-7622d03aca27?q=80&w=900&auto=format&fit=crop",
                        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=900&auto=format&fit=crop",
                    ],
                ),
            ]

            sizes = ["S", "M", "L", "XL"]

            for col_idx, (c_name, c_hex, c_thumb, c_gallery) in enumerate(color_data):
                color_obj = ProductColor(
                    product_id=belvar.id,
                    name=c_name,
                    hex_code=c_hex,
                    thumbnail=c_thumb,
                    sort_order=col_idx,
                )
                db.add(color_obj)
                db.flush()

                # Gallery images for this color
                for img_idx, img_url in enumerate(c_gallery):
                    db.add(ProductImage(
                        product_id=belvar.id,
                        color_id=color_obj.id,
                        url=img_url,
                        sort_order=img_idx,
                    ))

                # Variants for this color
                for s in sizes:
                    stock_qty = 20 if (c_name != "Đen Tuyền" or s != "XL") else 0
                    db.add(ProductVariant(
                        product_id=belvar.id,
                        color_id=color_obj.id,
                        size=s,
                        sku=f"AK-0225041-{c_name[:2].upper()}-{s}",
                        stock=stock_qty,
                    ))

            print(f"  + Seeded Flagship Product: {belvar.name}")

        # 3. Seed other mock catalog products from mock-data.ts
        catalog_items = [
            # FLASH SALE PRODUCTS
            {
                "id": "fs-1", "name": "Quần Khaki Slimfit Co Giãn TechUrban", "category": "Quần",
                "price": 395000, "originalPrice": 495000, "sold": 410,
                "image": "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Đen", "#111111"), ("Xám", "#707070"), ("Be", "#c8bca9")],
                "sizes": ["29", "30", "31", "32"]
            },
            {
                "id": "fs-2", "name": "Quần Short Kaki Túi Hộp Co Giãn", "category": "Quần short",
                "price": 295000, "originalPrice": 395000, "sold": 380,
                "image": "https://images.unsplash.com/photo-1560243563-062bfc001d68?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Đen", "#111111"), ("Xanh navy", "#182c4d")],
                "sizes": ["M", "L", "XL"]
            },
            {
                "id": "fs-3", "name": "Áo Khoác Gió Hai Lớp Chống Nước Form Relax", "category": "Áo khoác",
                "price": 595000, "originalPrice": 750000, "sold": 490,
                "image": "https://images.unsplash.com/photo-1548883354-7622d03aca27?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Trắng be", "#e5ded3"), ("Đen", "#111111")],
                "sizes": ["S", "M", "L", "XL"]
            },
            {
                "id": "fs-5", "name": "Áo Sơ Mi Tay Ngắn Họa Tiết Tropical", "category": "Áo sơ mi",
                "price": 345000, "originalPrice": 450000, "sold": 290,
                "image": "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Họa tiết đen trắng", "#2b2b2b")],
                "sizes": ["M", "L", "XL"]
            },
            {
                "id": "fs-6", "name": "Áo Thun Cotton Compact Cổ Tròn 240 GSM", "category": "Áo thun",
                "price": 245000, "originalPrice": 320000, "sold": 350,
                "image": "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Đen", "#111111"), ("Trắng", "#ffffff"), ("Olive", "#556b2f")],
                "sizes": ["S", "M", "L", "XL"]
            },
            {
                "id": "fs-7", "name": "Áo Polo Pique Cotton Thoáng Khí Form Regular", "category": "Áo polo",
                "price": 285000, "originalPrice": 380000, "sold": 320,
                "image": "https://images.unsplash.com/photo-1581655353564-df123a1eb820?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Xanh navy", "#182c4d"), ("Trắng", "#ffffff")],
                "sizes": ["M", "L", "XL"]
            },
            {
                "id": "fs-8", "name": "Quần Jeans Baggy Trơn Màu Xanh Retro", "category": "Jeans",
                "price": 485000, "originalPrice": 620000, "sold": 440,
                "image": "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Xanh retro", "#415f8a"), ("Đen wash", "#2b2b2b")],
                "sizes": ["29", "30", "31", "32"]
            },
            # JEANS PRODUCTS
            {
                "id": "jn-1", "name": "Quần Jeans Slimfit TechUrban Siêu Co Giãn", "category": "Jeans",
                "price": 495000, "originalPrice": 650000, "sold": 370,
                "image": "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Xanh nhạt", "#8fb8de"), ("Xanh đậm", "#23416e")],
                "sizes": ["29", "30", "31", "32", "34"]
            },
            {
                "id": "jn-2", "name": "Quần Jeans Baggy Suông Rộng Rách Gối", "category": "Jeans",
                "price": 545000, "originalPrice": 690000, "sold": 280,
                "image": "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Đen xám wash", "#3a3a3a")],
                "sizes": ["29", "30", "31", "32"]
            },
            # AUTUMN PRODUCTS
            {
                "id": "au-1", "name": "Áo Khoác Bomber Kaki Lót Dù Hai Lớp", "category": "Đồ thu",
                "price": 685000, "originalPrice": 850000, "sold": 460,
                "image": "https://images.unsplash.com/photo-1551028719-00167b16eac5?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Rêu", "#4b5320"), ("Đen", "#111111")],
                "sizes": ["M", "L", "XL"]
            },
            {
                "id": "au-2", "name": "Áo Hoodie Zip Nỉ Chân Cua 350 GSM", "category": "Đồ thu",
                "price": 525000, "originalPrice": 650000, "sold": 330,
                "image": "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Kem", "#f0ede6"), ("Xám khói", "#6c757d")],
                "sizes": ["M", "L", "XL"]
            },
            # T-SHIRT PRODUCTS
            {
                "id": "ts-1", "name": "Áo Thun Cổ Tròn Cotton In Họa Tiết Sportcation", "category": "Áo thun",
                "price": 295000, "originalPrice": 380000, "sold": 310,
                "image": "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Trắng", "#ffffff"), ("Đen", "#111111")],
                "sizes": ["S", "M", "L", "XL"]
            },
            {
                "id": "ts-3", "name": "Áo Thun Basic Trơn Heavyweight 280 GSM Form Boxy", "category": "Áo thun",
                "price": 265000, "originalPrice": 350000, "sold": 420,
                "image": "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Đen tuyền", "#111111"), ("Trắng", "#ffffff")],
                "sizes": ["S", "M", "L", "XL"]
            },
            # TROUSERS PRODUCTS
            {
                "id": "tr-1", "name": "Quần Tây Xếp Ly Ống Suông Rộng Smart Casual", "category": "Quần tây",
                "price": 495000, "originalPrice": 620000, "sold": 390,
                "image": "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Nâu be", "#8b7e66"), ("Đen", "#111111")],
                "sizes": ["29", "30", "31", "32"]
            },
            {
                "id": "tr-2", "name": "Quần Tây Lưng Thun Co Giãn Thoải Mái Ống Đứng", "category": "Quần tây",
                "price": 465000, "originalPrice": 580000, "sold": 350,
                "image": "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=600&h=800&auto=format&fit=crop",
                "colors": [("Xám tro", "#949494"), ("Đen", "#111111")],
                "sizes": ["29", "30", "31", "32"]
            },
        ]

        for item in catalog_items:
            cat_target = category_slug_map.get(item["category"], cat_jackets)
            prod_sku = f"SKU-{item['id'].upper()}"
            prod_slug = item["id"]  # Using id (e.g. fs-1, jn-1) as slug for direct route lookup

            existing = db.query(Product).filter((Product.slug == prod_slug) | (Product.sku == prod_sku)).first()
            if not existing:
                prod = Product(
                    category_id=cat_target.id,
                    sku=prod_sku,
                    slug=prod_slug,
                    name=item["name"],
                    base_price=item["originalPrice"],
                    sale_price=item["price"],
                    status="active",
                    sold_count=item.get("sold", 100),
                )
                db.add(prod)
                db.flush()

                # Detail
                db.add(ProductDetail(
                    product_id=prod.id,
                    description=f"<p>{item['name']} - Sản phẩm thời trang chất lượng cao từ TSUKI.</p>",
                    overview_image=item["image"],
                    fabric_title="Chất liệu cao cấp",
                    fabric_desc="Đem lại trải nghiệm thoải mái và tự tin cho mọi người mặc.",
                    size_guide_url="/huong-dan-chon-size",
                ))

                # Attributes
                db.add(ProductAttribute(product_id=prod.id, attr_key="Chất liệu", attr_value="Cotton / Denim chọn lọc", sort_order=0))
                db.add(ProductAttribute(product_id=prod.id, attr_key="Kiểu dáng", attr_value="Form dáng chuẩn hiện đại", sort_order=1))

                # Features
                db.add(ProductFeature(product_id=prod.id, group_type="highlight", title="Năng động", icon="activity", sort_order=0))
                db.add(ProductFeature(product_id=prod.id, group_type="highlight", title="Dễ layer", icon="layers", sort_order=1))
                db.add(ProductFeature(product_id=prod.id, group_type="fabric", title="Thoáng khí", icon="feather", sort_order=0))
                db.add(ProductFeature(product_id=prod.id, group_type="fabric", title="Bền màu", icon="sparkles", sort_order=1))

                # Common image
                db.add(ProductImage(product_id=prod.id, color_id=None, url=item["image"], sort_order=0))

                # Colors & Variants
                for c_idx, (c_name, c_hex) in enumerate(item["colors"]):
                    col_obj = ProductColor(
                        product_id=prod.id,
                        name=c_name,
                        hex_code=c_hex,
                        thumbnail=item["image"],
                        sort_order=c_idx,
                    )
                    db.add(col_obj)
                    db.flush()

                    # Color image
                    db.add(ProductImage(product_id=prod.id, color_id=col_obj.id, url=item["image"], sort_order=0))

                    # Variants
                    for size in item["sizes"]:
                        db.add(ProductVariant(
                            product_id=prod.id,
                            color_id=col_obj.id,
                            size=size,
                            sku=f"{prod_sku}-C{c_idx+1}-{size}",
                            stock=25,
                        ))

                print(f"  + Seeded Catalog Product: {item['name']} ({prod_slug})")

        db.commit()
        print(">>> Comprehensive database seeding completed successfully!")
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
