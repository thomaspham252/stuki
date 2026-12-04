from typing import Any, Dict, Optional
from fastapi import APIRouter, Body, Depends, Header
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.schemas.error import AppException
from app.services.payment_service import process_sepay_webhook
from app.services.payments.sepay_gateway import verify_sepay_webhook_auth

router = APIRouter()


@router.post("/sepay/webhook")
def sepay_webhook(
    payload: Dict[str, Any] = Body(...),
    authorization: Optional[str] = Header(default=None, alias="Authorization"),
    db: Session = Depends(get_db),
):
    if not verify_sepay_webhook_auth(authorization):
        raise AppException(
            status_code=401,
            field="authorization",
            code="INVALID_SEPAY_API_KEY",
        )

    return process_sepay_webhook(db, payload)
