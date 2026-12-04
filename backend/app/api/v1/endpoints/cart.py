from typing import Optional
from fastapi import APIRouter, Cookie, Depends, Response, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.session import get_db
from app.schemas.cart import AddCartItemRequest, CartResponse, UpdateCartItemRequest
from app.services.cart_service import CartService

router = APIRouter()

CART_COOKIE_NAME = "cart_id"
CART_COOKIE_MAX_AGE = 30 * 24 * 60 * 60  # 30 days


def _set_cart_cookie(response: Response, cart_id: str) -> None:
    response.set_cookie(
        key=CART_COOKIE_NAME,
        value=cart_id,
        httponly=True,
        samesite="lax",
        max_age=CART_COOKIE_MAX_AGE,
        path="/",
        secure=settings.COOKIE_SECURE,
    )


@router.get("", response_model=CartResponse, status_code=status.HTTP_200_OK)
def get_cart(
    cart_id: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """
    Get current cart by cart_id cookie.
    Returns empty cart if cookie is missing, invalid UUID, or cart does not exist.
    """
    service = CartService(db)
    return service.get_cart(cart_id)


@router.post("/items", response_model=CartResponse, status_code=status.HTTP_200_OK)
def add_cart_item(
    payload: AddCartItemRequest,
    response: Response,
    cart_id: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """
    Add a product variant to cart. Creates cart on first item and sets HttpOnly cart_id cookie.
    """
    service = CartService(db)
    cart_response, resolved_cart_id = service.add_item(
        raw_cart_id=cart_id,
        variant_id=payload.variant_id,
        quantity=payload.quantity,
    )
    _set_cart_cookie(response, str(resolved_cart_id))
    return cart_response


@router.patch("/items/{variant_id}", response_model=CartResponse, status_code=status.HTTP_200_OK)
def update_cart_item(
    variant_id: int,
    payload: UpdateCartItemRequest,
    cart_id: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """
    Update quantity of a variant in the current cart.
    """
    service = CartService(db)
    return service.update_item_quantity(
        raw_cart_id=cart_id,
        variant_id=variant_id,
        quantity=payload.quantity,
    )


@router.delete("/items/{variant_id}", response_model=CartResponse, status_code=status.HTTP_200_OK)
def delete_cart_item(
    variant_id: int,
    cart_id: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """
    Remove a variant from the current cart.
    """
    service = CartService(db)
    return service.remove_item(
        raw_cart_id=cart_id,
        variant_id=variant_id,
    )
