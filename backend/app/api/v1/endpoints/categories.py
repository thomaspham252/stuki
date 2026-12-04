from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.services.category_service import CategoryService
from app.schemas.category import CategoryTreeResponse

router = APIRouter()


@router.get("", response_model=List[CategoryTreeResponse])
def get_category_tree(db: Session = Depends(get_db)):
    """
    Get full category hierarchy tree for navigation menus and breadcrumb lookups.
    """
    service = CategoryService(db)
    return service.get_tree()
