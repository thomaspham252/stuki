from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.core.config import settings
from app.core.security import set_auth_cookie, clear_auth_cookie
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    GoogleAuthRequest,
    AuthSuccessResponse,
)
from app.services.auth_service import (
    register_user,
    authenticate_user,
    build_user_profile_data,
)
from app.services.google_auth import authenticate_google_user

router = APIRouter()


@router.post(
    "/register",
    response_model=AuthSuccessResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Đăng ký tài khoản mới"
)
def register(
    data: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db)
):
    """
    Đăng ký tài khoản mới, ghi vào 3 bảng trong 1 transaction và tự động đăng nhập.
    """
    user, token = register_user(db, data)
    set_auth_cookie(
        response=response,
        token=token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_SECONDS_DEFAULT
    )
    return AuthSuccessResponse(
        success=True,
        message="Đăng ký tài khoản thành công",
        user=build_user_profile_data(user)
    )


@router.post(
    "/login",
    response_model=AuthSuccessResponse,
    status_code=status.HTTP_200_OK,
    summary="Đăng nhập hệ thống"
)
def login(
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db)
):
    """
    Đăng nhập bằng Email hoặc SĐT + Mật khẩu. Hỗ trợ ghi nhớ 30 ngày vs 1 ngày.
    """
    user, token, expires_seconds = authenticate_user(db, data)
    set_auth_cookie(response=response, token=token, max_age=expires_seconds)
    return AuthSuccessResponse(
        success=True,
        message="Đăng nhập thành công",
        user=build_user_profile_data(user)
    )


@router.post(
    "/google",
    response_model=AuthSuccessResponse,
    status_code=status.HTTP_200_OK,
    summary="Đăng nhập bằng tài khoản Google"
)
def google_login(
    data: GoogleAuthRequest,
    response: Response,
    db: Session = Depends(get_db)
):
    """
    Xác thực Google ID Token và đăng nhập/tạo tài khoản trong 3 bảng.
    """
    user, token, expires_seconds = authenticate_google_user(db, data)
    set_auth_cookie(response=response, token=token, max_age=expires_seconds)
    return AuthSuccessResponse(
        success=True,
        message="Đăng nhập Google thành công",
        user=build_user_profile_data(user)
    )


@router.post(
    "/logout",
    status_code=status.HTTP_200_OK,
    summary="Đăng xuất khỏi hệ thống"
)
def logout(response: Response):
    """
    Đăng xuất và xóa cookie access_token.
    """
    clear_auth_cookie(response)
    return {
        "success": True,
        "message": "Đăng xuất thành công"
    }
