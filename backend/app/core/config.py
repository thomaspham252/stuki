from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings

DEV_DEFAULT_SECRET_KEY = "stuki-super-secret-key-change-in-production-2026-min-32-chars-long"
DEV_DEFAULT_ADMIN_API_KEY = "stuki_super_admin_secret_key_2026"


class Settings(BaseSettings):
    ENV: str = "development"
    PROJECT_NAME: str = "STUKI E-Commerce API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"

    DATABASE_URL: str = "sqlite:///./stuki.db"

    # JWT Security Settings
    SECRET_KEY: str = DEV_DEFAULT_SECRET_KEY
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
    ADMIN_API_KEY: str = DEV_DEFAULT_ADMIN_API_KEY
    PRODUCT_NEW_DAYS: int = 30

    # Shipping & Order Settings
    FREESHIP_THRESHOLD: int = 399000
    DEFAULT_SHIPPING_FEE: int = 30000
    GUEST_ORDER_COOKIE_NAME: str = "guest_order_token"
    GUEST_ORDER_COOKIE_MAX_AGE: int = 2592000  # 30 days

    # Guest Order Lookup Rate Limiting (in-memory per process)
    ORDER_LOOKUP_IP_MAX_ATTEMPTS: int = 30
    ORDER_LOOKUP_IP_WINDOW_SECONDS: int = 60
    ORDER_LOOKUP_ORDER_FAIL_MAX_ATTEMPTS: int = 5
    ORDER_LOOKUP_ORDER_FAIL_WINDOW_SECONDS: int = 300

    # SePay Settings (optional: leave all 4 empty to disable SePay and keep COD only)
    SEPAY_ORDER_EXPIRE_MINUTES: int = 15
    SEPAY_BANK_CODE: str = ""
    SEPAY_ACCOUNT_NUMBER: str = ""
    SEPAY_ACCOUNT_NAME: str = ""
    SEPAY_API_KEY: str = ""

    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_postgres_scheme(cls, v: str) -> str:
        if isinstance(v, str) and v.startswith("postgres://"):
            return "postgresql://" + v[len("postgres://"):]
        return v

    @property
    def is_sepay_enabled(self) -> bool:
        return all(
            bool((v or "").strip())
            for v in (
                self.SEPAY_BANK_CODE,
                self.SEPAY_ACCOUNT_NUMBER,
                self.SEPAY_ACCOUNT_NAME,
                self.SEPAY_API_KEY,
            )
        )

    class Config:
        env_file = ".env"
        case_sensitive = True


def validate_runtime_settings(cfg: Settings) -> None:
    sepay_fields = (
        cfg.SEPAY_BANK_CODE,
        cfg.SEPAY_ACCOUNT_NUMBER,
        cfg.SEPAY_ACCOUNT_NAME,
        cfg.SEPAY_API_KEY,
    )
    sepay_present = [bool((v or "").strip()) for v in sepay_fields]
    if any(sepay_present) and not all(sepay_present):
        raise RuntimeError(
            "Partial SePay configuration detected: set all 4 of SEPAY_BANK_CODE, "
            "SEPAY_ACCOUNT_NUMBER, SEPAY_ACCOUNT_NAME, SEPAY_API_KEY, or leave all 4 empty."
        )

    if (cfg.ENV or "").strip().lower() != "production":
        return

    errors: List[str] = []
    db_url = (cfg.DATABASE_URL or "").strip()
    if not db_url or db_url.startswith("sqlite"):
        errors.append("DATABASE_URL must be a PostgreSQL URL in production.")

    secret_key = (cfg.SECRET_KEY or "").strip()
    if not secret_key or len(secret_key) < 32 or secret_key == DEV_DEFAULT_SECRET_KEY:
        errors.append("SECRET_KEY must be set to a strong (>= 32 chars) non-default value in production.")

    admin_key = (cfg.ADMIN_API_KEY or "").strip()
    if not admin_key or admin_key == DEV_DEFAULT_ADMIN_API_KEY:
        errors.append("ADMIN_API_KEY must be set to a non-default value in production.")

    if not cfg.COOKIE_SECURE:
        errors.append("COOKIE_SECURE must be True in production.")

    origins = [o.strip().lower() for o in (cfg.CORS_ORIGINS or []) if o and o.strip()]
    if not origins or any("localhost" in o or "127.0.0.1" in o for o in origins):
        errors.append("CORS_ORIGINS must contain production origin(s) without localhost/127.0.0.1.")

    if errors:
        raise RuntimeError("Invalid production configuration: " + " | ".join(errors))


settings = Settings()
validate_runtime_settings(settings)
