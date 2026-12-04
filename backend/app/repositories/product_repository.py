from typing import List, Optional, Set, Tuple
from sqlalchemy.orm import Session, joinedload, selectinload
from sqlalchemy import select, func, desc, asc
from app.models.product import (
    Product, ProductDetail, ProductAttribute, ProductFeature,
    ProductColor, ProductImage, ProductVariant
)


class ProductRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, product_id: int, eager: bool = True) -> Optional[Product]:
        query = self.db.query(Product).filter(Product.id == product_id)
        if eager:
            query = query.options(
                joinedload(Product.detail),
                joinedload(Product.category),
                selectinload(Product.colors).selectinload(ProductColor.images),
                selectinload(Product.colors).selectinload(ProductColor.variants),
                selectinload(Product.images),
                selectinload(Product.variants),
                selectinload(Product.attributes),
                selectinload(Product.features),
            )
        return query.first()

    def get_by_slug(self, slug: str, eager: bool = True, active_only: bool = True) -> Optional[Product]:
        query = self.db.query(Product).filter((Product.slug == slug) | (Product.sku == slug))
        if active_only:
            query = query.filter(Product.status == "active")
        if eager:
            query = query.options(
                joinedload(Product.detail),
                joinedload(Product.category),
                selectinload(Product.colors).selectinload(ProductColor.images),
                selectinload(Product.colors).selectinload(ProductColor.variants),
                selectinload(Product.images),
                selectinload(Product.variants),
                selectinload(Product.attributes),
                selectinload(Product.features),
            )
        return query.first()

    def get_bestsellers(self, limit: int = 10) -> List[Product]:
        """
        Retrieve top selling products (status='active' only) ordered by sold_count DESC.
        Uses selectinload for colors and images to prevent N+1 queries for product cards.
        """
        return (
            self.db.query(Product)
            .filter(Product.status == "active")
            .options(
                selectinload(Product.colors),
                selectinload(Product.images),
                selectinload(Product.variants),
            )
            .order_by(desc(Product.sold_count), desc(Product.created_at))
            .limit(limit)
            .all()
        )

    def get_paginated(
        self,
        category_ids: Optional[Set[int]] = None,
        sort: str = "newest",
        page: int = 1,
        page_size: int = 20,
        active_only: bool = True,
    ) -> Tuple[List[Product], int]:
        query = self.db.query(Product)

        if active_only:
            query = query.filter(Product.status == "active")

        if category_ids:
            query = query.filter(Product.category_id.in_(category_ids))

        total = query.count()

        # Sorting logic
        if sort == "bestseller":
            query = query.order_by(desc(Product.sold_count), desc(Product.created_at))
        elif sort == "price_asc":
            effective_price = func.coalesce(Product.sale_price, Product.base_price)
            query = query.order_by(asc(effective_price), desc(Product.created_at))
        elif sort == "price_desc":
            effective_price = func.coalesce(Product.sale_price, Product.base_price)
            query = query.order_by(desc(effective_price), desc(Product.created_at))
        else:  # newest
            query = query.order_by(desc(Product.created_at))

        # Eager load for product cards
        query = query.options(
            selectinload(Product.colors),
            selectinload(Product.images),
            selectinload(Product.variants),
        )

        items = query.offset((page - 1) * page_size).limit(page_size).all()
        return items, total

    def update_status(self, product_id: int, status: str) -> Optional[Product]:
        product = self.get_by_id(product_id, eager=False)
        if product:
            product.status = status
            self.db.commit()
            self.db.refresh(product)
        return product

    def update_variant_stock(self, variant_id: int, stock: int) -> Optional[ProductVariant]:
        variant = self.db.query(ProductVariant).filter(ProductVariant.id == variant_id).first()
        if variant:
            variant.stock = stock
            self.db.commit()
            self.db.refresh(variant)
        return variant

    def delete(self, product: Product) -> None:
        self.db.delete(product)
        self.db.commit()
