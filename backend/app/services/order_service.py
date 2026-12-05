import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload, selectinload
from app.core.config import settings
from app.models.address import Province, Ward
from app.models.cart import Cart, CartItem
from app.models.order import Order, OrderItem
from app.models.product import Product, ProductVariant
from app.schemas.error import AppException
from app.schemas.order import (
    CreateOrderRequest,
    GuestOrderLookupResponse,
    OrderItemResponse,
    OrderResponse,
)
from app.services.cart_service import (
    parse_cart_id,
    resolve_variant_image,
    resolve_variant_price,
)
from app.services.payments.cod_gateway import create_cod_payment
from app.services.payments.sepay_gateway import (
    build_sepay_qr_info,
    create_sepay_pending_payment,
)
from app.services.payment_service import (
    cancel_expired_order_and_restock,
    cancel_locked_order_and_restock,
    record_order_status_log,
)
from app.services.shipping_service import ShippingService

MAX_GUEST_TOKENS_IN_COOKIE = 20


def hash_guest_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def parse_guest_tokens(raw_cookie: Optional[str]) -> List[str]:
    if not raw_cookie:
        return []
    return [t.strip() for t in raw_cookie.split(",") if t.strip()]


def append_guest_token_cookie(raw_cookie: Optional[str], new_token: str) -> str:
    tokens = [t for t in parse_guest_tokens(raw_cookie) if t != new_token]
    tokens.append(new_token)
    return ",".join(tokens[-MAX_GUEST_TOKENS_IN_COOKIE:])


def generate_order_code() -> str:
    date_part = datetime.now(timezone.utc).strftime("%y%m%d")
    rand_part = secrets.token_hex(3).upper()
    return f"STK{date_part}{rand_part}"


class OrderService:
    def __init__(self, db: Session):
        self.db = db

    def _to_response(self, order: Order) -> OrderResponse:
        sepay_qr = None
        if (
            order.payment_method == "sepay"
            and order.payment_status == "unpaid"
            and order.order_status == "pending"
        ):
            sepay_qr = build_sepay_qr_info(order)

        product_ids = list(
            {i.product_id for i in (order.items or []) if i.product_id is not None}
        )
        slug_map = {}
        if product_ids:
            rows = (
                self.db.query(Product.id, Product.slug)
                .filter(Product.id.in_(product_ids), Product.status == "active")
                .all()
            )
            slug_map = {pid: slug for pid, slug in rows}

        item_responses = []
        for i in order.items or []:
            item_res = OrderItemResponse.model_validate(i)
            if i.product_id is not None:
                item_res.product_slug = slug_map.get(i.product_id)
            item_responses.append(item_res)

        return OrderResponse(
            id=order.id,
            order_code=order.order_code,
            payment_method=order.payment_method,
            order_status=order.order_status,
            payment_status=order.payment_status,
            shipping_status=order.shipping_status,
            shipping_provider=order.shipping_provider,
            tracking_code=order.tracking_code,
            recipient_name=order.recipient_name,
            phone=order.phone,
            address_line=order.address_line,
            province_code=order.province_code,
            province_name=order.province_name,
            ward_code=order.ward_code,
            ward_name=order.ward_name,
            note=order.note,
            subtotal=float(order.subtotal),
            shipping_fee=float(order.shipping_fee),
            discount_amount=float(order.discount_amount),
            total_amount=float(order.total_amount),
            payment_expires_at=order.payment_expires_at,
            paid_at=order.paid_at,
            created_at=order.created_at,
            updated_at=order.updated_at,
            server_time=datetime.now(timezone.utc),
            items=item_responses,
            sepay_qr=sepay_qr,
        )

    def _expire_if_needed(self, orders: List[Order]) -> None:
        now = datetime.now(timezone.utc)
        changed = False
        for order in orders:
            if (
                order.payment_method == "sepay"
                and order.payment_status == "unpaid"
                and order.order_status == "pending"
                and order.payment_expires_at is not None
            ):
                exp = order.payment_expires_at
                if exp.tzinfo is None:
                    exp = exp.replace(tzinfo=timezone.utc)
                if now >= exp:
                    if cancel_expired_order_and_restock(self.db, order.id, now=now):
                        changed = True
        if changed:
            self.db.commit()
            for order in orders:
                self.db.refresh(order)

    def _find_existing_by_idempotency(
        self,
        idempotency_key: str,
        user_id: Optional[int],
        guest_token_hashes: List[str],
    ) -> Optional[Order]:
        query = self.db.query(Order).options(selectinload(Order.items)).filter(
            Order.idempotency_key == idempotency_key
        )
        if user_id is not None:
            return query.filter(Order.user_id == user_id).first()
        if guest_token_hashes:
            return query.filter(
                Order.user_id.is_(None),
                Order.guest_token_hash.in_(guest_token_hashes),
            ).first()
        return None

    def create_order(
        self,
        payload: CreateOrderRequest,
        raw_cart_id: Optional[str],
        user_id: Optional[int],
        raw_guest_cookie: Optional[str],
        idempotency_key: Optional[str],
    ) -> Tuple[OrderResponse, Optional[str]]:
        if payload.payment_method not in ("cod", "sepay"):
            raise AppException(
                status_code=400,
                field="payment_method",
                code="PAYMENT_METHOD_UNAVAILABLE",
            )
        if payload.payment_method == "sepay" and not settings.is_sepay_enabled:
            raise AppException(
                status_code=400,
                field="payment_method",
                code="PAYMENT_METHOD_UNAVAILABLE",
            )

        effective_idem_key = (
            idempotency_key.strip()
            if idempotency_key and idempotency_key.strip()
            else payload.idempotency_key
        )
        guest_tokens = parse_guest_tokens(raw_guest_cookie)
        guest_hashes = [hash_guest_token(t) for t in guest_tokens]

        if effective_idem_key:
            existing = self._find_existing_by_idempotency(
                effective_idem_key, user_id, guest_hashes
            )
            if existing is not None:
                return self._to_response(existing), None

        # Validate province and ward
        province = (
            self.db.query(Province)
            .filter(Province.code == payload.province_code)
            .first()
        )
        if province is None:
            raise AppException(
                status_code=400, field="province_code", code="PROVINCE_NOT_FOUND"
            )

        ward = self.db.query(Ward).filter(Ward.code == payload.ward_code).first()
        if ward is None:
            raise AppException(
                status_code=400, field="ward_code", code="WARD_NOT_FOUND"
            )
        if ward.province_code != province.code:
            raise AppException(
                status_code=400, field="ward_code", code="WARD_NOT_IN_PROVINCE"
            )

        # Lock cart and load items
        cart_uuid = parse_cart_id(raw_cart_id)
        if cart_uuid is None:
            raise AppException(status_code=400, field="cart", code="CART_EMPTY")

        cart = (
            self.db.query(Cart)
            .filter(Cart.id == cart_uuid)
            .populate_existing()
            .with_for_update()
            .first()
        )
        if cart is None:
            raise AppException(status_code=400, field="cart", code="CART_EMPTY")

        cart_items = (
            self.db.query(CartItem)
            .filter(CartItem.cart_id == cart.id)
            .order_by(CartItem.variant_id.asc())
            .populate_existing()
            .with_for_update()
            .all()
        )
        if not cart_items:
            raise AppException(status_code=400, field="cart", code="CART_EMPTY")

        # Lock variants in ascending variant_id order to prevent deadlocks
        variant_ids = [ci.variant_id for ci in cart_items]
        variants = (
            self.db.query(ProductVariant)
            .options(
                joinedload(ProductVariant.product, innerjoin=True),
                joinedload(ProductVariant.color),
            )
            .filter(ProductVariant.id.in_(variant_ids))
            .order_by(ProductVariant.id.asc())
            .populate_existing()
            .with_for_update(of=ProductVariant)
            .all()
        )
        variant_map = {v.id: v for v in variants}

        subtotal = 0.0
        order_items_to_create: list[OrderItem] = []

        for ci in cart_items:
            variant = variant_map.get(ci.variant_id)
            if variant is None or variant.product.status != "active":
                raise AppException(
                    status_code=400, field="cart", code="PRODUCT_UNAVAILABLE"
                )
            if variant.stock <= 0 or ci.quantity > variant.stock:
                raise AppException(
                    status_code=400, field="cart", code="INSUFFICIENT_STOCK"
                )

            # Deduct stock inside the same transaction
            variant.stock -= ci.quantity

            unit_price, _ = resolve_variant_price(variant.product, variant)
            line_total = unit_price * ci.quantity
            subtotal += line_total

            image = resolve_variant_image(variant.product, variant)
            order_items_to_create.append(
                OrderItem(
                    product_id=variant.product_id,
                    variant_id=variant.id,
                    product_name=variant.product.name,
                    sku=variant.sku,
                    color_name=variant.color.name if variant.color is not None else "",
                    size=variant.size,
                    image=image,
                    unit_price=unit_price,
                    quantity=ci.quantity,
                    line_total=line_total,
                )
            )

        shipping_fee = ShippingService.calculate_shipping_fee(subtotal)
        discount_amount = 0.0
        total_amount = subtotal + shipping_fee - discount_amount

        raw_guest_token: Optional[str] = None
        guest_token_hash: Optional[str] = None
        if user_id is None:
            raw_guest_token = secrets.token_urlsafe(32)
            guest_token_hash = hash_guest_token(raw_guest_token)

        payment_expires_at = None
        if payload.payment_method == "sepay":
            payment_expires_at = datetime.now(timezone.utc) + timedelta(
                minutes=settings.SEPAY_ORDER_EXPIRE_MINUTES
            )

        order = Order(
            order_code=generate_order_code(),
            user_id=user_id,
            guest_token_hash=guest_token_hash,
            idempotency_key=effective_idem_key,
            payment_method=payload.payment_method,
            order_status="pending",
            payment_status="unpaid",
            shipping_status="pending",
            payment_expires_at=payment_expires_at,
            recipient_name=payload.recipient_name,
            phone=payload.phone,
            address_line=payload.address_line,
            province_code=province.code,
            province_name=province.full_name,
            ward_code=ward.code,
            ward_name=ward.full_name,
            note=payload.note.strip() if payload.note else None,
            subtotal=subtotal,
            shipping_fee=shipping_fee,
            discount_amount=discount_amount,
            total_amount=total_amount,
        )
        self.db.add(order)
        self.db.flush()

        for oi in order_items_to_create:
            oi.order_id = order.id
            self.db.add(oi)

        if payload.payment_method == "sepay":
            create_sepay_pending_payment(self.db, order)
        else:
            create_cod_payment(self.db, order)

        record_order_status_log(
            self.db,
            order_id=order.id,
            from_status=None,
            to_status="pending",
            actor_type="customer" if user_id is not None else "guest",
            changed_by_user_id=user_id,
            actor_name="Khách hàng" if user_id is not None else "Khách vãng lai",
            note="Tạo đơn hàng",
        )

        # Clear cart items and update cart timestamp explicitly
        self.db.query(CartItem).filter(CartItem.cart_id == cart.id).delete(
            synchronize_session=False
        )
        cart.updated_at = datetime.now(timezone.utc)

        self.db.commit()

        loaded = (
            self.db.query(Order)
            .options(selectinload(Order.items))
            .filter(Order.id == order.id)
            .first()
        )
        return self._to_response(loaded), raw_guest_token

    def list_orders(
        self,
        user_id: Optional[int],
        raw_guest_cookie: Optional[str],
    ) -> List[OrderResponse]:
        query = self.db.query(Order).options(selectinload(Order.items))
        if user_id is not None:
            rows = (
                query.filter(Order.user_id == user_id)
                .order_by(desc(Order.created_at), desc(Order.id))
                .all()
            )
            self._expire_if_needed(rows)
            return [self._to_response(r) for r in rows]

        guest_hashes = [hash_guest_token(t) for t in parse_guest_tokens(raw_guest_cookie)]
        if not guest_hashes:
            return []

        rows = (
            query.filter(
                Order.user_id.is_(None),
                Order.guest_token_hash.in_(guest_hashes),
            )
            .order_by(desc(Order.created_at), desc(Order.id))
            .all()
        )
        self._expire_if_needed(rows)
        return [self._to_response(r) for r in rows]

    def _is_owner(
        self,
        order: Order,
        user_id: Optional[int],
        raw_guest_cookie: Optional[str],
    ) -> bool:
        guest_hashes = [hash_guest_token(t) for t in parse_guest_tokens(raw_guest_cookie)]
        if user_id is not None:
            return order.user_id == user_id or (
                order.user_id is None
                and order.guest_token_hash is not None
                and order.guest_token_hash in guest_hashes
            )
        return (
            order.user_id is None
            and order.guest_token_hash is not None
            and order.guest_token_hash in guest_hashes
        )

    def get_order_by_code(
        self,
        order_code: str,
        user_id: Optional[int],
        raw_guest_cookie: Optional[str],
    ) -> OrderResponse:
        order = (
            self.db.query(Order)
            .options(selectinload(Order.items))
            .filter(Order.order_code == order_code)
            .first()
        )
        if order is None or not self._is_owner(order, user_id, raw_guest_cookie):
            # Always return 404 (not 403) so unauthorized users cannot probe order existence
            raise AppException(status_code=404, field="order", code="ORDER_NOT_FOUND")

        self._expire_if_needed([order])
        return self._to_response(order)

    def cancel_order(
        self,
        order_code: str,
        user_id: Optional[int],
        raw_guest_cookie: Optional[str],
    ) -> OrderResponse:
        order = (
            self.db.query(Order)
            .options(selectinload(Order.items))
            .filter(Order.order_code == order_code)
            .with_for_update()
            .first()
        )
        if order is None or not self._is_owner(order, user_id, raw_guest_cookie):
            raise AppException(status_code=404, field="order", code="ORDER_NOT_FOUND")

        if (
            order.payment_status != "unpaid"
            or order.order_status != "pending"
            or (order.shipping_status is not None and order.shipping_status != "pending")
        ):
            raise AppException(
                status_code=400,
                field="order",
                code="ORDER_CANNOT_BE_CANCELLED",
            )

        prev_status = order.order_status
        cancel_locked_order_and_restock(
            self.db,
            order,
            pending_payment_status="cancelled",
        )
        record_order_status_log(
            self.db,
            order_id=order.id,
            from_status=prev_status,
            to_status="cancelled",
            actor_type="customer" if user_id is not None else "guest",
            changed_by_user_id=user_id,
            actor_name="Khách hàng" if user_id is not None else "Khách vãng lai",
            note="Khách hàng tự hủy đơn",
        )
        self.db.commit()
        self.db.refresh(order)
        return self._to_response(order)

    @staticmethod
    def mask_phone(phone: str) -> str:
        cleaned = (phone or "").strip()
        if len(cleaned) <= 6:
            return "*" * len(cleaned)
        return f"{cleaned[:3]}{'*' * (len(cleaned) - 6)}{cleaned[-3:]}"

    def lookup_guest_order(
        self, order_code: str, phone: str
    ) -> Optional[GuestOrderLookupResponse]:
        """
        Look up an order by order_code + phone for guest tracking.
        Returns None if not found or phone does not match (caller handles unified error).
        """
        normalized_code = (order_code or "").strip().lstrip("#").upper()
        order = (
            self.db.query(Order)
            .options(selectinload(Order.items))
            .filter(Order.order_code == normalized_code)
            .first()
        )
        if order is None or order.phone != phone:
            return None

        self._expire_if_needed([order])

        item_responses = []
        product_ids = list(
            {i.product_id for i in (order.items or []) if i.product_id is not None}
        )
        slug_map = {}
        if product_ids:
            rows = (
                self.db.query(Product.id, Product.slug)
                .filter(Product.id.in_(product_ids), Product.status == "active")
                .all()
            )
            slug_map = {pid: slug for pid, slug in rows}

        for i in order.items or []:
            item_res = OrderItemResponse.model_validate(i)
            if i.product_id is not None:
                item_res.product_slug = slug_map.get(i.product_id)
            item_responses.append(item_res)

        masked_addr = f"***, {order.ward_name}, {order.province_name}"
        return GuestOrderLookupResponse(
            order_code=order.order_code,
            payment_method=order.payment_method,
            order_status=order.order_status,
            payment_status=order.payment_status,
            shipping_status=order.shipping_status,
            tracking_code=order.tracking_code,
            masked_phone=self.mask_phone(order.phone),
            masked_address=masked_addr,
            subtotal=float(order.subtotal),
            shipping_fee=float(order.shipping_fee),
            discount_amount=float(order.discount_amount),
            total_amount=float(order.total_amount),
            paid_at=order.paid_at,
            created_at=order.created_at,
            updated_at=order.updated_at,
            items=item_responses,
        )
