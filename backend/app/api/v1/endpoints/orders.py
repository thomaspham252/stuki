from typing import List, Optional
from fastapi import APIRouter, Cookie, Depends, Header, Request, Response, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_user_optional
from app.core.config import settings
from app.core.rate_limit import (
    extract_client_ip,
    lookup_ip_limiter,
    lookup_order_fail_limiter,
)
from app.database.session import get_db
from app.models.user import User
from app.schemas.error import AppException
from app.schemas.order import (
    CreateOrderRequest,
    GuestOrderLookupRequest,
    GuestOrderLookupResponse,
    OrderResponse,
    ShippingConfigResponse,
)
from app.services.order_service import OrderService, append_guest_token_cookie
from app.services.shipping_service import ShippingService

router = APIRouter()


@router.get("/shipping-config", response_model=ShippingConfigResponse)
def get_shipping_config():
    """
    Public endpoint returning shipping fee threshold and default flat fee.
    """
    return ShippingService.get_config()


# Declared BEFORE /{order_code} so "lookup" is never matched as order_code
@router.post("/lookup", response_model=GuestOrderLookupResponse)
def lookup_guest_order(
    payload: GuestOrderLookupRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Public guest order lookup by order_code + phone.
    Protected by Origin middleware + per-IP and per-order_code rate limiters.
    Returns masked phone/address and identical error message for wrong code or phone.
    """
    client_ip = extract_client_ip(request)
    if not lookup_ip_limiter.hit(client_ip):
        raise AppException(
            status_code=429,
            field="general",
            code="RATE_LIMITED",
        )

    if lookup_order_fail_limiter.is_limited(payload.order_code):
        raise AppException(
            status_code=429,
            field="general",
            code="RATE_LIMITED",
        )

    result = OrderService(db).lookup_guest_order(
        order_code=payload.order_code,
        phone=payload.phone,
    )
    if result is None:
        lookup_order_fail_limiter.hit(payload.order_code)
        raise AppException(
            status_code=404,
            field="order",
            code="ORDER_LOOKUP_NOT_FOUND",
        )

    return result


@router.get("", response_model=List[OrderResponse])
def list_my_orders(
    current_user: Optional[User] = Depends(get_current_user_optional),
    guest_order_token: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """
    List orders belonging to the authenticated user or guest_order_token cookie.
    """
    service = OrderService(db)
    return service.list_orders(
        user_id=current_user.id if current_user else None,
        raw_guest_cookie=guest_order_token,
    )


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: CreateOrderRequest,
    response: Response,
    current_user: Optional[User] = Depends(get_current_user_optional),
    cart_id: Optional[str] = Cookie(default=None),
    guest_order_token: Optional[str] = Cookie(default=None),
    idempotency_key: Optional[str] = Header(default=None, alias="Idempotency-Key"),
    db: Session = Depends(get_db),
):
    """
    Create an order from the current cart in a single atomic transaction.
    """
    service = OrderService(db)
    order_res, new_guest_token = service.create_order(
        payload=payload,
        raw_cart_id=cart_id,
        user_id=current_user.id if current_user else None,
        raw_guest_cookie=guest_order_token,
        idempotency_key=idempotency_key,
    )

    if new_guest_token is not None:
        updated_cookie_val = append_guest_token_cookie(
            guest_order_token, new_guest_token
        )
        response.set_cookie(
            key=settings.GUEST_ORDER_COOKIE_NAME,
            value=updated_cookie_val,
            httponly=True,
            samesite="lax",
            max_age=settings.GUEST_ORDER_COOKIE_MAX_AGE,
            path="/",
            secure=settings.COOKIE_SECURE,
        )

    return order_res


@router.get("/{order_code}", response_model=OrderResponse)
def get_order_detail(
    order_code: str,
    current_user: Optional[User] = Depends(get_current_user_optional),
    guest_order_token: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """
    Get order detail. Only the owning user or matching guest_order_token can view;
    returns 404 otherwise.
    """
    service = OrderService(db)
    return service.get_order_by_code(
        order_code=order_code,
        user_id=current_user.id if current_user else None,
        raw_guest_cookie=guest_order_token,
    )


@router.post("/{order_code}/cancel", response_model=OrderResponse)
def cancel_order(
    order_code: str,
    current_user: Optional[User] = Depends(get_current_user_optional),
    guest_order_token: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """
    Cancel an unpaid, unshipped order and restock variants atomically.
    """
    service = OrderService(db)
    return service.cancel_order(
        order_code=order_code,
        user_id=current_user.id if current_user else None,
        raw_guest_cookie=guest_order_token,
    )
