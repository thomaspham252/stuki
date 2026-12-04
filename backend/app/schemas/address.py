import re
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.core.normalizers import normalize_phone


VN_MOBILE_E164_REGEX = re.compile(r"^\+84[35789]\d{8}$")


def validate_and_format_vn_phone(value: str) -> str:
    if not value or not value.strip():
        raise ValueError("Số điện thoại không được để trống.")
    norm = normalize_phone(value)
    if not VN_MOBILE_E164_REGEX.match(norm):
        raise ValueError("Số điện thoại Việt Nam không hợp lệ.")
    # Convert +84xxxxxxxxx -> 0xxxxxxxxx for consistent display/storage
    return f"0{norm[3:]}"


class ProvinceResponse(BaseModel):
    code: str
    full_name: str
    postal_code_prefix: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class WardResponse(BaseModel):
    code: str
    province_code: str
    full_name: str
    postal_code: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class CreateAddressRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    recipient_name: str = Field(..., min_length=1, max_length=150)
    phone: str = Field(..., min_length=1, max_length=20)
    address_line: str = Field(..., min_length=1, max_length=255)
    province_code: str = Field(..., min_length=1, max_length=10)
    ward_code: str = Field(..., min_length=1, max_length=10)
    is_default: bool = False

    @field_validator("recipient_name", "address_line", "province_code", "ward_code")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Trường này không được để trống.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return validate_and_format_vn_phone(v)


class UpdateAddressRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    recipient_name: Optional[str] = Field(None, min_length=1, max_length=150)
    phone: Optional[str] = Field(None, min_length=1, max_length=20)
    address_line: Optional[str] = Field(None, min_length=1, max_length=255)
    province_code: Optional[str] = Field(None, min_length=1, max_length=10)
    ward_code: Optional[str] = Field(None, min_length=1, max_length=10)
    is_default: Optional[bool] = None

    @field_validator("recipient_name", "address_line", "province_code", "ward_code")
    @classmethod
    def strip_non_empty_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Trường này không được để trống.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_and_format_vn_phone(v)


class UserAddressResponse(BaseModel):
    id: int
    recipient_name: str
    phone: str
    address_line: str
    province_code: str
    province_name: str
    ward_code: str
    ward_name: str
    is_default: bool
    created_at: datetime
    updated_at: datetime
