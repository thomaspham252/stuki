from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.user import UserProfileResponse, UpdateProfileRequest, ChangePasswordRequest
from app.services.user_service import get_profile, update_profile, change_user_password

router = APIRouter()


@router.get(
    "/me",
    response_model=UserProfileResponse,
    status_code=status.HTTP_200_OK,
    summary="Lấy thông tin tài khoản đang đăng nhập"
)
def read_current_user_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Trả về thông tin hồ sơ của tài khoản đang đăng nhập.
    Tuyệt đối không bao giờ trả mật khẩu.
    """
    detail = get_profile(db, current_user)
    return UserProfileResponse(success=True, data=detail)


@router.patch(
    "/me",
    response_model=UserProfileResponse,
    status_code=status.HTTP_200_OK,
    summary="Cập nhật thông tin hồ sơ cá nhân"
)
def update_current_user_profile(
    data: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Cập nhật họ tên, SĐT, email, giới tính, ngày sinh.
    Kiểm tra định dạng và chống trùng lặp email/SĐT.
    """
    detail = update_profile(db, current_user, data)
    return UserProfileResponse(success=True, data=detail)


@router.post(
    "/me/password",
    status_code=status.HTTP_200_OK,
    summary="Đổi mật khẩu hoặc tạo mật khẩu lần đầu cho tài khoản Google"
)
def update_current_user_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    change_user_password(db, current_user, data)
    return {"success": True, "message": "Cập nhật mật khẩu thành công."}
