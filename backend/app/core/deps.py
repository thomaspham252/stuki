from typing import Optional
import secrets
from fastapi import Header
from app.core.config import settings
from app.schemas.error import AppException


def validate_admin_key(x_admin_key: Optional[str] = Header(None, alias="X-Admin-Key")) -> str:
    """
    Validate administrative requests using X-Admin-Key header with constant-time string comparison.
    Raises 403 AppException if header is missing or incorrect.
    """
    if not x_admin_key or not secrets.compare_digest(x_admin_key, settings.ADMIN_API_KEY):
        raise AppException(
            status_code=403,
            field="admin_key",
            code="FORBIDDEN"
        )
    return x_admin_key
