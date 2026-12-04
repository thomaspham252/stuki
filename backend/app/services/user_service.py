from datetime import datetime, date
from typing import Optional
from sqlalchemy.orm import Session
from app.core.normalizers import (
    normalize_email,
    normalize_phone,
    is_valid_email,
    is_valid_phone,
)
from app.core.security import hash_password, verify_password
from app.models.user import User
from app.models.user_profile import UserProfile
from app.models.user_identity import UserIdentity
from app.schemas.user import UserProfileDetail, UpdateProfileRequest, ChangePasswordRequest
from app.schemas.error import AppException


def get_profile(db: Session, current_user: User) -> UserProfileDetail:
    """Retrieve current user profile data."""
    email_val = None
    phone_val = None
    for ident in current_user.identities:
        if ident.provider == "email":
            email_val = ident.identifier
        elif ident.provider == "phone":
            phone_val = ident.identifier

    profile = current_user.profile
    full_name = profile.full_name if profile else ""
    gender = profile.gender if profile else None
    dob = profile.date_of_birth.isoformat() if (profile and profile.date_of_birth) else None
    marketing_opt_in = profile.marketing_opt_in if profile else False

    return UserProfileDetail(
        id=current_user.id,
        full_name=full_name,
        phone=phone_val,
        email=email_val,
        gender=gender,
        date_of_birth=dob,
        role=current_user.role,
        status=current_user.status,
        marketing_opt_in=marketing_opt_in,
        has_password=bool(current_user.password_hash),
    )


def update_profile(
    db: Session,
    current_user: User,
    data: UpdateProfileRequest
) -> UserProfileDetail:
    """
    Update profile data (full_name, phone, email, gender, date_of_birth)
    with format validation and uniqueness check across other users.
    """
    profile = current_user.profile
    if not profile:
        profile = UserProfile(user_id=current_user.id, full_name="")
        db.add(profile)
        db.flush()

    # 1. Update Full Name
    if data.full_name is not None:
        trimmed_name = data.full_name.strip()
        if not trimmed_name:
            raise AppException(status_code=400, field="full_name", code="REQUIRED")
        profile.full_name = trimmed_name

    # 2. Update Gender
    if data.gender is not None:
        if data.gender not in ["Nam", "Nữ", "Khác"]:
            raise AppException(status_code=400, field="gender", code="INVALID_FORMAT")
        profile.gender = data.gender

    # 3. Update Date of Birth
    if data.date_of_birth is not None:
        if data.date_of_birth.strip() == "":
            profile.date_of_birth = None
        else:
            try:
                # Support YYYY-MM-DD or DD/MM/YYYY
                dob_str = data.date_of_birth.strip()
                if "/" in dob_str:
                    parts = dob_str.split("/")
                    parsed_dob = date(int(parts[2]), int(parts[1]), int(parts[0]))
                else:
                    parsed_dob = date.fromisoformat(dob_str)
                profile.date_of_birth = parsed_dob
            except Exception:
                raise AppException(status_code=400, field="date_of_birth", code="INVALID_FORMAT")

    # 4. Update Email
    if data.email is not None:
        norm_email = normalize_email(data.email)
        if not is_valid_email(norm_email):
            raise AppException(status_code=400, field="email", code="INVALID_FORMAT")

        # Check uniqueness against other users
        conflict = db.query(UserIdentity).filter(
            UserIdentity.provider == "email",
            UserIdentity.identifier == norm_email,
            UserIdentity.user_id != current_user.id
        ).first()
        if conflict:
            raise AppException(status_code=400, field="email", code="ALREADY_EXISTS")

        # Update or create identity
        email_ident = db.query(UserIdentity).filter(
            UserIdentity.provider == "email",
            UserIdentity.user_id == current_user.id
        ).first()
        if email_ident:
            email_ident.identifier = norm_email
        else:
            email_ident = UserIdentity(
                user_id=current_user.id,
                provider="email",
                identifier=norm_email
            )
            db.add(email_ident)

    # 5. Update Phone
    if data.phone is not None:
        norm_phone = normalize_phone(data.phone)
        if not is_valid_phone(norm_phone):
            raise AppException(status_code=400, field="phone", code="INVALID_FORMAT")

        # Check uniqueness against other users
        conflict = db.query(UserIdentity).filter(
            UserIdentity.provider == "phone",
            UserIdentity.identifier == norm_phone,
            UserIdentity.user_id != current_user.id
        ).first()
        if conflict:
            raise AppException(status_code=400, field="phone", code="ALREADY_EXISTS")

        # Update or create identity
        phone_ident = db.query(UserIdentity).filter(
            UserIdentity.provider == "phone",
            UserIdentity.user_id == current_user.id
        ).first()
        if phone_ident:
            phone_ident.identifier = norm_phone
        else:
            phone_ident = UserIdentity(
                user_id=current_user.id,
                provider="phone",
                identifier=norm_phone
            )
            db.add(phone_ident)

    db.commit()
    db.refresh(current_user)
    db.refresh(profile)

    return get_profile(db, current_user)


def change_user_password(
    db: Session,
    current_user: User,
    data: ChangePasswordRequest,
) -> None:
    """
    Set initial password (when user signed up via Google and password_hash is None)
    or change existing password after verifying current_password.
    """
    if current_user.password_hash:
        if not data.current_password:
            raise AppException(
                status_code=400,
                field="current_password",
                code="CURRENT_PASSWORD_REQUIRED",
            )
        if not verify_password(data.current_password, current_user.password_hash):
            raise AppException(
                status_code=400,
                field="current_password",
                code="INVALID_CURRENT_PASSWORD",
            )

    current_user.password_hash = hash_password(data.new_password)
    db.commit()
