from datetime import datetime
from typing import List, Optional, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.schemas.address import validate_and_format_vn_phone


class ShippingConfigResponse(BaseModel):
    freeship_threshold: int
    default_shipping_fee: int
    sepay_enabled: bool = False


class CreateOrderRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    recipient_name: str = Field(..., min_length=1, max_length=150)
    phone: str = Field(..., min_length=1, max_length=20)
    address_line: str = Field(..., min_length=1, max_length=255)
    province_code: str = Field(..., min_length=1, max_length=10)
    ward_code: str = Field(..., min_length=1, max_length=10)
    note: Optional[str] = Field(None, max_length=500)
    payment_method: Literal["cod", "sepay"] = "cod"
    idempotency_key: Optional[str] = Field(None, max_length=100)

    @field_validator("recipient_name", "address_line", "province_code", "ward_code")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Trường này không được để trống.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return validate_and_format_vn_phone(v)


class OrderItemResponse(BaseModel):
    id: int
    product_id: Optional[int] = None
    variant_id: Optional[int] = None
    product_slug: Optional[str] = None
    product_name: str
    sku: str
    color_name: str
    size: str
    image: Optional[str] = None
    unit_price: float
    quantity: int
    line_total: float

    model_config = ConfigDict(from_attributes=True)


class SepayQrInfo(BaseModel):
    bank_code: str
    account_number: str
    account_name: str
    amount: float
    transfer_content: str
    qr_url: str


class OrderResponse(BaseModel):
    id: int
    order_code: str
    payment_method: str
    order_status: str
    payment_status: str
    shipping_status: Optional[str] = None
    shipping_provider: Optional[str] = None
    tracking_code: Optional[str] = None

    recipient_name: str
    phone: str
    address_line: str
    province_code: str
    province_name: str
    ward_code: str
    ward_name: str
    note: Optional[str] = None

    subtotal: float
    shipping_fee: float
    discount_amount: float
    total_amount: float

    payment_expires_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    server_time: Optional[datetime] = None

    items: List[OrderItemResponse] = []
    sepay_qr: Optional[SepayQrInfo] = None


class GuestOrderLookupRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    order_code: str = Field(..., min_length=3, max_length=50)
    phone: str = Field(..., min_length=8, max_length=20)

    @field_validator("order_code")
    @classmethod
    def normalize_order_code(cls, v: str) -> str:
        cleaned = (v or "").strip().lstrip("#").upper()
        if not cleaned:
            raise ValueError("Mã đơn hàng không hợp lệ")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return validate_and_format_vn_phone(v)


class GuestOrderLookupResponse(BaseModel):
    order_code: str
    payment_method: str
    order_status: str
    payment_status: str
    shipping_status: Optional[str] = None
    tracking_code: Optional[str] = None

    masked_phone: str
    masked_address: str

    subtotal: float
    shipping_fee: float
    discount_amount: float
    total_amount: float

    paid_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    items: List[OrderItemResponse] = []
