import re
from typing import Optional, Tuple


EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
PHONE_NORM_REGEX = re.compile(r"^\+84\d{9}$")


def normalize_email(email: str) -> str:
    """Strip whitespace and lowercase email."""
    if not email:
        return ""
    return email.strip().lower()


def is_valid_email(email: str) -> bool:
    """Validate email format."""
    normalized = normalize_email(email)
    return bool(EMAIL_REGEX.match(normalized))


def normalize_phone(phone: str) -> str:
    """
    Normalize Vietnamese phone number to E.164 (+84... format).
    Removes whitespace, dots, hyphens, brackets.
    Converts leading 0 or 84 to +84.
    """
    if not phone:
        return ""
    cleaned = re.sub(r"[\s\.\-\(\)]", "", phone.strip())
    
    if cleaned.startswith("+84"):
        return cleaned
    elif cleaned.startswith("84"):
        return f"+{cleaned}"
    elif cleaned.startswith("0"):
        return f"+84{cleaned[1:]}"
    else:
        return f"+84{cleaned}"


def is_valid_phone(phone: str) -> bool:
    """Validate normalized Vietnamese phone number (must be +84 followed by 9 digits)."""
    normalized = normalize_phone(phone)
    return bool(PHONE_NORM_REGEX.match(normalized))


def detect_identifier_type(identifier: str) -> Tuple[str, str]:
    """
    Detect whether identifier is email or phone.
    Returns (provider, normalized_identifier).
    """
    clean_id = identifier.strip()
    if "@" in clean_id:
        norm = normalize_email(clean_id)
        return ("email", norm)
    else:
        norm = normalize_phone(clean_id)
        return ("phone", norm)
