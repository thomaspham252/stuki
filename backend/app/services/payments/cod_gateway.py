from sqlalchemy.orm import Session
from app.models.order import Order, Payment


def create_cod_payment(db: Session, order: Order) -> Payment:
    payment = Payment(
        order_id=order.id,
        provider="cod",
        amount=order.total_amount,
        status="pending",
    )
    db.add(payment)
    return payment
