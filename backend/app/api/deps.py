from typing import Optional
from fastapi import Depends, Request
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.core.config import settings
from app.core.security import decode_access_token
from app.models.user import User
from app.schemas.error import AppException


def get_current_user_optional(
    request: Request,
    db: Session = Depends(get_db),
) -> Optional[User]:
    """
    Extract JWT from httpOnly cookie or Authorization header if present.
    Returns User if valid & active, otherwise None (never raises 401).
    """
    token = request.cookies.get(settings.AUTH_COOKIE_NAME)
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()

    if not token:
        return None

    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        return None

    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError):
        return None

    user = db.query(User).filter(User.id == user_id, User.deleted_at.is_(None)).first()
    if not user or user.status == "banned":
        return None
    return user


def get_current_user(
    request: Request,
    db: Session = Depends(get_db)
) -> User:
    """
    Extract JWT from httpOnly cookie and return active User instance.
    Raises 401 AppException if token is missing, invalid, or expired.
    """
    token = request.cookies.get(settings.AUTH_COOKIE_NAME)
    if not token:
        # Also check Authorization header as fallback if needed
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()

    if not token:
        raise AppException(
            status_code=401,
            field="token",
            code="UNAUTHORIZED"
        )

    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise AppException(
            status_code=401,
            field="token",
            code="UNAUTHORIZED"
        )

    user_id = payload["sub"]
    user = db.query(User).filter(User.id == int(user_id), User.deleted_at.is_(None)).first()
    if not user:
        raise AppException(
            status_code=401,
            field="token",
            code="UNAUTHORIZED"
        )

    if user.status == "banned":
        raise AppException(
            status_code=403,
            field="account",
            code="ACCOUNT_LOCKED"
        )

    return user


def get_current_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Require an authenticated user with role == 'admin'.
    Returns 401 if unauthenticated (via get_current_user), 403 if not admin.
    """
    if current_user.role != "admin":
        raise AppException(
            status_code=403,
            field="role",
            code="FORBIDDEN",
        )
    return current_user
