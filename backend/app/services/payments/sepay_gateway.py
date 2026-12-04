import hmac
import re
from typing import Optional
from urllib.parse import urlencode
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.order import Order, Payment
from app.schemas.order import SepayQrInfo

ORDER_CODE_PATTERN = re.compile(r"\b(STK[A-Z0-9]{8,20})\b", re.IGNORECASE)


def build_sepay_qr_info(order: Order) -> SepayQrInfo:
    amount_int = int(round(float(order.total_amount)))
    query = urlencode(
        {
            "acc": settings.SEPAY_ACCOUNT_NUMBER,
            "bank": settings.SEPAY_BANK_CODE,
            "amount": amount_int,
            "des": order.order_code,
        }
    )
    qr_url = f"https://qr.sepay.vn/img?{query}"
    return SepayQrInfo(
        bank_code=settings.SEPAY_BANK_CODE,
        account_number=settings.SEPAY_ACCOUNT_NUMBER,
        account_name=settings.SEPAY_ACCOUNT_NAME,
        amount=float(amount_int),
        transfer_content=order.order_code,
        qr_url=qr_url,
    )


def create_sepay_pending_payment(db: Session, order: Order) -> Payment:
    payment = Payment(
        order_id=order.id,
        provider="sepay",
        amount=order.total_amount,
        status="pending",
    )
    db.add(payment)
    return payment


def verify_sepay_webhook_auth(authorization_header: Optional[str]) -> bool:
    expected_key = (settings.SEPAY_API_KEY or "").strip()
    if not expected_key or not authorization_header:
        return False

    parts = authorization_header.strip().split(None, 1)
    if len(parts) != 2 or parts[0].lower() != "apikey":
        return False

    provided_key = parts[1].strip()
    if not provided_key:
        return False

    return hmac.compare_digest(provided_key, expected_key)


def extract_order_code_from_sepay(
    code: Optional[str],
    content: Optional[str],
    description: Optional[str],
) -> Optional[str]:
    for candidate in (code, content, description):
        if not candidate:
            continue
        match = ORDER_CODE_PATTERN.search(candidate)
        if match:
            return match.group(1).upper()
    return None
