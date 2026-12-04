from datetime import datetime, timezone
from typing import List, Optional, Set, Tuple, Dict, Any
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.sanitizer import sanitize_html
from app.repositories.product_repository import ProductRepository
from app.repositories.category_repository import CategoryRepository
from app.services.category_service import CategoryService
from app.models.product import (
    Product, ProductDetail, ProductAttribute, ProductFeature,
    ProductColor, ProductImage, ProductVariant
)
from app.schemas.product import (
    ProductCardResponse, ProductCardColor, ProductCardVariant, ProductListResponse,
    ProductDetailAggregatedResponse, ProductDetailInfo,
    ProductAttributeItem, ProductFeatureItem, ProductImageItem,
    ProductColorDetailedItem, VariantSizeItem,
    ProductCreateComprehensiveRequest, ProductUpdateComprehensiveRequest
)
from app.schemas.category import CategoryResponse
from app.schemas.error import AppException


class ProductService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = ProductRepository(db)
        self.category_service = CategoryService(db)

    def _compute_product_fields(self, product: Product) -> Dict[str, Any]:
        """
        Dynamically calculate transient business fields (discount_percent, is_new, is_sale, in_stock).
        """
        base = float(product.base_price) if product.base_price else 0.0
        sale = float(product.sale_price) if product.sale_price is not None else None

        if sale is not None and sale < base and base > 0:
            discount_percent = round(((base - sale) / base) * 100)
            is_sale = True
        else:
            discount_percent = 0
            is_sale = False

        # is_new calculation based on configured days
        now = datetime.now(timezone.utc)
        created = product.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        delta_days = (now - created).days
        is_new = delta_days <= settings.PRODUCT_NEW_DAYS

        # in_stock calculation
        variants = product.variants or []
        total_stock = sum(v.stock for v in variants)
        in_stock = total_stock > 0

        return {
            "discount_percent": discount_percent,
            "is_sale": is_sale,
            "is_new": is_new,
            "in_stock": in_stock,
        }

    def _to_card_response(self, product: Product) -> ProductCardResponse:
        computed = self._compute_product_fields(product)

        # Find cover image (first image of first color or first common image)
        cover_image = None
        if product.images:
            sorted_imgs = sorted(product.images, key=lambda x: x.sort_order)
            if sorted_imgs:
                cover_image = sorted_imgs[0].url

        colors = [
            ProductCardColor(
                id=c.id,
                name=c.name,
                hex_code=c.hex_code,
                thumbnail=c.thumbnail,
            )
            for c in sorted(product.colors or [], key=lambda x: x.sort_order)
        ]

        color_name_map = {c.id: c.name for c in (product.colors or [])}
        variants = [
            ProductCardVariant(
                id=v.id,
                color_id=v.color_id,
                color_name=color_name_map.get(v.color_id, ""),
                size=v.size,
                sku=v.sku,
                stock=v.stock,
                in_stock=v.stock > 0,
                price_override=float(v.price_override) if v.price_override is not None else None,
            )
            for v in (product.variants or [])
        ]

        return ProductCardResponse(
            id=product.id,
            sku=product.sku,
            name=product.name,
            slug=product.slug,
            base_price=float(product.base_price),
            sale_price=float(product.sale_price) if product.sale_price is not None else None,
            discount_percent=computed["discount_percent"],
            is_new=computed["is_new"],
            is_sale=computed["is_sale"],
            in_stock=computed["in_stock"],
            cover_image=cover_image,
            colors=colors,
            variants=variants,
        )

    def get_product_detail_by_slug(self, slug: str, active_only: bool = True) -> ProductDetailAggregatedResponse:
        product = self.repo.get_by_slug(slug, eager=True, active_only=active_only)
        if not product:
            raise AppException(status_code=404, field="product", code="NOT_FOUND")

        computed = self._compute_product_fields(product)
        breadcrumb = self.category_service.get_breadcrumb(product.category)

        # Attributes sorted by sort_order
        attributes = [
            ProductAttributeItem(
                id=a.id,
                attr_key=a.attr_key,
                attr_value=a.attr_value,
                sort_order=a.sort_order,
            )
            for a in sorted(product.attributes or [], key=lambda x: x.sort_order)
        ]

        # Features separated by group_type
        features: Dict[str, List[ProductFeatureItem]] = {"highlight": [], "fabric": []}
        for f in sorted(product.features or [], key=lambda x: x.sort_order):
            item = ProductFeatureItem(
                id=f.id,
                group_type=f.group_type,
                title=f.title,
                icon=f.icon,
                sort_order=f.sort_order,
            )
            if f.group_type in features:
                features[f.group_type].append(item)

        # Colors with nested images and sizes
        colors_detail: List[ProductColorDetailedItem] = []
        for c in sorted(product.colors or [], key=lambda x: x.sort_order):
            c_images = [
                ProductImageItem(id=img.id, url=img.url, sort_order=img.sort_order)
                for img in sorted(product.images or [], key=lambda x: x.sort_order)
                if img.color_id == c.id
            ]
            c_sizes = [
                VariantSizeItem(
                    variant_id=v.id,
                    size=v.size,
                    sku=v.sku,
                    stock=v.stock,
                    in_stock=(v.stock > 0),
                    price_override=float(v.price_override) if v.price_override is not None else None,
                )
                for v in (product.variants or [])
                if v.color_id == c.id
            ]
            colors_detail.append(
                ProductColorDetailedItem(
                    id=c.id,
                    name=c.name,
                    hex_code=c.hex_code,
                    thumbnail=c.thumbnail,
                    sort_order=c.sort_order,
                    images=c_images,
                    sizes=c_sizes,
                )
            )

        common_images = [
            ProductImageItem(id=img.id, url=img.url, sort_order=img.sort_order)
            for img in sorted(product.images or [], key=lambda x: x.sort_order)
            if img.color_id is None
        ]

        detail_info = None
        if product.detail:
            detail_info = ProductDetailInfo(
                description=product.detail.description,
                overview_image=product.detail.overview_image,
                fabric_title=product.detail.fabric_title,
                fabric_desc=product.detail.fabric_desc,
                size_guide_url=product.detail.size_guide_url,
            )

        return ProductDetailAggregatedResponse(
            id=product.id,
            sku=product.sku,
            slug=product.slug,
            name=product.name,
            base_price=float(product.base_price),
            sale_price=float(product.sale_price) if product.sale_price is not None else None,
            status=product.status,
            sold_count=product.sold_count,
            created_at=product.created_at,
            updated_at=product.updated_at,
            discount_percent=computed["discount_percent"],
            is_new=computed["is_new"],
            is_sale=computed["is_sale"],
            in_stock=computed["in_stock"],
            category=CategoryResponse.model_validate(product.category),
            breadcrumb=breadcrumb,
            detail=detail_info,
            attributes=attributes,
            features=features,
            colors=colors_detail,
            common_images=common_images,
        )

    def get_bestsellers(self, limit: int = 10) -> List[ProductCardResponse]:
        products = self.repo.get_bestsellers(limit=limit)
        return [self._to_card_response(p) for p in products]

    def get_products_paginated(
        self,
        category_slug: Optional[str] = None,
        sort: str = "newest",
        page: int = 1,
        page_size: int = 20,
    ) -> ProductListResponse:
        category_ids = None
        if category_slug:
            category_ids = self.category_service.get_descendant_category_ids_by_slug(category_slug)
            if category_ids is None:
                # Category slug not found -> empty list
                return ProductListResponse(items=[], total=0, page=page, page_size=page_size, total_pages=0)

        items, total = self.repo.get_paginated(
            category_ids=category_ids,
            sort=sort,
            page=page,
            page_size=page_size,
            active_only=True,
        )

        total_pages = (total + page_size - 1) // page_size if total > 0 else 0
        card_items = [self._to_card_response(p) for p in items]

        return ProductListResponse(
            items=card_items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    # --- Admin Comprehensive Creation (Atomic 1-Transaction) ---
    def create_product_atomic(self, payload: ProductCreateComprehensiveRequest) -> ProductDetailAggregatedResponse:
        # 1. Business validations
        if payload.sale_price is not None and payload.sale_price > payload.base_price:
            raise AppException(status_code=400, field="sale_price", code="SALE_PRICE_GREATER_THAN_BASE")

        existing_sku = self.db.query(Product).filter(Product.sku == payload.sku).first()
        if existing_sku:
            raise AppException(status_code=400, field="sku", code="ALREADY_EXISTS")

        existing_slug = self.db.query(Product).filter(Product.slug == payload.slug).first()
        if existing_slug:
            raise AppException(status_code=400, field="slug", code="ALREADY_EXISTS")

        category = CategoryRepository(self.db).get_by_id(payload.category_id)
        if not category:
            raise AppException(status_code=400, field="category_id", code="NOT_FOUND")

        # 2. Atomic database transaction
        try:
            # Create Product
            product = Product(
                category_id=payload.category_id,
                sku=payload.sku,
                slug=payload.slug,
                name=payload.name,
                base_price=payload.base_price,
                sale_price=payload.sale_price,
                status=payload.status,
                sold_count=payload.sold_count,
            )
            self.db.add(product)
            self.db.flush()  # Generates product.id

            # Create Detail with sanitized HTML
            if payload.detail:
                sanitized_desc = sanitize_html(payload.detail.description)
                detail = ProductDetail(
                    product_id=product.id,
                    description=sanitized_desc,
                    overview_image=payload.detail.overview_image,
                    fabric_title=payload.detail.fabric_title,
                    fabric_desc=payload.detail.fabric_desc,
                    size_guide_url=payload.detail.size_guide_url,
                )
                self.db.add(detail)

            # Create Attributes
            for attr in payload.attributes:
                self.db.add(ProductAttribute(
                    product_id=product.id,
                    attr_key=attr.attr_key,
                    attr_value=attr.attr_value,
                    sort_order=attr.sort_order,
                ))

            # Create Features
            for feat in payload.features:
                self.db.add(ProductFeature(
                    product_id=product.id,
                    group_type=feat.group_type,
                    title=feat.title,
                    icon=feat.icon,
                    sort_order=feat.sort_order,
                ))

            # Create Colors and map name -> color.id
            color_id_map: Dict[str, int] = {}
            for col in payload.colors:
                color_obj = ProductColor(
                    product_id=product.id,
                    name=col.name,
                    hex_code=col.hex_code,
                    thumbnail=col.thumbnail,
                    sort_order=col.sort_order,
                )
                self.db.add(color_obj)
                self.db.flush()
                color_id_map[col.name] = color_obj.id

            # Create Images
            for img in payload.images:
                color_id = color_id_map.get(img.color_name) if img.color_name else None
                self.db.add(ProductImage(
                    product_id=product.id,
                    color_id=color_id,
                    url=img.url,
                    sort_order=img.sort_order,
                ))

            # Create Variants
            for var in payload.variants:
                if var.color_name not in color_id_map:
                    raise AppException(
                        status_code=400,
                        field="variants",
                        code="INVALID_COLOR_NAME"
                    )
                color_id = color_id_map[var.color_name]
                self.db.add(ProductVariant(
                    product_id=product.id,
                    color_id=color_id,
                    size=var.size,
                    sku=var.sku,
                    stock=var.stock,
                    price_override=var.price_override,
                ))

            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

        return self.get_product_detail_by_slug(product.slug, active_only=False)

    def update_product_atomic(self, product_id: int, payload: ProductUpdateComprehensiveRequest) -> ProductDetailAggregatedResponse:
        product = self.repo.get_by_id(product_id, eager=True)
        if not product:
            raise AppException(status_code=404, field="product", code="NOT_FOUND")

        new_base = payload.base_price if payload.base_price is not None else float(product.base_price)
        new_sale = payload.sale_price if payload.sale_price is not None else (float(product.sale_price) if product.sale_price is not None else None)
        if new_sale is not None and new_sale > new_base:
            raise AppException(status_code=400, field="sale_price", code="SALE_PRICE_GREATER_THAN_BASE")

        try:
            if payload.name is not None:
                product.name = payload.name
            if payload.sku is not None:
                product.sku = payload.sku
            if payload.slug is not None:
                product.slug = payload.slug
            if payload.base_price is not None:
                product.base_price = payload.base_price
            if payload.sale_price is not None:
                product.sale_price = payload.sale_price
            if payload.status is not None:
                product.status = payload.status
            if payload.category_id is not None:
                product.category_id = payload.category_id

            if payload.detail is not None:
                if not product.detail:
                    product.detail = ProductDetail(product_id=product.id)
                if payload.detail.description is not None:
                    product.detail.description = sanitize_html(payload.detail.description)
                if payload.detail.overview_image is not None:
                    product.detail.overview_image = payload.detail.overview_image
                if payload.detail.fabric_title is not None:
                    product.detail.fabric_title = payload.detail.fabric_title
                if payload.detail.fabric_desc is not None:
                    product.detail.fabric_desc = payload.detail.fabric_desc
                if payload.detail.size_guide_url is not None:
                    product.detail.size_guide_url = payload.detail.size_guide_url

            self.db.commit()
        except Exception:
            self.db.rollback()
            raise

        return self.get_product_detail_by_slug(product.slug, active_only=False)

    def update_product_status(self, product_id: int, status: str) -> Product:
        product = self.repo.update_status(product_id, status)
        if not product:
            raise AppException(status_code=404, field="product", code="NOT_FOUND")
        return product

    def update_variant_stock(self, variant_id: int, stock: int) -> ProductVariant:
        variant = self.repo.update_variant_stock(variant_id, stock)
        if not variant:
            raise AppException(status_code=404, field="variant", code="NOT_FOUND")
        return variant

    def delete_product(self, product_id: int) -> None:
        product = self.repo.get_by_id(product_id, eager=False)
        if not product:
            raise AppException(status_code=404, field="product", code="NOT_FOUND")
        self.repo.delete(product)
