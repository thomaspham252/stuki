import json
import logging
from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict, Optional
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload
from app.core.config import settings
from app.models.order import Order, OrderItem, Payment, OrderStatusLog
from app.models.product import ProductVariant
from app.services.payments.sepay_gateway import extract_order_code_from_sepay

logger = logging.getLogger(__name__)


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def record_order_status_log(
    db: Session,
    *,
    order_id: int,
    from_status: Optional[str],
    to_status: str,
    actor_type: str,
    changed_by_user_id: Optional[int] = None,
    actor_name: Optional[str] = None,
    note: Optional[str] = None,
) -> OrderStatusLog:
    log_entry = OrderStatusLog(
        order_id=order_id,
        from_status=from_status,
        to_status=to_status,
        actor_type=actor_type,
        changed_by_user_id=changed_by_user_id,
        actor_name=actor_name,
        note=note,
    )
    db.add(log_entry)
    return log_entry


def restock_locked_order_items(
    db: Session,
    order: Order,
    *,
    now: Optional[datetime] = None,
) -> bool:
    """
    Restock all variant quantities of an already-locked Order exactly once.
    Returns True if restocked, False if already restocked earlier.
    """
    if order.restocked_at is not None:
        return False

    current_time = now or datetime.now(timezone.utc)
    variant_qty_map: Dict[int, int] = {}
    for item in order.items:
        if item.variant_id is not None:
            variant_qty_map[item.variant_id] = (
                variant_qty_map.get(item.variant_id, 0) + int(item.quantity)
            )

    if variant_qty_map:
        variant_ids = sorted(variant_qty_map.keys())
        variants = (
            db.query(ProductVariant)
            .filter(ProductVariant.id.in_(variant_ids))
            .order_by(ProductVariant.id.asc())
            .with_for_update()
            .all()
        )
        for v in variants:
            v.stock += variant_qty_map[v.id]

    order.restocked_at = current_time
    return True


def cancel_locked_order_and_restock(
    db: Session,
    order: Order,
    *,
    payment_status: Optional[str] = None,
    pending_payment_status: str = "cancelled",
    now: Optional[datetime] = None,
) -> None:
    """
    Shared helper to cancel an already-locked Order, update its pending Payment rows,
    and restock all variant quantities in ascending variant_id order.
    Caller MUST hold a FOR UPDATE lock on `order`.
    """
    order.order_status = "cancelled"
    order.shipping_status = "cancelled"
    if payment_status is not None:
        order.payment_status = payment_status

    pending_payments = (
        db.query(Payment)
        .filter(Payment.order_id == order.id, Payment.status == "pending")
        .all()
    )
    for p in pending_payments:
        p.status = pending_payment_status

    restock_locked_order_items(db, order, now=now)


def cancel_expired_order_and_restock(
    db: Session,
    order_id: int,
    now: Optional[datetime] = None,
) -> bool:
    """
    Lazily or proactively cancel an expired unpaid SePay order and restock its variants.
    Acquires row locks so concurrent callers never restock twice.
    Returns True if the order was cancelled & restocked, False otherwise.
    """
    current_time = now or datetime.now(timezone.utc)

    order = (
        db.query(Order)
        .options(selectinload(Order.items))
        .filter(Order.id == order_id)
        .with_for_update()
        .first()
    )
    if not order:
        return False

    if (
        order.payment_method != "sepay"
        or order.payment_status != "unpaid"
        or order.order_status != "pending"
        or order.payment_expires_at is None
    ):
        return False

    if _ensure_utc(current_time) < _ensure_utc(order.payment_expires_at):
        return False

    cancel_locked_order_and_restock(
        db,
        order,
        payment_status="expired",
        pending_payment_status="expired",
        now=current_time,
    )
    record_order_status_log(
        db,
        order_id=order.id,
        from_status="pending",
        to_status="cancelled",
        actor_type="system",
        actor_name="Hệ thống",
        note="Tự động hủy do quá hạn thanh toán 15 phút",
    )
    return True


def expire_overdue_sepay_orders(
    db: Session,
    now: Optional[datetime] = None,
) -> int:
    """
    Find all overdue unpaid SePay orders and cancel + restock each one safely.
    Returns the number of orders cancelled.
    """
    current_time = now or datetime.now(timezone.utc)
    overdue_ids = [
        row[0]
        for row in db.query(Order.id)
        .filter(
            Order.payment_method == "sepay",
            Order.payment_status == "unpaid",
            Order.order_status == "pending",
            Order.payment_expires_at.isnot(None),
            Order.payment_expires_at <= current_time,
        )
        .all()
    ]

    cancelled_count = 0
    for oid in overdue_ids:
        try:
            if cancel_expired_order_and_restock(db, oid, now=current_time):
                db.commit()
                cancelled_count += 1
            else:
                db.rollback()
        except Exception:
            db.rollback()
            logger.exception("Failed to expire overdue SePay order id=%s", oid)

    return cancelled_count


def _record_payment_safe(db: Session, payment: Payment) -> bool:
    """
    Insert a Payment row inside a savepoint so a concurrent duplicate
    (provider, provider_tx_id) IntegrityError is handled cleanly without
    rolling back the outer transaction.
    Returns True if inserted, False if duplicate.
    """
    try:
        with db.begin_nested():
            db.add(payment)
            db.flush()
        return True
    except IntegrityError:
        return False


def process_sepay_webhook(
    db: Session,
    payload: Dict[str, Any],
    now: Optional[datetime] = None,
) -> Dict[str, Any]:
    """
    Process a verified SePay webhook notification.
    Handles deduplication, account verification, amount checks, and late transfers.
    """
    current_time = now or datetime.now(timezone.utc)
    tx_id_raw = payload.get("id")
    if tx_id_raw is None:
        return {"success": False, "status": "missing_tx_id"}

    provider_tx_id = str(tx_id_raw).strip()
    if not provider_tx_id:
        return {"success": False, "status": "missing_tx_id"}

    existing_tx = (
        db.query(Payment)
        .filter(
            Payment.provider == "sepay",
            Payment.provider_tx_id == provider_tx_id,
        )
        .first()
    )
    if existing_tx:
        return {"success": True, "status": "duplicate"}

    raw_json = json.dumps(payload, ensure_ascii=False)
    transfer_amount = Decimal(str(payload.get("transferAmount") or 0))
    transfer_type = str(payload.get("transferType") or "").lower()

    if transfer_type != "in":
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=None,
                provider="sepay",
                amount=transfer_amount,
                status="ignored_outbound",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "ignored_outbound" if inserted else "duplicate"}

    expected_account = (settings.SEPAY_ACCOUNT_NUMBER or "").strip()
    incoming_account = str(payload.get("accountNumber") or "").strip()
    if expected_account and incoming_account != expected_account:
        logger.warning(
            "SePay webhook account mismatch: expected=%s got=%s tx=%s",
            expected_account,
            incoming_account,
            provider_tx_id,
        )
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=None,
                provider="sepay",
                amount=transfer_amount,
                status="unmatched",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "wrong_account" if inserted else "duplicate"}

    order_code = extract_order_code_from_sepay(
        payload.get("code"),
        payload.get("content"),
        payload.get("description"),
    )
    if not order_code:
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=None,
                provider="sepay",
                amount=transfer_amount,
                status="unmatched",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "unmatched" if inserted else "duplicate"}

    order = (
        db.query(Order)
        .filter(Order.order_code == order_code)
        .with_for_update()
        .first()
    )
    if not order:
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=None,
                provider="sepay",
                amount=transfer_amount,
                status="unmatched",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "order_not_found" if inserted else "duplicate"}

    # Check if order is already cancelled/expired/refunded or past payment_expires_at FIRST
    # so we NEVER overwrite refund_pending / refunded / cancelled states.
    is_expired_or_cancelled = (
        order.order_status == "cancelled"
        or order.payment_status in ("expired", "refund_pending", "refunded")
        or (
            order.payment_status == "unpaid"
            and order.payment_expires_at is not None
            and _ensure_utc(current_time) >= _ensure_utc(order.payment_expires_at)
        )
    )
    if is_expired_or_cancelled:
        # Cancel & restock only if it is still pending+unpaid, never auto-restore or overwrite refund states.
        if order.order_status == "pending" and order.payment_status == "unpaid":
            cancel_expired_order_and_restock(db, order.id, now=current_time)

        logger.warning(
            "Late SePay transfer after cancel/expiry for order=%s tx=%s amount=%s",
            order.order_code,
            provider_tx_id,
            transfer_amount,
        )
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=order.id,
                provider="sepay",
                amount=transfer_amount,
                status="expired_late",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "expired_late" if inserted else "duplicate"}

    # Check if order already paid (and not cancelled)
    if order.payment_status == "paid":
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=order.id,
                provider="sepay",
                amount=transfer_amount,
                status="overpaid",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "already_paid" if inserted else "duplicate"}

    expected_amount = Decimal(str(order.total_amount))
    if transfer_amount < expected_amount:
        logger.warning(
            "Underpaid SePay transfer for order=%s expected=%s got=%s tx=%s",
            order.order_code,
            expected_amount,
            transfer_amount,
            provider_tx_id,
        )
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=order.id,
                provider="sepay",
                amount=transfer_amount,
                status="underpaid",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "underpaid" if inserted else "duplicate"}

    if transfer_amount > expected_amount:
        logger.warning(
            "Overpaid SePay transfer for order=%s expected=%s got=%s tx=%s",
            order.order_code,
            expected_amount,
            transfer_amount,
            provider_tx_id,
        )
        inserted = _record_payment_safe(
            db,
            Payment(
                order_id=order.id,
                provider="sepay",
                amount=transfer_amount,
                status="overpaid",
                provider_tx_id=provider_tx_id,
                raw_payload=raw_json,
            ),
        )
        db.commit()
        return {"success": True, "status": "overpaid" if inserted else "duplicate"}

    # Exact amount match on valid pending SePay order!
    inserted = _record_payment_safe(
        db,
        Payment(
            order_id=order.id,
            provider="sepay",
            amount=transfer_amount,
            status="paid",
            provider_tx_id=provider_tx_id,
            raw_payload=raw_json,
            paid_at=current_time,
        ),
    )
    if not inserted:
        db.commit()
        return {"success": True, "status": "duplicate"}

    # Mark any initial pending payment row as superseded/paid or clean up pending status
    pending_payments = (
        db.query(Payment)
        .filter(
            Payment.order_id == order.id,
            Payment.provider == "sepay",
            Payment.status == "pending",
        )
        .all()
    )
    for p in pending_payments:
        p.status = "superseded"

    prev_status = order.order_status
    order.payment_status = "paid"
    order.order_status = "confirmed"
    order.shipping_status = "confirmed"
    order.paid_at = current_time

    record_order_status_log(
        db,
        order_id=order.id,
        from_status=prev_status,
        to_status="confirmed",
        actor_type="webhook",
        actor_name="SePay Webhook",
        note=f"Thanh toán SePay thành công (TX: {provider_tx_id})",
    )

    db.commit()
    return {"success": True, "status": "paid", "order_code": order.order_code}
