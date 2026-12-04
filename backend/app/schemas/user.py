from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class UserProfileDetail(BaseModel):
    id: int
    full_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    role: str
    status: str
    marketing_opt_in: bool
    has_password: bool = True

    class Config:
        from_attributes = True


class UserProfileResponse(BaseModel):
    success: bool = True
    data: UserProfileDetail


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, description="Họ và tên")
    phone: Optional[str] = Field(None, description="Số điện thoại")
    email: Optional[EmailStr] = Field(None, description="Email")
    gender: Optional[str] = Field(None, description="Giới tính (Nam, Nữ, Khác)")
    date_of_birth: Optional[str] = Field(None, description="Ngày sinh (YYYY-MM-DD)")


class ChangePasswordRequest(BaseModel):
    current_password: Optional[str] = Field(None, description="Mật khẩu hiện tại (bỏ trống nếu chưa có mật khẩu)")
    new_password: str = Field(..., min_length=6, max_length=128, description="Mật khẩu mới")
