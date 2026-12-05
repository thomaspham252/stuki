import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.core.config import Settings, validate_runtime_settings, settings
from app.main import app


def _valid_prod_settings(**overrides) -> Settings:
    base = dict(
        ENV="production",
        DATABASE_URL="postgresql://user:pass@ep-host.aws.neon.tech/neondb?sslmode=require",
        SECRET_KEY="a" * 40,
        ADMIN_API_KEY="prod-admin-secret-key-xyz",
        COOKIE_SECURE=True,
        COOKIE_SAMESITE="lax",
        CORS_ORIGINS=["https://stuki-demo.vercel.app"],
        SEPAY_BANK_CODE="",
        SEPAY_ACCOUNT_NUMBER="",
        SEPAY_ACCOUNT_NAME="",
        SEPAY_API_KEY="",
    )
    base.update(overrides)
    return Settings(**base)


def test_postgres_scheme_normalized():
    cfg = _valid_prod_settings(
        DATABASE_URL="postgres://user:pass@ep-host.aws.neon.tech/neondb?sslmode=require"
    )
    assert cfg.DATABASE_URL.startswith("postgresql://")
    validate_runtime_settings(cfg)


def test_production_rejects_missing_or_default_secrets():
    with pytest.raises(RuntimeError):
        validate_runtime_settings(_valid_prod_settings(DATABASE_URL="sqlite:///./stuki.db"))

    with pytest.raises(RuntimeError):
        validate_runtime_settings(_valid_prod_settings(SECRET_KEY="short"))

    with pytest.raises(RuntimeError):
        validate_runtime_settings(
            _valid_prod_settings(
                SECRET_KEY="stuki-super-secret-key-change-in-production-2026-min-32-chars-long"
            )
        )

    with pytest.raises(RuntimeError):
        validate_runtime_settings(
            _valid_prod_settings(ADMIN_API_KEY="stuki_super_admin_secret_key_2026")
        )

    with pytest.raises(RuntimeError):
        validate_runtime_settings(_valid_prod_settings(COOKIE_SECURE=False))

    with pytest.raises(RuntimeError):
        validate_runtime_settings(
            _valid_prod_settings(CORS_ORIGINS=["http://localhost:3000"])
        )


def test_partial_sepay_config_rejected():
    cfg = _valid_prod_settings(SEPAY_BANK_CODE="BIDV", SEPAY_ACCOUNT_NUMBER="")
    with pytest.raises(RuntimeError):
        validate_runtime_settings(cfg)


def test_sepay_disabled_when_all_empty_and_shipping_config_reflects_it(monkeypatch):
    monkeypatch.setattr(settings, "SEPAY_BANK_CODE", "")
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NUMBER", "")
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NAME", "")
    monkeypatch.setattr(settings, "SEPAY_API_KEY", "")
    assert settings.is_sepay_enabled is False

    client = TestClient(app)
    res = client.get("/api/v1/orders/shipping-config")
    assert res.status_code == 200
    assert res.json()["sepay_enabled"] is False

    order_res = client.post(
        "/api/v1/orders",
        headers={"Origin": "http://localhost:3000"},
        json={
            "recipient_name": "Khách Test",
            "phone": "0912345678",
            "address_line": "123 Lê Lợi",
            "province_code": "01",
            "ward_code": "00004",
            "payment_method": "sepay",
        },
    )
    assert order_res.status_code == 400
    assert order_res.json()["errors"][0]["code"] == "PAYMENT_METHOD_UNAVAILABLE"
