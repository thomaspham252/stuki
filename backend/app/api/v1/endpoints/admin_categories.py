from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.core.deps import validate_admin_key
from app.repositories.category_repository import CategoryRepository
from app.schemas.category import (
    CategoryResponse, CategoryCreateRequest, CategoryUpdateRequest
)
from app.schemas.error import AppException

router = APIRouter(dependencies=[Depends(validate_admin_key)])


@router.post("", response_model=CategoryResponse, status_code=201)
def create_category(payload: CategoryCreateRequest, db: Session = Depends(get_db)):
    repo = CategoryRepository(db)
    if repo.get_by_slug(payload.slug):
        raise AppException(status_code=400, field="slug", code="ALREADY_EXISTS")
    if payload.parent_id and not repo.get_by_id(payload.parent_id):
        raise AppException(status_code=400, field="parent_id", code="NOT_FOUND")

    return repo.create(name=payload.name, slug=payload.slug, parent_id=payload.parent_id)


@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(category_id: int, payload: CategoryUpdateRequest, db: Session = Depends(get_db)):
    repo = CategoryRepository(db)
    cat = repo.get_by_id(category_id)
    if not cat:
        raise AppException(status_code=404, field="category", code="NOT_FOUND")

    if payload.slug and payload.slug != cat.slug and repo.get_by_slug(payload.slug):
        raise AppException(status_code=400, field="slug", code="ALREADY_EXISTS")

    if payload.parent_id and not repo.get_by_id(payload.parent_id):
        raise AppException(status_code=400, field="parent_id", code="NOT_FOUND")

    return repo.update(cat, name=payload.name, slug=payload.slug, parent_id=payload.parent_id)


@router.delete("/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    repo = CategoryRepository(db)
    cat = repo.get_by_id(category_id)
    if not cat:
        raise AppException(status_code=404, field="category", code="NOT_FOUND")
    repo.delete(cat)
    return {"success": True, "message": "Category deleted"}
