import math
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import and_, desc, exists, or_
from sqlalchemy.orm import Session, selectinload
from app.models.order import Order, OrderStatusLog, Payment
from app.models.product import Product
from app.models.user import User
from app.schemas.admin_order import (
    AdminOrderDetailResponse,
    AdminOrderListResponse,
    AdminOrderSummaryCountsResponse,
    AdminOrderSummaryResponse,
    AdminPaymentIssueListResponse,
    AdminUpdateOrderStatusRequest,
    OrderStatusLogResponse,
    PaymentRecordResponse,
)
from app.schemas.error import AppException
from app.schemas.order import OrderItemResponse
from app.services.payment_service import (
    cancel_locked_order_and_restock,
    record_order_status_log,
    restock_locked_order_items,
)

ALLOWED_STATUS_TRANSITIONS = {
    "pending": "confirmed",
    "confirmed": "shipping",
    "shipping": "delivered",
}

ISSUE_PAYMENT_STATUSES = ("underpaid", "overpaid", "expired_late", "unmatched")


def _get_admin_display_name(admin_user: User) -> str:
    if admin_user.profile and admin_user.profile.full_name:
        return admin_user.profile.full_name
    return f"Admin #{admin_user.id}"


def _is_order_return_pending(order: Order) -> bool:
    if order.order_status != "cancelled" or order.restocked_at is not None:
        return False
    return any(
        log.from_status == "shipping" and log.to_status == "cancelled"
        for log in (order.status_logs or [])
    )


def _status_filter_clause(status_filter: Optional[str]):
    if not status_filter or status_filter == "all":
        return None
    if status_filter == "awaiting_payment":
        return and_(
            Order.order_status == "pending",
            Order.payment_method == "sepay",
            Order.payment_status == "unpaid",
        )
    if status_filter == "processing":
        return and_(
            Order.order_status.in_(["pending", "confirmed"]),
            or_(
                Order.order_status == "confirmed",
                Order.payment_method != "sepay",
                Order.payment_status == "paid",
            ),
        )
    if status_filter == "shipping":
        return and_(
            Order.order_status != "cancelled",
            Order.order_status != "delivered",
            or_(
                Order.order_status == "shipping",
                Order.shipping_status == "shipping",
            ),
        )
    if status_filter == "delivered":
        return or_(
            Order.order_status == "delivered",
            Order.shipping_status == "delivered",
        )
    if status_filter == "cancelled":
        return Order.order_status == "cancelled"
    if status_filter == "refund_pending":
        return and_(
            Order.order_status == "cancelled",
            Order.payment_status == "refund_pending",
        )
    if status_filter == "return_pending":
        return and_(
            Order.order_status == "cancelled",
            Order.restocked_at.is_(None),
            exists().where(
                and_(
                    OrderStatusLog.order_id == Order.id,
                    OrderStatusLog.from_status == "shipping",
                    OrderStatusLog.to_status == "cancelled",
                )
            ),
        )
    return None


class AdminOrderService:
    def __init__(self, db: Session):
        self.db = db

    def _to_detail_response(self, order: Order) -> AdminOrderDetailResponse:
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

        payment_responses = [
            PaymentRecordResponse(
                id=p.id,
                order_id=p.order_id,
                order_code=order.order_code,
                provider=p.provider,
                amount=float(p.amount),
                status=p.status,
                provider_tx_id=p.provider_tx_id,
                raw_payload=p.raw_payload,
                created_at=p.created_at,
                paid_at=p.paid_at,
            )
            for p in sorted(
                order.payments or [],
                key=lambda x: (x.created_at, x.id),
                reverse=True,
            )
        ]

        log_responses = [
            OrderStatusLogResponse.model_validate(l)
            for l in (order.status_logs or [])
        ]

        return AdminOrderDetailResponse(
            id=order.id,
            order_code=order.order_code,
            user_id=order.user_id,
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
            restocked_at=order.restocked_at,
            can_return_stock=_is_order_return_pending(order),
            created_at=order.created_at,
            updated_at=order.updated_at,
            items=item_responses,
            payments=payment_responses,
            status_logs=log_responses,
        )

    def get_summary(self) -> AdminOrderSummaryCountsResponse:
        def _count(status_key: Optional[str]) -> int:
            q = self.db.query(Order)
            clause = _status_filter_clause(status_key)
            if clause is not None:
                q = q.filter(clause)
            return q.count()

        payment_issues_count = (
            self.db.query(Payment)
            .filter(Payment.status.in_(ISSUE_PAYMENT_STATUSES))
            .count()
        )
        return AdminOrderSummaryCountsResponse(
            all=_count("all"),
            awaiting_payment=_count("awaiting_payment"),
            processing=_count("processing"),
            shipping=_count("shipping"),
            delivered=_count("delivered"),
            cancelled=_count("cancelled"),
            refund_pending=_count("refund_pending"),
            return_pending=_count("return_pending"),
            payment_issues=payment_issues_count,
        )

    def list_orders(
        self,
        *,
        q: Optional[str] = None,
        status_filter: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> AdminOrderListResponse:
        query = self.db.query(Order).options(
            selectinload(Order.items),
            selectinload(Order.status_logs),
        )

        if q and q.strip():
            term = q.strip().lstrip("#")
            like_pattern = f"%{term}%"
            query = query.filter(
                or_(
                    Order.order_code.ilike(like_pattern),
                    Order.phone.ilike(like_pattern),
                )
            )

        clause = _status_filter_clause(status_filter)
        if clause is not None:
            query = query.filter(clause)

        total = query.count()
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        rows = (
            query.order_by(desc(Order.created_at), desc(Order.id))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        items = []
        for o in rows:
            first_item = o.items[0] if o.items else None
            total_qty = sum(int(i.quantity) for i in (o.items or []))
            items.append(
                AdminOrderSummaryResponse(
                    id=o.id,
                    order_code=o.order_code,
                    user_id=o.user_id,
                    payment_method=o.payment_method,
                    order_status=o.order_status,
                    payment_status=o.payment_status,
                    shipping_status=o.shipping_status,
                    tracking_code=o.tracking_code,
                    recipient_name=o.recipient_name,
                    phone=o.phone,
                    province_name=o.province_name,
                    ward_name=o.ward_name,
                    subtotal=float(o.subtotal),
                    shipping_fee=float(o.shipping_fee),
                    discount_amount=float(o.discount_amount),
                    total_amount=float(o.total_amount),
                    items_count=total_qty,
                    first_item_name=first_item.product_name if first_item else None,
                    first_item_image=first_item.image if first_item else None,
                    payment_expires_at=o.payment_expires_at,
                    paid_at=o.paid_at,
                    restocked_at=o.restocked_at,
                    can_return_stock=_is_order_return_pending(o),
                    created_at=o.created_at,
                    updated_at=o.updated_at,
                )
            )

        return AdminOrderListResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    def list_payment_issues(
        self,
        *,
        page: int = 1,
        page_size: int = 20,
    ) -> AdminPaymentIssueListResponse:
        base_query = (
            self.db.query(Payment, Order.order_code)
            .outerjoin(Order, Payment.order_id == Order.id)
            .filter(Payment.status.in_(ISSUE_PAYMENT_STATUSES))
        )
        total = base_query.count()
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        rows = (
            base_query.order_by(desc(Payment.created_at), desc(Payment.id))
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        items = [
            PaymentRecordResponse(
                id=p.id,
                order_id=p.order_id,
                order_code=order_code,
                provider=p.provider,
                amount=float(p.amount),
                status=p.status,
                provider_tx_id=p.provider_tx_id,
                raw_payload=p.raw_payload,
                created_at=p.created_at,
                paid_at=p.paid_at,
            )
            for p, order_code in rows
        ]
        return AdminPaymentIssueListResponse(
            items=items,
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    def get_order_detail(self, order_code: str) -> AdminOrderDetailResponse:
        order = (
            self.db.query(Order)
            .options(
                selectinload(Order.items),
                selectinload(Order.payments),
                selectinload(Order.status_logs),
            )
            .filter(Order.order_code == order_code)
            .first()
        )
        if not order:
            raise AppException(status_code=404, field="order", code="ORDER_NOT_FOUND")
        return self._to_detail_response(order)

    def update_order_status(
        self,
        order_code: str,
        payload: AdminUpdateOrderStatusRequest,
        admin_user: User,
    ) -> AdminOrderDetailResponse:
        order = (
            self.db.query(Order)
            .options(
                selectinload(Order.items),
                selectinload(Order.payments),
                selectinload(Order.status_logs),
            )
            .filter(Order.order_code == order_code)
            .with_for_update()
            .first()
        )
        if not order:
            raise AppException(status_code=404, field="order", code="ORDER_NOT_FOUND")

        expected_next = ALLOWED_STATUS_TRANSITIONS.get(order.order_status)
        if expected_next != payload.to_status:
            raise AppException(
                status_code=400,
                field="order_status",
                code="INVALID_STATUS_TRANSITION",
            )

        if (
            order.payment_method == "sepay"
            and order.payment_status != "paid"
            and payload.to_status in ("confirmed", "shipping", "delivered")
        ):
            raise AppException(
                status_code=400,
                field="payment_status",
                code="SEPAY_NOT_PAID",
            )

        prev_status = order.order_status
        order.order_status = payload.to_status
        order.shipping_status = payload.to_status

        if payload.tracking_code is not None and payload.tracking_code.strip():
            order.tracking_code = payload.tracking_code.strip()
        if payload.shipping_provider is not None and payload.shipping_provider.strip():
            order.shipping_provider = payload.shipping_provider.strip()

        now = datetime.now(timezone.utc)
        if (
            payload.to_status == "delivered"
            and order.payment_method == "cod"
            and order.payment_status != "paid"
        ):
            order.payment_status = "paid"
            order.paid_at = now
            cod_payments = (
                self.db.query(Payment)
                .filter(
                    Payment.order_id == order.id,
                    Payment.provider == "cod",
                    Payment.status == "pending",
                )
                .all()
            )
            for p in cod_payments:
                p.status = "paid"
                p.paid_at = now

        record_order_status_log(
            self.db,
            order_id=order.id,
            from_status=prev_status,
            to_status=payload.to_status,
            actor_type="admin",
            changed_by_user_id=admin_user.id,
            actor_name=_get_admin_display_name(admin_user),
            note=payload.note.strip() if payload.note and payload.note.strip() else None,
        )

        self.db.commit()
        return self.get_order_detail(order_code)

    def cancel_order(
        self,
        order_code: str,
        note: Optional[str],
        admin_user: User,
    ) -> AdminOrderDetailResponse:
        order = (
            self.db.query(Order)
            .options(
                selectinload(Order.items),
                selectinload(Order.payments),
                selectinload(Order.status_logs),
            )
            .filter(Order.order_code == order_code)
            .with_for_update()
            .first()
        )
        if not order:
            raise AppException(status_code=404, field="order", code="ORDER_NOT_FOUND")

        if order.order_status in ("cancelled", "delivered"):
            raise AppException(
                status_code=400,
                field="order_status",
                code="ORDER_CANNOT_BE_CANCELLED",
            )

        prev_status = order.order_status
        was_shipped = (
            order.order_status == "shipping" or order.shipping_status == "shipping"
        )
        was_paid = order.payment_status == "paid"
        target_payment_status = "refund_pending" if was_paid else None

        if was_shipped:
            # Shipped out: do NOT auto-restock until goods physically return
            order.order_status = "cancelled"
            order.shipping_status = "cancelled"
            if target_payment_status is not None:
                order.payment_status = target_payment_status
            pending_payments = (
                self.db.query(Payment)
                .filter(Payment.order_id == order.id, Payment.status == "pending")
                .all()
            )
            for p in pending_payments:
                p.status = "cancelled"
            default_note = "Admin hủy đơn đang giao (chờ nhận lại hàng để hoàn kho)"
        else:
            cancel_locked_order_and_restock(
                self.db,
                order,
                payment_status=target_payment_status,
                pending_payment_status="cancelled",
            )
            default_note = "Admin hủy đơn và hoàn kho"

        record_order_status_log(
            self.db,
            order_id=order.id,
            from_status=prev_status,
            to_status="cancelled",
            actor_type="admin",
            changed_by_user_id=admin_user.id,
            actor_name=_get_admin_display_name(admin_user),
            note=note.strip() if note and note.strip() else default_note,
        )

        self.db.commit()
        return self.get_order_detail(order_code)

    def mark_refunded(
        self,
        order_code: str,
        note: Optional[str],
        admin_user: User,
    ) -> AdminOrderDetailResponse:
        order = (
            self.db.query(Order)
            .filter(Order.order_code == order_code)
            .with_for_update()
            .first()
        )
        if not order:
            raise AppException(status_code=404, field="order", code="ORDER_NOT_FOUND")

        if order.order_status != "cancelled" or order.payment_status != "refund_pending":
            raise AppException(
                status_code=400,
                field="payment_status",
                code="ORDER_NOT_REFUND_PENDING",
            )

        order.payment_status = "refunded"
        record_order_status_log(
            self.db,
            order_id=order.id,
            from_status="cancelled",
            to_status="cancelled",
            actor_type="admin",
            changed_by_user_id=admin_user.id,
            actor_name=_get_admin_display_name(admin_user),
            note=note.strip() if note and note.strip() else "Admin xác nhận đã hoàn tiền",
        )

        self.db.commit()
        return self.get_order_detail(order_code)

    def return_stock(
        self,
        order_code: str,
        note: Optional[str],
        admin_user: User,
    ) -> AdminOrderDetailResponse:
        order = (
            self.db.query(Order)
            .options(
                selectinload(Order.items),
                selectinload(Order.status_logs),
            )
            .filter(Order.order_code == order_code)
            .with_for_update()
            .first()
        )
        if not order:
            raise AppException(status_code=404, field="order", code="ORDER_NOT_FOUND")

        if order.order_status != "cancelled":
            raise AppException(
                status_code=400,
                field="order_status",
                code="ORDER_NOT_CANCELLED",
            )

        has_shipping_cancel_log = any(
            log.from_status == "shipping" and log.to_status == "cancelled"
            for log in (order.status_logs or [])
        )
        if not has_shipping_cancel_log:
            raise AppException(
                status_code=400,
                field="order_status",
                code="ORDER_NOT_CANCELLED_WHILE_SHIPPING",
            )

        if not restock_locked_order_items(self.db, order):
            raise AppException(
                status_code=400,
                field="restocked_at",
                code="ALREADY_RESTOCKED",
            )

        record_order_status_log(
            self.db,
            order_id=order.id,
            from_status="cancelled",
            to_status="cancelled",
            actor_type="admin",
            changed_by_user_id=admin_user.id,
            actor_name=_get_admin_display_name(admin_user),
            note=note.strip()
            if note and note.strip()
            else "Admin xác nhận đã nhận lại hàng và hoàn kho",
        )

        self.db.commit()
        return self.get_order_detail(order_code)
