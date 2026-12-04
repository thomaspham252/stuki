from typing import List, Tuple
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload
from app.models.address import Province, Ward, UserAddress
from app.models.user import User
from app.schemas.address import (
    CreateAddressRequest,
    ProvinceResponse,
    UpdateAddressRequest,
    UserAddressResponse,
    WardResponse,
)
from app.schemas.error import AppException

# Vietnamese alphabet collation order for deterministic sorting across OS/DB locales
_VN_CHAR_ORDER = (
    "0123456789"
    "aáàảãạăắằẳẵặâấầẩẫậ"
    "bcdeéèẻẽẹêếềểễệ"
    "fghiíìỉĩịjklmnoóòỏõọôốồổỗộơớờởỡợ"
    "pqrstuúùủũụưứừửữựvwxyýỳỷỹỵz"
)
_VN_RANK = {ch: idx for idx, ch in enumerate(_VN_CHAR_ORDER)}


def _vn_sort_key(text: str) -> Tuple[Tuple[int, ...], str]:
    lowered = text.strip().lower()
    # Strip common administrative prefixes when sorting by core name?
    # Keep full_name comparison in Vietnamese alphabetical order
    ranks = tuple(_VN_RANK.get(ch, 1000 + ord(ch)) for ch in lowered)
    return (ranks, lowered)


class LocationService:
    def __init__(self, db: Session):
        self.db = db

    def list_provinces(self) -> List[ProvinceResponse]:
        provinces = self.db.query(Province).all()
        provinces.sort(key=lambda p: _vn_sort_key(p.full_name))
        return [ProvinceResponse.model_validate(p) for p in provinces]

    def list_wards_by_province(self, province_code: str) -> List[WardResponse]:
        province = self.db.query(Province).filter(Province.code == province_code).first()
        if province is None:
            raise AppException(
                status_code=404,
                field="province_code",
                code="PROVINCE_NOT_FOUND",
            )

        wards = self.db.query(Ward).filter(Ward.province_code == province_code).all()
        wards.sort(key=lambda w: _vn_sort_key(w.full_name))
        return [WardResponse.model_validate(w) for w in wards]


class AddressService:
    def __init__(self, db: Session):
        self.db = db

    def _to_response(self, addr: UserAddress) -> UserAddressResponse:
        return UserAddressResponse(
            id=addr.id,
            recipient_name=addr.recipient_name,
            phone=addr.phone,
            address_line=addr.address_line,
            province_code=addr.province_code,
            province_name=addr.province.full_name if addr.province is not None else "",
            ward_code=addr.ward_code,
            ward_name=addr.ward.full_name if addr.ward is not None else "",
            is_default=addr.is_default,
            created_at=addr.created_at,
            updated_at=addr.updated_at,
        )

    def _validate_province_and_ward(self, province_code: str, ward_code: str) -> None:
        province = self.db.query(Province).filter(Province.code == province_code).first()
        if province is None:
            raise AppException(
                status_code=400,
                field="province_code",
                code="PROVINCE_NOT_FOUND",
            )

        ward = self.db.query(Ward).filter(Ward.code == ward_code).first()
        if ward is None:
            raise AppException(
                status_code=400,
                field="ward_code",
                code="WARD_NOT_FOUND",
            )

        if ward.province_code != province_code:
            raise AppException(
                status_code=400,
                field="ward_code",
                code="WARD_NOT_IN_PROVINCE",
            )

    def _lock_user(self, user_id: int) -> None:
        """
        Lock the owning user row with SELECT ... FOR UPDATE so concurrent default-address
        updates for the same user serialize cleanly and never hit partial unique index violations.
        """
        self.db.query(User).filter(User.id == user_id).with_for_update().first()

    def _clear_user_defaults(self, user_id: int) -> None:
        self.db.query(UserAddress).filter(
            UserAddress.user_id == user_id,
            UserAddress.is_default.is_(True),
        ).update({"is_default": False}, synchronize_session=False)
        self.db.flush()

    def list_addresses(self, user_id: int) -> List[UserAddressResponse]:
        rows = (
            self.db.query(UserAddress)
            .options(joinedload(UserAddress.province), joinedload(UserAddress.ward))
            .filter(UserAddress.user_id == user_id)
            .order_by(desc(UserAddress.is_default), desc(UserAddress.updated_at), desc(UserAddress.id))
            .all()
        )
        return [self._to_response(r) for r in rows]

    def create_address(self, user_id: int, payload: CreateAddressRequest) -> UserAddressResponse:
        self._validate_province_and_ward(payload.province_code, payload.ward_code)
        self._lock_user(user_id)

        existing_count = (
            self.db.query(UserAddress).filter(UserAddress.user_id == user_id).count()
        )
        should_be_default = payload.is_default or existing_count == 0

        if should_be_default:
            self._clear_user_defaults(user_id)

        addr = UserAddress(
            user_id=user_id,
            recipient_name=payload.recipient_name,
            phone=payload.phone,
            address_line=payload.address_line,
            province_code=payload.province_code,
            ward_code=payload.ward_code,
            is_default=should_be_default,
        )
        self.db.add(addr)
        self.db.commit()

        loaded = (
            self.db.query(UserAddress)
            .options(joinedload(UserAddress.province), joinedload(UserAddress.ward))
            .filter(UserAddress.id == addr.id)
            .first()
        )
        return self._to_response(loaded)

    def update_address(
        self,
        user_id: int,
        address_id: int,
        payload: UpdateAddressRequest,
    ) -> UserAddressResponse:
        self._lock_user(user_id)

        addr = (
            self.db.query(UserAddress)
            .filter(UserAddress.id == address_id, UserAddress.user_id == user_id)
            .with_for_update()
            .first()
        )
        if addr is None:
            raise AppException(
                status_code=404,
                field="address_id",
                code="ADDRESS_NOT_FOUND",
            )

        effective_province_code = (
            payload.province_code if payload.province_code is not None else addr.province_code
        )
        effective_ward_code = (
            payload.ward_code if payload.ward_code is not None else addr.ward_code
        )
        self._validate_province_and_ward(effective_province_code, effective_ward_code)

        if payload.recipient_name is not None:
            addr.recipient_name = payload.recipient_name
        if payload.phone is not None:
            addr.phone = payload.phone
        if payload.address_line is not None:
            addr.address_line = payload.address_line
        addr.province_code = effective_province_code
        addr.ward_code = effective_ward_code

        if payload.is_default is True and not addr.is_default:
            self._clear_user_defaults(user_id)
            addr.is_default = True
        elif payload.is_default is False:
            addr.is_default = False

        self.db.commit()

        loaded = (
            self.db.query(UserAddress)
            .options(joinedload(UserAddress.province), joinedload(UserAddress.ward))
            .filter(UserAddress.id == addr.id)
            .first()
        )
        return self._to_response(loaded)

    def delete_address(self, user_id: int, address_id: int) -> None:
        """
        Delete an address owned by user_id.
        Rule when deleting default address: if the deleted address was default,
        automatically promote the most recently updated remaining address of that user
        to default in the same transaction.
        """
        self._lock_user(user_id)

        addr = (
            self.db.query(UserAddress)
            .filter(UserAddress.id == address_id, UserAddress.user_id == user_id)
            .with_for_update()
            .first()
        )
        if addr is None:
            raise AppException(
                status_code=404,
                field="address_id",
                code="ADDRESS_NOT_FOUND",
            )

        was_default = addr.is_default
        self.db.delete(addr)
        self.db.flush()

        if was_default:
            next_addr = (
                self.db.query(UserAddress)
                .filter(UserAddress.user_id == user_id)
                .order_by(desc(UserAddress.updated_at), desc(UserAddress.id))
                .with_for_update()
                .first()
            )
            if next_addr is not None:
                next_addr.is_default = True

        self.db.commit()
