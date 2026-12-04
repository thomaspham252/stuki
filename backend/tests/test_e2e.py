import os
import sys
from datetime import datetime, timezone

# Ensure backend root is on path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database.session import SessionLocal
from app.models.user import User
from app.models.user_profile import UserProfile
from app.models.user_identity import UserIdentity

client = TestClient(app)

def cleanup_test_data(email: str, phone: str):
    db = SessionLocal()
    try:
        identities = db.query(UserIdentity).filter(
            UserIdentity.identifier.in_([email, phone])
        ).all()
        user_ids = {i.user_id for i in identities}
        if user_ids:
            db.query(User).filter(User.id.in_(user_ids)).delete(synchronize_session=False)
            db.commit()
    finally:
        db.close()

def run_all_tests():
    test_email = "test.stuki@example.com"
    test_phone = "+84967999888"
    raw_phone = "0967999888"
    test_password = "Password123"

    print(">>> Cleaning previous test data...")
    cleanup_test_data(test_email, test_phone)

    print("\n--- TEST 1: Registration (US1 - 3-Table Transaction & Auto-Login) ---")
    reg_payload = {
        "full_name": "Nguyễn Văn Test",
        "phone": raw_phone,
        "email": test_email,
        "password": test_password,
        "confirm_password": test_password,
        "terms_accepted": True,
        "marketing_opt_in": True,
    }
    res = client.post("/api/v1/auth/register", json=reg_payload)
    assert res.status_code == 201, f"Expected 201, got {res.status_code}: {res.text}"
    data = res.json()
    assert data["success"] is True
    assert data["user"]["full_name"] == "Nguyễn Văn Test"
    assert data["user"]["email"] == test_email
    assert data["user"]["phone"] == test_phone
    assert "password" not in data["user"], "CRITICAL: Password exposed in response!"
    assert "password_hash" not in data["user"], "CRITICAL: Password hash exposed in response!"

    cookie_header = res.headers.get("set-cookie")
    assert cookie_header and "access_token=" in cookie_header, "Missing access_token cookie!"
    assert "HttpOnly" in cookie_header or "httponly" in cookie_header
    print("✓ Registration API passed!")

    # Verify 3 tables in DB
    db = SessionLocal()
    user_id = data["user"]["id"]
    user_row = db.query(User).filter(User.id == user_id).first()
    profile_row = db.query(UserProfile).filter(UserProfile.user_id == user_id).first()
    identities = db.query(UserIdentity).filter(UserIdentity.user_id == user_id).all()
    db.close()

    assert user_row is not None, "users record missing!"
    assert profile_row is not None and profile_row.full_name == "Nguyễn Văn Test", "user_profiles record missing!"
    assert len(identities) == 2, f"Expected 2 identities, got {len(identities)}"
    print("✓ 3 DB Tables verified (users, user_profiles, user_identities)!")

    print("\n--- TEST 2: Registration Validation Errors ---")
    # Duplicate email
    res_dup = client.post("/api/v1/auth/register", json=reg_payload)
    assert res_dup.status_code == 400
    dup_err = res_dup.json()
    assert dup_err["errors"][0]["code"] == "ALREADY_EXISTS"
    print("✓ Duplicate registration rejected with ALREADY_EXISTS!")

    # Terms not accepted
    payload_no_terms = dict(reg_payload, email="other@example.com", phone="0911222333", terms_accepted=False)
    res_no_terms = client.post("/api/v1/auth/register", json=payload_no_terms)
    assert res_no_terms.status_code == 400
    assert res_no_terms.json()["errors"][0]["code"] == "TERMS_REQUIRED"
    print("✓ Terms required rejected with TERMS_REQUIRED!")

    # Password mismatch
    payload_mismatch = dict(reg_payload, email="other@example.com", phone="0911222333", confirm_password="DifferentPassword123")
    res_mismatch = client.post("/api/v1/auth/register", json=payload_mismatch)
    assert res_mismatch.status_code == 400
    assert res_mismatch.json()["errors"][0]["code"] == "PASSWORD_MISMATCH"
    print("✓ Password mismatch rejected with PASSWORD_MISMATCH!")

    # Password too short
    payload_short = dict(reg_payload, email="other@example.com", phone="0911222333", password="123", confirm_password="123")
    res_short = client.post("/api/v1/auth/register", json=payload_short)
    assert res_short.status_code == 400
    assert res_short.json()["errors"][0]["code"] == "PASSWORD_TOO_SHORT"
    print("✓ Password too short rejected with PASSWORD_TOO_SHORT!")

    print("\n--- TEST 3: Login via Email and Phone (US2) ---")
    # 3.1 Login via Email (remember_me=False -> 1 day)
    res_login_email = client.post("/api/v1/auth/login", json={
        "identifier": test_email,
        "password": test_password,
        "remember_me": False
    })
    assert res_login_email.status_code == 200
    assert "max-age=86400" in res_login_email.headers["set-cookie"].lower()
    print("✓ Login with Email succeeded (1-day cookie)!")

    # 3.2 Login via Phone (remember_me=True -> 30 days)
    res_login_phone = client.post("/api/v1/auth/login", json={
        "identifier": raw_phone,
        "password": test_password,
        "remember_me": True
    })
    assert res_login_phone.status_code == 200
    assert "max-age=2592000" in res_login_phone.headers["set-cookie"].lower()
    print("✓ Login with Phone succeeded (30-day cookie)!")

    print("\n--- TEST 4: Brute-Force Lock (5 Attempts -> 15 min lock) ---")
    # Create temporary user for brute force test
    bf_email = "brute.force@example.com"
    bf_phone = "0988777666"
    cleanup_test_data(bf_email, "+84988777666")
    client.post("/api/v1/auth/register", json={
        "full_name": "BF User",
        "email": bf_email,
        "phone": bf_phone,
        "password": test_password,
        "confirm_password": test_password,
        "terms_accepted": True
    })

    for attempt in range(1, 5):
        r = client.post("/api/v1/auth/login", json={"identifier": bf_email, "password": "WrongPassword"})
        assert r.status_code == 401
        assert r.json()["errors"][0]["code"] == "INVALID_CREDENTIALS"
    print("✓ 4 wrong password attempts returned 401 INVALID_CREDENTIALS")

    # 5th attempt must lock account
    r5 = client.post("/api/v1/auth/login", json={"identifier": bf_email, "password": "WrongPassword"})
    assert r5.status_code == 403
    assert r5.json()["errors"][0]["code"] == "ACCOUNT_LOCKED"
    print("✓ 5th attempt triggered 403 ACCOUNT_LOCKED!")

    # Even with correct password, account remains locked
    r_locked = client.post("/api/v1/auth/login", json={"identifier": bf_email, "password": test_password})
    assert r_locked.status_code == 403
    assert r_locked.json()["errors"][0]["code"] == "ACCOUNT_LOCKED"
    print("✓ Subsequent login attempt blocked with ACCOUNT_LOCKED!")

    cleanup_test_data(bf_email, "+84988777666")

    print("\n--- TEST 5: Profile View & Update (US3) ---")
    # Use cookie from successful login
    token_cookie = res_login_phone.cookies.get("access_token")
    client.cookies.set("access_token", token_cookie)

    # 5.1 GET /me
    res_me = client.get("/api/v1/users/me")
    assert res_me.status_code == 200
    me_data = res_me.json()
    assert me_data["success"] is True
    assert me_data["data"]["email"] == test_email
    assert "password" not in me_data["data"], "Password leak in profile!"
    print("✓ GET /api/v1/users/me returned profile without password field!")

    # 5.2 PATCH /me
    res_update = client.patch("/api/v1/users/me", json={
        "full_name": "Nguyễn Văn A (Updated)",
        "gender": "Nam",
        "date_of_birth": "1995-12-25"
    })
    assert res_update.status_code == 200
    updated_data = res_update.json()
    assert updated_data["data"]["full_name"] == "Nguyễn Văn A (Updated)"
    assert updated_data["data"]["gender"] == "Nam"
    assert updated_data["data"]["date_of_birth"] == "1995-12-25"
    print("✓ PATCH /api/v1/users/me successfully updated profile in database!")

    print("\n--- TEST 6: Logout (US4) ---")
    res_logout = client.post("/api/v1/auth/logout")
    assert res_logout.status_code == 200
    logout_cookie = res_logout.headers.get("set-cookie")
    assert "max-age=0" in logout_cookie.lower()
    print("✓ POST /api/v1/auth/logout cleared auth cookie (max-age=0)!")

    # Cleanup
    cleanup_test_data(test_email, test_phone)
    print("\n==========================================")
    print("🎉 ALL 6 VERIFICATION SCENARIOS PASSED 100%!")
    print("==========================================")

if __name__ == "__main__":
    run_all_tests()
