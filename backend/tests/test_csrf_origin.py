import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import create_access_token
from app.database.session import SessionLocal
from app.models.address import UserAddress
from app.models.user import User


@pytest.fixture
def csrf_test_user():
    db = SessionLocal()
    u = User(role="customer", status="active")
    db.add(u)
    db.commit()
    db.refresh(u)
    token = create_access_token(u.id)
    try:
        yield {"user_id": u.id, "token": token}
    finally:
        db.query(UserAddress).filter(UserAddress.user_id == u.id).delete(
            synchronize_session=False
        )
        db.query(User).filter(User.id == u.id).delete(synchronize_session=False)
        db.commit()
        db.close()


def test_csrf_valid_origin_allowed(csrf_test_user):
    client = TestClient(app)
    client.cookies.set("access_token", csrf_test_user["token"])

    res = client.post(
        "/api/v1/addresses",
        headers={"Origin": "http://localhost:3000"},
        json={
            "recipient_name": "CSRF Valid",
            "phone": "0912345678",
            "address_line": "10 Phố Huế",
            "province_code": "01",
            "ward_code": "00004",
        },
    )
    assert res.status_code == 201, res.text
    addr_id = res.json()["id"]

    # Referer fallback when Origin is absent
    res_patch = client.patch(
        f"/api/v1/addresses/{addr_id}",
        headers={"Referer": "http://localhost:3000/profile"},
        json={"recipient_name": "CSRF Referer OK"},
    )
    assert res_patch.status_code == 200, res_patch.text


def test_csrf_foreign_origin_blocked(csrf_test_user):
    client = TestClient(app)
    client.cookies.set("access_token", csrf_test_user["token"])

    payload = {
        "recipient_name": "CSRF Evil",
        "phone": "0912345678",
        "address_line": "10 Phố Huế",
        "province_code": "01",
        "ward_code": "00004",
    }

    res_evil = client.post(
        "/api/v1/addresses",
        headers={"Origin": "https://evil.com"},
        json=payload,
    )
    assert res_evil.status_code == 403
    assert res_evil.json()["errors"][0]["code"] == "CSRF_ORIGIN_FORBIDDEN"

    # Subdomain / prefix spoofing must also fail exact match
    res_spoof = client.post(
        "/api/v1/addresses",
        headers={"Origin": "http://localhost:3000.evil.com"},
        json=payload,
    )
    assert res_spoof.status_code == 403


def test_csrf_missing_origin_and_referer_blocked_even_with_auth_header(csrf_test_user):
    client = TestClient(app)
    client.cookies.set("access_token", csrf_test_user["token"])

    payload = {
        "recipient_name": "CSRF Missing",
        "phone": "0912345678",
        "address_line": "10 Phố Huế",
        "province_code": "01",
        "ward_code": "00004",
    }

    # Missing both Origin and Referer -> 403
    res_missing = client.post("/api/v1/addresses", json=payload)
    assert res_missing.status_code == 403

    # Sending Authorization alongside access_token cookie MUST NOT bypass CSRF check
    res_bypass = client.post(
        "/api/v1/addresses",
        headers={"Authorization": f"Bearer {csrf_test_user['token']}"},
        json=payload,
    )
    assert res_bypass.status_code == 403

    # Pure Bearer request WITHOUT access_token cookie is NOT blocked by cookie CSRF
    bearer_client = TestClient(app)
    res_bearer = bearer_client.post(
        "/api/v1/addresses",
        headers={"Authorization": f"Bearer {csrf_test_user['token']}"},
        json=payload,
    )
    assert res_bearer.status_code == 201
