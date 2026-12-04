from datetime import datetime, timezone
from typing import Tuple
from sqlalchemy.orm import Session
from google.oauth2 import id_token
from google.auth.transport import requests

from app.core.config import settings
from app.core.security import create_access_token
from app.core.normalizers import normalize_email
from app.models.user import User
from app.models.user_profile import UserProfile
from app.models.user_identity import UserIdentity
from app.schemas.auth import GoogleAuthRequest
from app.schemas.error import AppException


def authenticate_google_user(db: Session, data: GoogleAuthRequest) -> Tuple[User, str, int]:
    """
    Authenticate user using Google ID Token.
    1. Verify id_token using google-auth library with GOOGLE_CLIENT_ID. Only accept email_verified = True.
    2. Check user_identities for (provider='google', identifier=sub):
       - If found: sign in that user.
       - If not found, but identity (provider='email', identifier=email) exists: link google identity and sign in.
       - If none found: create new user in 1 transaction (password_hash=None, user_profiles with Google name, google + email identities).
    3. If user.status != 'active', raise 403 ACCOUNT_LOCKED.
    4. Issue JWT cookie (1 day or 30 days based on remember_me).
    """
    # 1. Verify id_token
    try:
        request_adapter = requests.Request()
        audience = settings.GOOGLE_CLIENT_ID if settings.GOOGLE_CLIENT_ID else None
        token_info = id_token.verify_oauth2_token(
            data.id_token,
            request_adapter,
            audience=audience
        )
    except Exception:
        raise AppException(status_code=400, field="form", code="GOOGLE_AUTH_FAILED")

    # Only accept verified emails
    if token_info.get("email_verified") is not True:
        raise AppException(status_code=400, field="form", code="GOOGLE_AUTH_FAILED")

    sub = token_info.get("sub")
    raw_email = token_info.get("email")
    if not sub or not raw_email:
        raise AppException(status_code=400, field="form", code="GOOGLE_AUTH_FAILED")

    email = normalize_email(raw_email)
    name = token_info.get("name") or email.split("@")[0]
    now = datetime.now(timezone.utc)

    # 2. Query user_identities for (provider='google', identifier=sub)
    google_identity = db.query(UserIdentity).filter(
        UserIdentity.provider == "google",
        UserIdentity.identifier == sub
    ).first()

    user = None
    if google_identity:
        # Existing Google identity
        user = db.query(User).filter(
            User.id == google_identity.user_id,
            User.deleted_at.is_(None)
        ).first()
        if not user:
            raise AppException(status_code=400, field="form", code="GOOGLE_AUTH_FAILED")
    else:
        # Check if email identity exists
        email_identity = db.query(UserIdentity).filter(
            UserIdentity.provider == "email",
            UserIdentity.identifier == email
        ).first()

        if email_identity:
            # Link Google identity to existing user
            user = db.query(User).filter(
                User.id == email_identity.user_id,
                User.deleted_at.is_(None)
            ).first()
            if not user:
                raise AppException(status_code=400, field="form", code="GOOGLE_AUTH_FAILED")

            new_google_identity = UserIdentity(
                user_id=user.id,
                provider="google",
                identifier=sub,
                verified_at=now
            )
            db.add(new_google_identity)
            db.commit()
        else:
            # Create new user in 1 atomic transaction
            try:
                new_user = User(
                    password_hash=None,
                    role="customer",
                    status="active",
                    failed_login_count=0
                )
                db.add(new_user)
                db.flush()

                new_profile = UserProfile(
                    user_id=new_user.id,
                    full_name=name,
                    marketing_opt_in=False
                )
                db.add(new_profile)

                google_id = UserIdentity(
                    user_id=new_user.id,
                    provider="google",
                    identifier=sub,
                    verified_at=now
                )
                email_id = UserIdentity(
                    user_id=new_user.id,
                    provider="email",
                    identifier=email,
                    verified_at=now
                )
                db.add(google_id)
                db.add(email_id)

                db.commit()
                db.refresh(new_user)
                user = new_user
            except Exception as e:
                db.rollback()
                raise e

    # 3. Check account status
    if user.status != "active":
        raise AppException(status_code=403, field="form", code="ACCOUNT_LOCKED")

    # Reset failed attempts and update last_login_at
    user.failed_login_count = 0
    user.locked_until = None
    user.last_login_at = now
    db.commit()
    db.refresh(user)

    # 4. Generate JWT
    expires_seconds = (
        settings.ACCESS_TOKEN_EXPIRE_SECONDS_REMEMBER
        if data.remember_me
        else settings.ACCESS_TOKEN_EXPIRE_SECONDS_DEFAULT
    )
    token = create_access_token(subject=user.id, expires_seconds=expires_seconds)
    return (user, token, expires_seconds)
