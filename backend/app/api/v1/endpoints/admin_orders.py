from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.api.deps import get_current_admin
from app.database.session import get_db
from app.models.user import User
from app.schemas.admin_order import (
    AdminOrderActionNoteRequest,
    AdminOrderDetailResponse,
    AdminOrderListResponse,
    AdminOrderSummaryCountsResponse,
    AdminPaymentIssueListResponse,
    AdminUpdateOrderStatusRequest,
)
from app.services.admin_order_service import AdminOrderService

router = APIRouter()


@router.get("", response_model=AdminOrderListResponse)
def list_admin_orders(
    q: Optional[str] = Query(default=None, description="Tìm theo mã đơn hoặc SĐT"),
    status: Optional[str] = Query(default="all", description="Lọc trạng thái"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).list_orders(
        q=q,
        status_filter=status,
        page=page,
        page_size=page_size,
    )


# Declared BEFORE /{order_code} so "summary" and "payment-issues" are never matched as order_code
@router.get("/summary", response_model=AdminOrderSummaryCountsResponse)
def get_admin_order_summary(
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).get_summary()


@router.get("/payment-issues", response_model=AdminPaymentIssueListResponse)
def list_admin_payment_issues(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).list_payment_issues(
        page=page,
        page_size=page_size,
    )


@router.get("/{order_code}", response_model=AdminOrderDetailResponse)
def get_admin_order_detail(
    order_code: str,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).get_order_detail(order_code)


@router.patch("/{order_code}/status", response_model=AdminOrderDetailResponse)
def update_admin_order_status(
    order_code: str,
    payload: AdminUpdateOrderStatusRequest,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).update_order_status(order_code, payload, admin)


@router.post("/{order_code}/cancel", response_model=AdminOrderDetailResponse)
def cancel_admin_order(
    order_code: str,
    payload: Optional[AdminOrderActionNoteRequest] = None,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).cancel_order(
        order_code,
        payload.note if payload else None,
        admin,
    )


@router.post("/{order_code}/mark-refunded", response_model=AdminOrderDetailResponse)
def mark_admin_order_refunded(
    order_code: str,
    payload: Optional[AdminOrderActionNoteRequest] = None,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).mark_refunded(
        order_code,
        payload.note if payload else None,
        admin,
    )


@router.post("/{order_code}/return-stock", response_model=AdminOrderDetailResponse)
def return_admin_order_stock(
    order_code: str,
    payload: Optional[AdminOrderActionNoteRequest] = None,
    admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return AdminOrderService(db).return_stock(
        order_code,
        payload.note if payload else None,
        admin,
    )
