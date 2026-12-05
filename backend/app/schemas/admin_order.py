from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.order import OrderItemResponse


class PaymentRecordResponse(BaseModel):
    id: int
    order_id: Optional[int] = None
    order_code: Optional[str] = None
    provider: str
    amount: float
    status: str
    provider_tx_id: Optional[str] = None
    raw_payload: Optional[str] = None
    created_at: datetime
    paid_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class OrderStatusLogResponse(BaseModel):
    id: int
    from_status: Optional[str] = None
    to_status: str
    actor_type: str
    changed_by_user_id: Optional[int] = None
    actor_name: Optional[str] = None
    note: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdminOrderSummaryResponse(BaseModel):
    id: int
    order_code: str
    user_id: Optional[int] = None
    payment_method: str
    order_status: str
    payment_status: str
    shipping_status: Optional[str] = None
    tracking_code: Optional[str] = None

    recipient_name: str
    phone: str
    province_name: str
    ward_name: str

    subtotal: float
    shipping_fee: float
    discount_amount: float
    total_amount: float

    items_count: int
    first_item_name: Optional[str] = None
    first_item_image: Optional[str] = None

    payment_expires_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    restocked_at: Optional[datetime] = None
    can_return_stock: bool = False
    created_at: datetime
    updated_at: datetime


class AdminOrderListResponse(BaseModel):
    items: List[AdminOrderSummaryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AdminOrderSummaryCountsResponse(BaseModel):
    all: int
    awaiting_payment: int
    processing: int
    shipping: int
    delivered: int
    cancelled: int
    refund_pending: int
    return_pending: int
    payment_issues: int


class AdminOrderDetailResponse(BaseModel):
    id: int
    order_code: str
    user_id: Optional[int] = None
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
    restocked_at: Optional[datetime] = None
    can_return_stock: bool = False
    created_at: datetime
    updated_at: datetime

    items: List[OrderItemResponse] = []
    payments: List[PaymentRecordResponse] = []
    status_logs: List[OrderStatusLogResponse] = []


class AdminUpdateOrderStatusRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    to_status: Literal["confirmed", "shipping", "delivered"]
    tracking_code: Optional[str] = Field(None, max_length=100)
    shipping_provider: Optional[str] = Field(None, max_length=50)
    note: Optional[str] = Field(None, max_length=500)


class AdminOrderActionNoteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    note: Optional[str] = Field(None, max_length=500)


class AdminPaymentIssueListResponse(BaseModel):
    items: List[PaymentRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
