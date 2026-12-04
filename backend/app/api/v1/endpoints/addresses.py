from typing import List
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.address import (
    CreateAddressRequest,
    UpdateAddressRequest,
    UserAddressResponse,
)
from app.services.address_service import AddressService

router = APIRouter()


@router.get("", response_model=List[UserAddressResponse], status_code=status.HTTP_200_OK)
def list_my_addresses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    List all shipping addresses owned by the authenticated user.
    """
    service = AddressService(db)
    return service.list_addresses(current_user.id)


@router.post("", response_model=UserAddressResponse, status_code=status.HTTP_201_CREATED)
def create_my_address(
    payload: CreateAddressRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Create a new shipping address for the authenticated user.
    """
    service = AddressService(db)
    return service.create_address(current_user.id, payload)


@router.patch("/{address_id}", response_model=UserAddressResponse, status_code=status.HTTP_200_OK)
def update_my_address(
    address_id: int,
    payload: UpdateAddressRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Update a shipping address owned by the authenticated user.
    """
    service = AddressService(db)
    return service.update_address(current_user.id, address_id, payload)


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_my_address(
    address_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Delete a shipping address owned by the authenticated user.
    If the deleted address was default, promotes the most recently updated remaining address.
    """
    service = AddressService(db)
    service.delete_address(current_user.id, address_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
