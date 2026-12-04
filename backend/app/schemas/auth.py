from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=1, description="Họ và tên")
    phone: str = Field(..., min_length=8, max_length=20, description="Số điện thoại")
    email: EmailStr = Field(..., description="Email")
    password: str = Field(..., min_length=8, description="Mật khẩu (tối thiểu 8 ký tự)")
    confirm_password: str = Field(..., min_length=8, description="Nhập lại mật khẩu")
    terms_accepted: bool = Field(..., description="Đồng ý Điều khoản dịch vụ")
    marketing_opt_in: bool = Field(default=False, description="Nhận thông tin ưu đãi qua email")


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=1, description="Email hoặc số điện thoại")
    password: str = Field(..., min_length=1, description="Mật khẩu")
    remember_me: bool = Field(default=False, description="Ghi nhớ đăng nhập (30 ngày vs 1 ngày)")


class GoogleAuthRequest(BaseModel):
    id_token: str = Field(..., min_length=1, description="Google ID Token")
    remember_me: bool = Field(default=True, description="Ghi nhớ đăng nhập (30 ngày vs 1 ngày)")


class UserProfileData(BaseModel):
    id: int
    full_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[str] = None
    role: str
    status: str
    marketing_opt_in: bool

    class Config:
        from_attributes = True


class AuthSuccessResponse(BaseModel):
    success: bool = True
    message: str
    user: UserProfileData
