import uuid
from datetime import datetime, timezone
from typing import Optional, Tuple
from sqlalchemy.orm import Session
from app.models.cart import Cart, CartItem
from app.models.product import Product, ProductVariant
from app.repositories.cart_repository import CartRepository
from app.schemas.cart import CartItemResponse, CartResponse
from app.schemas.error import AppException


def parse_cart_id(raw_cart_id: Optional[str]) -> Optional[uuid.UUID]:
    if not raw_cart_id:
        return None
    try:
        return uuid.UUID(raw_cart_id)
    except (ValueError, TypeError):
        return None


def resolve_variant_price(product: Product, variant: ProductVariant) -> Tuple[float, Optional[float]]:
    base_price = float(product.base_price)
    sale_price = float(product.sale_price) if product.sale_price is not None else None
    price_override = float(variant.price_override) if variant.price_override is not None else None

    if price_override is not None:
        unit_price = price_override
    elif sale_price is not None:
        unit_price = sale_price
    else:
        unit_price = base_price

    original_price = base_price if unit_price < base_price else None
    return unit_price, original_price


def resolve_variant_image(product: Product, variant: ProductVariant) -> Optional[str]:
    color = variant.color
    if color is not None:
        if color.images:
            sorted_color_imgs = sorted(color.images, key=lambda x: x.sort_order)
            if sorted_color_imgs:
                return sorted_color_imgs[0].url
        if color.thumbnail is not None:
            return color.thumbnail

    if product.images:
        sorted_prod_imgs = sorted(product.images, key=lambda x: x.sort_order)
        if sorted_prod_imgs:
            return sorted_prod_imgs[0].url

    return None


class CartService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = CartRepository(db)

    def _build_cart_response(self, cart: Optional[Cart]) -> CartResponse:
        if cart is None:
            return CartResponse(
                id=None,
                items=[],
                total_quantity=0,
                subtotal=0.0,
                has_warnings=False,
            )

        items_out: list[CartItemResponse] = []
        total_quantity = 0
        subtotal = 0.0
        has_warnings = False

        for item in cart.items:
            variant = item.variant
            product = variant.product
            color = variant.color

            unit_price, original_price = resolve_variant_price(product, variant)
            line_total = unit_price * item.quantity
            image = resolve_variant_image(product, variant)

            is_available = True
            warning: Optional[str] = None
            if product.status != "active":
                is_available = False
                warning = "Sản phẩm đã ngừng bán"
            elif variant.stock <= 0:
                is_available = False
                warning = "Biến thể đã hết hàng"
            elif item.quantity > variant.stock:
                is_available = False
                warning = f"Chỉ còn {variant.stock} sản phẩm trong kho"

            if not is_available:
                has_warnings = True

            total_quantity += item.quantity
            subtotal += line_total

            items_out.append(
                CartItemResponse(
                    id=item.id,
                    variant_id=variant.id,
                    product_id=product.id,
                    product_slug=product.slug,
                    product_name=product.name,
                    sku=variant.sku,
                    color_name=color.name if color is not None else "",
                    color_hex=color.hex_code if color is not None else None,
                    size=variant.size,
                    image=image,
                    unit_price=unit_price,
                    original_price=original_price,
                    quantity=item.quantity,
                    stock=variant.stock,
                    line_total=line_total,
                    is_available=is_available,
                    warning=warning,
                )
            )

        return CartResponse(
            id=str(cart.id),
            items=items_out,
            total_quantity=total_quantity,
            subtotal=subtotal,
            has_warnings=has_warnings,
        )

    def get_cart(self, raw_cart_id: Optional[str]) -> CartResponse:
        cart_uuid = parse_cart_id(raw_cart_id)
        if cart_uuid is None:
            return self._build_cart_response(None)

        cart = self.repo.get_cart_with_items(cart_uuid)
        return self._build_cart_response(cart)

    def add_item(
        self,
        raw_cart_id: Optional[str],
        variant_id: int,
        quantity: int,
        user_id: Optional[int] = None,
    ) -> Tuple[CartResponse, uuid.UUID]:
        variant = self.repo.get_variant_for_update(variant_id)
        if variant is None:
            raise AppException(status_code=404, field="variant_id", code="VARIANT_NOT_FOUND")

        if variant.product.status != "active":
            raise AppException(status_code=400, field="variant_id", code="PRODUCT_UNAVAILABLE")

        cart_uuid = parse_cart_id(raw_cart_id)
        cart: Optional[Cart] = None
        existing_item: Optional[CartItem] = None

        if cart_uuid is not None:
            cart = self.repo.get_cart_for_update(cart_uuid)
            if cart is not None:
                existing_item = self.repo.get_cart_item_for_update(cart.id, variant_id)

        current_qty = existing_item.quantity if existing_item is not None else 0
        new_qty = current_qty + quantity

        if variant.stock <= 0 or new_qty > variant.stock:
            raise AppException(status_code=400, field="quantity", code="INSUFFICIENT_STOCK")

        now = datetime.now(timezone.utc)

        if cart is None:
            cart = Cart(
                id=uuid.uuid4(),
                user_id=user_id,
                updated_at=now,
            )
            self.db.add(cart)
            self.db.flush()
        else:
            cart.updated_at = now

        if existing_item is not None:
            existing_item.quantity = new_qty
        else:
            new_item = CartItem(
                cart_id=cart.id,
                variant_id=variant_id,
                quantity=new_qty,
            )
            self.db.add(new_item)

        self.db.commit()
        loaded_cart = self.repo.get_cart_with_items(cart.id)
        return self._build_cart_response(loaded_cart), cart.id

    def update_item_quantity(
        self,
        raw_cart_id: Optional[str],
        variant_id: int,
        quantity: int,
    ) -> CartResponse:
        cart_uuid = parse_cart_id(raw_cart_id)
        if cart_uuid is None:
            raise AppException(status_code=404, field="cart", code="CART_NOT_FOUND")

        variant = self.repo.get_variant_for_update(variant_id)
        if variant is None:
            raise AppException(status_code=404, field="variant_id", code="VARIANT_NOT_FOUND")

        if variant.product.status != "active":
            raise AppException(status_code=400, field="variant_id", code="PRODUCT_UNAVAILABLE")

        cart = self.repo.get_cart_for_update(cart_uuid)
        if cart is None:
            raise AppException(status_code=404, field="cart", code="CART_NOT_FOUND")

        item = self.repo.get_cart_item_for_update(cart.id, variant_id)
        if item is None:
            raise AppException(status_code=404, field="variant_id", code="CART_ITEM_NOT_FOUND")

        if variant.stock <= 0 or quantity > variant.stock:
            raise AppException(status_code=400, field="quantity", code="INSUFFICIENT_STOCK")

        item.quantity = quantity
        cart.updated_at = datetime.now(timezone.utc)
        self.db.commit()

        loaded_cart = self.repo.get_cart_with_items(cart.id)
        return self._build_cart_response(loaded_cart)

    def remove_item(
        self,
        raw_cart_id: Optional[str],
        variant_id: int,
    ) -> CartResponse:
        cart_uuid = parse_cart_id(raw_cart_id)
        if cart_uuid is None:
            raise AppException(status_code=404, field="cart", code="CART_NOT_FOUND")

        # Keep consistent lock order: ProductVariant -> Cart -> CartItem
        self.repo.get_variant_for_update(variant_id)

        cart = self.repo.get_cart_for_update(cart_uuid)
        if cart is None:
            raise AppException(status_code=404, field="cart", code="CART_NOT_FOUND")

        item = self.repo.get_cart_item_for_update(cart.id, variant_id)
        if item is None:
            raise AppException(status_code=404, field="variant_id", code="CART_ITEM_NOT_FOUND")

        self.db.delete(item)
        cart.updated_at = datetime.now(timezone.utc)
        self.db.commit()

        loaded_cart = self.repo.get_cart_with_items(cart.id)
        return self._build_cart_response(loaded_cart)
