from datetime import datetime, timedelta, timezone
from typing import Tuple
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.core.config import settings
from app.core.security import hash_password, verify_password, create_access_token
from app.core.normalizers import (
    normalize_email,
    normalize_phone,
    is_valid_email,
    is_valid_phone,
    detect_identifier_type,
)
from app.models.user import User
from app.models.user_profile import UserProfile
from app.models.user_identity import UserIdentity
from app.schemas.auth import RegisterRequest, LoginRequest, UserProfileData
from app.schemas.error import AppException


def build_user_profile_data(user: User) -> UserProfileData:
    """Helper to convert User and its relationships to UserProfileData."""
    email_val = None
    phone_val = None
    for ident in user.identities:
        if ident.provider == "email":
            email_val = ident.identifier
        elif ident.provider == "phone":
            phone_val = ident.identifier

    profile = user.profile
    full_name = profile.full_name if profile else ""
    gender = profile.gender if profile else None
    dob = profile.date_of_birth.isoformat() if (profile and profile.date_of_birth) else None
    marketing_opt_in = profile.marketing_opt_in if profile else False

    return UserProfileData(
        id=user.id,
        full_name=full_name,
        phone=phone_val,
        email=email_val,
        gender=gender,
        date_of_birth=dob,
        role=user.role,
        status=user.status,
        marketing_opt_in=marketing_opt_in,
    )


def register_user(db: Session, data: RegisterRequest) -> Tuple[User, str]:
    """
    Register new user within 1 atomic database transaction.
    Returns (User, access_token).
    """
    # 1. Validation checks
    if not data.terms_accepted:
        raise AppException(
            status_code=400,
            field="terms_accepted",
            code="TERMS_REQUIRED"
        )

    if len(data.password) < 8:
        raise AppException(
            status_code=400,
            field="password",
            code="PASSWORD_TOO_SHORT"
        )

    if data.password != data.confirm_password:
        raise AppException(
            status_code=400,
            field="confirm_password",
            code="PASSWORD_MISMATCH"
        )

    norm_email = normalize_email(data.email)
    if not is_valid_email(norm_email):
        raise AppException(
            status_code=400,
            field="email",
            code="INVALID_FORMAT"
        )

    norm_phone = normalize_phone(data.phone)
    if not is_valid_phone(norm_phone):
        raise AppException(
            status_code=400,
            field="phone",
            code="INVALID_FORMAT"
        )

    # 2. Check identifier uniqueness
    existing_identities = db.query(UserIdentity).filter(
        or_(
            (UserIdentity.provider == "email") & (UserIdentity.identifier == norm_email),
            (UserIdentity.provider == "phone") & (UserIdentity.identifier == norm_phone),
        )
    ).all()

    for ident in existing_identities:
        if ident.provider == "email" and ident.identifier == norm_email:
            raise AppException(status_code=400, field="email", code="ALREADY_EXISTS")
        if ident.provider == "phone" and ident.identifier == norm_phone:
            raise AppException(status_code=400, field="phone", code="ALREADY_EXISTS")

    # 3. Atomic transaction: write to 3 tables
    try:
        pw_hash = hash_password(data.password)
        new_user = User(
            password_hash=pw_hash,
            role="customer",
            status="active",
            failed_login_count=0
        )
        db.add(new_user)
        db.flush()

        new_profile = UserProfile(
            user_id=new_user.id,
            full_name=data.full_name.strip(),
            marketing_opt_in=data.marketing_opt_in
        )
        db.add(new_profile)

        email_id = UserIdentity(
            user_id=new_user.id,
            provider="email",
            identifier=norm_email
        )
        phone_id = UserIdentity(
            user_id=new_user.id,
            provider="phone",
            identifier=norm_phone
        )
        db.add(email_id)
        db.add(phone_id)

        db.commit()
        db.refresh(new_user)
    except Exception as e:
        db.rollback()
        raise e

    # Default 1 day for registration auto-login
    token = create_access_token(
        subject=new_user.id,
        expires_seconds=settings.ACCESS_TOKEN_EXPIRE_SECONDS_DEFAULT
    )
    return (new_user, token)


def authenticate_user(db: Session, data: LoginRequest) -> Tuple[User, str, int]:
    """
    Authenticate user by email or phone with brute-force lock protection.
    Returns (User, access_token, max_age_seconds).
    """
    now = datetime.now(timezone.utc)
    provider, norm_identifier = detect_identifier_type(data.identifier)

    identity = db.query(UserIdentity).filter(
        UserIdentity.provider == provider,
        UserIdentity.identifier == norm_identifier
    ).first()

    # Do not reveal whether user exists to prevent account enumeration
    if not identity:
        raise AppException(
            status_code=401,
            field="identifier",
            code="INVALID_CREDENTIALS"
        )

    user = db.query(User).filter(User.id == identity.user_id, User.deleted_at.is_(None)).first()
    if not user:
        raise AppException(
            status_code=401,
            field="identifier",
            code="INVALID_CREDENTIALS"
        )

    # Check banned status
    if user.status == "banned":
        raise AppException(
            status_code=403,
            field="account",
            code="ACCOUNT_LOCKED"
        )

    # Check 15-minute lock status
    if user.locked_until:
        if user.locked_until > now:
            raise AppException(
                status_code=403,
                field="account",
                code="ACCOUNT_LOCKED"
            )
        else:
            # Lock has expired, reset lock state
            user.locked_until = None
            user.status = "active"
            user.failed_login_count = 0
            db.commit()

    # Check password for accounts without password (e.g. Google OAuth only)
    if not user.password_hash:
        raise AppException(
            status_code=401,
            field="identifier",
            code="INVALID_CREDENTIALS"
        )

    # Verify password
    if not verify_password(data.password, user.password_hash):
        user.failed_login_count += 1
        if user.failed_login_count >= settings.MAX_FAILED_LOGIN_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=settings.ACCOUNT_LOCK_MINUTES)
            user.status = "locked"
            db.commit()
            raise AppException(
                status_code=403,
                field="account",
                code="ACCOUNT_LOCKED"
            )
        db.commit()
        raise AppException(
            status_code=401,
            field="identifier",
            code="INVALID_CREDENTIALS"
        )

    # Login successful: reset failed attempts and update last_login_at
    user.failed_login_count = 0
    user.locked_until = None
    user.status = "active"
    user.last_login_at = now
    db.commit()
    db.refresh(user)

    expires_seconds = (
        settings.ACCESS_TOKEN_EXPIRE_SECONDS_REMEMBER
        if data.remember_me
        else settings.ACCESS_TOKEN_EXPIRE_SECONDS_DEFAULT
    )
    token = create_access_token(subject=user.id, expires_seconds=expires_seconds)
    return (user, token, expires_seconds)
