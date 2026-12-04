import uuid
from typing import Optional
from sqlalchemy.orm import Session, selectinload, joinedload
from app.models.cart import Cart, CartItem
from app.models.product import Product, ProductColor, ProductVariant


class CartRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_cart_with_items(self, cart_id: uuid.UUID) -> Optional[Cart]:
        """
        Load cart and all nested items/variants/products/colors/images using selectinload
        to avoid N+1 queries.
        """
        return (
            self.db.query(Cart)
            .filter(Cart.id == cart_id)
            .options(
                selectinload(Cart.items)
                .selectinload(CartItem.variant)
                .selectinload(ProductVariant.product)
                .selectinload(Product.images),
                selectinload(Cart.items)
                .selectinload(CartItem.variant)
                .selectinload(ProductVariant.color)
                .selectinload(ProductColor.images),
            )
            .first()
        )

    def get_cart_for_update(self, cart_id: uuid.UUID) -> Optional[Cart]:
        return (
            self.db.query(Cart)
            .filter(Cart.id == cart_id)
            .populate_existing()
            .with_for_update()
            .first()
        )

    def get_variant_for_update(self, variant_id: int) -> Optional[ProductVariant]:
        return (
            self.db.query(ProductVariant)
            .options(joinedload(ProductVariant.product, innerjoin=True))
            .filter(ProductVariant.id == variant_id)
            .populate_existing()
            .with_for_update(of=ProductVariant)
            .first()
        )

    def get_cart_item_for_update(self, cart_id: uuid.UUID, variant_id: int) -> Optional[CartItem]:
        return (
            self.db.query(CartItem)
            .filter(CartItem.cart_id == cart_id, CartItem.variant_id == variant_id)
            .populate_existing()
            .with_for_update()
            .first()
        )
