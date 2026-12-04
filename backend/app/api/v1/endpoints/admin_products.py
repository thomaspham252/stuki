from fastapi import APIRouter, Depends, Body
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.core.deps import validate_admin_key
from app.services.product_service import ProductService
from app.schemas.product import (
    ProductDetailAggregatedResponse,
    ProductCreateComprehensiveRequest,
    ProductUpdateComprehensiveRequest,
    VariantStockUpdate,
)

router = APIRouter(dependencies=[Depends(validate_admin_key)])


@router.post("/products", response_model=ProductDetailAggregatedResponse, status_code=201)
def create_product(
    payload: ProductCreateComprehensiveRequest,
    db: Session = Depends(get_db)
):
    """
    [Admin] Create product with detail, attributes, features, colors, images, variants in 1 atomic transaction.
    """
    service = ProductService(db)
    return service.create_product_atomic(payload)


@router.put("/products/{product_id}", response_model=ProductDetailAggregatedResponse)
def update_product(
    product_id: int,
    payload: ProductUpdateComprehensiveRequest,
    db: Session = Depends(get_db)
):
    """
    [Admin] Update product and related details.
    """
    service = ProductService(db)
    return service.update_product_atomic(product_id, payload)


@router.patch("/products/{product_id}/status")
def update_product_status(
    product_id: int,
    status: str = Body(..., embed=True),
    db: Session = Depends(get_db)
):
    """
    [Admin] Quick toggle product status (active, hidden, out_of_stock).
    """
    service = ProductService(db)
    product = service.update_product_status(product_id, status)
    return {"id": product.id, "status": product.status}


@router.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    """
    [Admin] Delete product and cascaded relations.
    """
    service = ProductService(db)
    service.delete_product(product_id)
    return {"success": True, "message": "Product deleted"}


@router.patch("/variants/{variant_id}/stock")
def update_variant_stock(
    variant_id: int,
    payload: VariantStockUpdate,
    db: Session = Depends(get_db)
):
    """
    [Admin] Quick patch variant stock quantity.
    """
    service = ProductService(db)
    variant = service.update_variant_stock(variant_id, payload.stock)
    return {
        "id": variant.id,
        "sku": variant.sku,
        "stock": variant.stock,
        "in_stock": variant.stock > 0
    }
