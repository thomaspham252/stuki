from typing import List
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "STUKI E-Commerce API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"

    DATABASE_URL: str = "sqlite:///./stuki.db"

    # JWT Security Settings
    SECRET_KEY: str = "stuki-super-secret-key-change-in-production-2026-min-32-chars-long"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_SECONDS_DEFAULT: int = 86400        # 1 day (remember_me = False)
    ACCESS_TOKEN_EXPIRE_SECONDS_REMEMBER: int = 2592000     # 30 days (remember_me = True)

    # Brute-force Lock Settings
    MAX_FAILED_LOGIN_ATTEMPTS: int = 5
    ACCOUNT_LOCK_MINUTES: int = 15

    # Google OAuth Settings
    GOOGLE_CLIENT_ID: str = ""

    # Cookie Settings
    AUTH_COOKIE_NAME: str = "access_token"
    COOKIE_SECURE: bool = False  # Set to True in HTTPS production
    COOKIE_SAMESITE: str = "lax"

    # Admin & Product Settings
    ADMIN_API_KEY: str = "stuki_super_admin_secret_key_2026"
    PRODUCT_NEW_DAYS: int = 30

    # Shipping & Order Settings
    FREESHIP_THRESHOLD: int = 399000
    DEFAULT_SHIPPING_FEE: int = 30000
    GUEST_ORDER_COOKIE_NAME: str = "guest_order_token"
    GUEST_ORDER_COOKIE_MAX_AGE: int = 2592000  # 30 days

    # SePay Settings (configure secrets in .env)
    SEPAY_ORDER_EXPIRE_MINUTES: int = 15
    SEPAY_BANK_CODE: str = ""
    SEPAY_ACCOUNT_NUMBER: str = ""
    SEPAY_ACCOUNT_NAME: str = ""
    SEPAY_API_KEY: str = ""

    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
