from sqlalchemy import (
    Column,
    BigInteger,
    Integer,
    String,
    Numeric,
    Text,
    DateTime,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint,
    Index,
    text,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database.session import Base


class Order(Base):
    __tablename__ = "orders"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    order_code = Column(String(30), nullable=False, unique=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    guest_token_hash = Column(String(64), nullable=True)
    idempotency_key = Column(String(100), nullable=True)

    # Separated statuses & payment method (String, no PostgreSQL ENUM)
    payment_method = Column(String(30), nullable=False)
    order_status = Column(String(30), nullable=False, default="pending")
    payment_status = Column(String(30), nullable=False, default="unpaid")
    shipping_status = Column(String(30), nullable=True)

    # GHN / shipping integration placeholders (nullable)
    shipping_provider = Column(String(50), nullable=True)
    tracking_code = Column(String(100), nullable=True)

    # Shipping address snapshot at order time
    recipient_name = Column(String(150), nullable=False)
    phone = Column(String(20), nullable=False)
    address_line = Column(String(255), nullable=False)
    province_code = Column(String(10), nullable=False)
    province_name = Column(String(255), nullable=False)
    ward_code = Column(String(10), nullable=False)
    ward_name = Column(String(255), nullable=False)
    note = Column(Text, nullable=True)

    # Server-calculated amounts
    subtotal = Column(Numeric(12, 0), nullable=False)
    shipping_fee = Column(Numeric(12, 0), nullable=False)
    discount_amount = Column(Numeric(12, 0), nullable=False, default=0)
    total_amount = Column(Numeric(12, 0), nullable=False)

    payment_expires_at = Column(DateTime(timezone=True), nullable=True)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    restocked_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payments = relationship("Payment", back_populates="order", cascade="all, delete-orphan")
    status_logs = relationship(
        "OrderStatusLog",
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="OrderStatusLog.created_at.asc(), OrderStatusLog.id.asc()",
    )

    __table_args__ = (
        Index("idx_orders_user_id", "user_id"),
        Index("idx_orders_guest_token_hash", "guest_token_hash"),
        Index("idx_orders_idempotency_key", "idempotency_key"),
        Index("idx_orders_expires", "order_status", "payment_status", "payment_expires_at"),
    )


class OrderItem(Base):
    __tablename__ = "order_items"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    order_id = Column(
        BigInteger,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
    )
    product_id = Column(
        BigInteger,
        ForeignKey("product.id", ondelete="SET NULL"),
        nullable=True,
    )
    variant_id = Column(
        BigInteger,
        ForeignKey("product_variant.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Item snapshot at order time
    product_name = Column(String(255), nullable=False)
    sku = Column(String(60), nullable=False)
    color_name = Column(String(50), nullable=False)
    size = Column(String(10), nullable=False)
    image = Column(String(255), nullable=True)
    unit_price = Column(Numeric(12, 0), nullable=False)
    quantity = Column(Integer, nullable=False)
    line_total = Column(Numeric(12, 0), nullable=False)

    order = relationship("Order", back_populates="items")

    __table_args__ = (
        CheckConstraint("quantity > 0", name="check_order_item_quantity_positive"),
        Index("idx_order_items_order_id", "order_id"),
    )


class Payment(Base):
    __tablename__ = "payments"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    order_id = Column(
        BigInteger,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=True,
    )
    provider = Column(String(30), nullable=False)  # cod, sepay, (future: vnpay)
    amount = Column(Numeric(12, 0), nullable=False)
    status = Column(String(30), nullable=False)  # pending, paid, failed, underpaid, overpaid, expired_late, unmatched
    provider_tx_id = Column(String(100), nullable=True)
    raw_payload = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    paid_at = Column(DateTime(timezone=True), nullable=True)

    order = relationship("Order", back_populates="payments")

    __table_args__ = (
        UniqueConstraint("provider", "provider_tx_id", name="uq_payments_provider_tx_id"),
        Index(
            "uq_payments_one_paid_per_order",
            "order_id",
            unique=True,
            postgresql_where=text("status = 'paid' AND order_id IS NOT NULL"),
        ),
        Index("idx_payments_order_id", "order_id"),
    )


class OrderStatusLog(Base):
    __tablename__ = "order_status_logs"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    order_id = Column(
        BigInteger,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
    )
    from_status = Column(String(30), nullable=True)
    to_status = Column(String(30), nullable=False)
    actor_type = Column(String(20), nullable=False)  # system, customer, guest, admin, webhook
    changed_by_user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    actor_name = Column(String(150), nullable=True)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    order = relationship("Order", back_populates="status_logs")

    __table_args__ = (
        Index("idx_order_status_logs_order_id", "order_id"),
    )
