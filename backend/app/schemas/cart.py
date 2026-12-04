from typing import List, Optional
from pydantic import BaseModel, Field


class AddCartItemRequest(BaseModel):
    variant_id: int = Field(..., gt=0)
    quantity: int = Field(1, ge=1)


class UpdateCartItemRequest(BaseModel):
    quantity: int = Field(..., ge=1)


class CartItemResponse(BaseModel):
    id: int
    variant_id: int
    product_id: int
    product_slug: str
    product_name: str
    sku: str
    color_name: str
    color_hex: Optional[str] = None
    size: str
    image: Optional[str] = None
    unit_price: float
    original_price: Optional[float] = None
    quantity: int
    stock: int
    line_total: float
    is_available: bool = True
    warning: Optional[str] = None


class CartResponse(BaseModel):
    id: Optional[str] = None
    items: List[CartItemResponse] = []
    total_quantity: int = 0
    subtotal: float = 0.0
    has_warnings: bool = False
