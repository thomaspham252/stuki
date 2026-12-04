from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.services.product_service import ProductService
from app.schemas.product import (
    ProductCardResponse, ProductListResponse, ProductDetailAggregatedResponse
)

router = APIRouter()


@router.get("/bestsellers", response_model=List[ProductCardResponse])
def get_bestsellers(
    limit: int = Query(10, ge=1, le=50, description="Số lượng sản phẩm bán chạy tối đa"),
    db: Session = Depends(get_db),
):
    """
    Retrieve top selling active products sorted by sold_count DESC.
    """
    service = ProductService(db)
    return service.get_bestsellers(limit=limit)


@router.get("", response_model=ProductListResponse)
def get_products(
    category: Optional[str] = Query(None, description="Slug danh mục (gồm cả danh mục con)"),
    sort: str = Query("newest", pattern="^(newest|bestseller|price_asc|price_desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """
    Paginated product catalog with category filter (recursive descendants) and sorting.
    """
    service = ProductService(db)
    return service.get_products_paginated(
        category_slug=category,
        sort=sort,
        page=page,
        page_size=page_size,
    )


@router.get("/{slug}", response_model=ProductDetailAggregatedResponse)
def get_product_detail(
    slug: str,
    db: Session = Depends(get_db),
):
    """
    Retrieve full aggregated product detail payload by slug.
    Includes basic info, category + breadcrumb, detail, attributes,
    features (highlight/fabric), colors with nested images and sizes, and computed fields.
    """
    service = ProductService(db)
    return service.get_product_detail_by_slug(slug, active_only=True)
