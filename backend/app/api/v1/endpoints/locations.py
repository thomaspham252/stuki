from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.schemas.address import ProvinceResponse, WardResponse
from app.services.address_service import LocationService

router = APIRouter()


@router.get("/provinces", response_model=List[ProvinceResponse])
def get_provinces(db: Session = Depends(get_db)):
    """
    Public endpoint: list all provinces/cities sorted by Vietnamese alphabetical order.
    """
    service = LocationService(db)
    return service.list_provinces()


@router.get("/provinces/{province_code}/wards", response_model=List[WardResponse])
def get_wards_by_province(province_code: str, db: Session = Depends(get_db)):
    """
    Public endpoint: list all wards belonging to province_code sorted by Vietnamese alphabetical order.
    Returns 404 if province_code does not exist.
    """
    service = LocationService(db)
    return service.list_wards_by_province(province_code)
