import os
import sys
from unittest.mock import patch

# Ensure backend root is on path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database.session import SessionLocal
from app.models.user import User
from app.models.user_profile import UserProfile
from app.models.user_identity import UserIdentity

client = TestClient(app)

def cleanup(email: str, sub: str):
    db = SessionLocal()
    try:
        identities = db.query(UserIdentity).filter(
            UserIdentity.identifier.in_([email, sub])
        ).all()
        user_ids = {i.user_id for i in identities}
        if user_ids:
            db.query(User).filter(User.id.in_(user_ids)).delete(synchronize_session=False)
            db.commit()
    finally:
        db.close()

def test_google_auth_flow():
    mock_email = "google.test.user@gmail.com"
    mock_sub = "118239487293847293847"
    mock_name = "Google Test User"

    print(">>> 1. Cleaning old test data...")
    cleanup(mock_email, mock_sub)

    print("\n--- TEST 1: Invalid Token -> 400 GOOGLE_AUTH_FAILED ---")
    with patch("google.oauth2.id_token.verify_oauth2_token", side_effect=Exception("Invalid signature")):
        res = client.post("/api/v1/auth/google", json={"id_token": "fake_token", "remember_me": True})
        assert res.status_code == 400
        data = res.json()
        assert data["success"] is False
        assert data["errors"][0]["field"] == "form"
        assert data["errors"][0]["code"] == "GOOGLE_AUTH_FAILED"
        print("✓ Invalid token rejected with GOOGLE_AUTH_FAILED!")

    print("\n--- TEST 2: Email not verified -> 400 GOOGLE_AUTH_FAILED ---")
    with patch("google.oauth2.id_token.verify_oauth2_token", return_value={"sub": mock_sub, "email": mock_email, "email_verified": False}):
        res = client.post("/api/v1/auth/google", json={"id_token": "unverified_token", "remember_me": True})
        assert res.status_code == 400
        assert res.json()["errors"][0]["code"] == "GOOGLE_AUTH_FAILED"
        print("✓ Unverified email rejected with GOOGLE_AUTH_FAILED!")

    print("\n--- TEST 3: New Google User -> Create 3 tables (password_hash is NULL) ---")
    mock_info = {
        "sub": mock_sub,
        "email": mock_email,
        "name": mock_name,
        "email_verified": True,
    }
    with patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_info):
        res = client.post("/api/v1/auth/google", json={"id_token": "valid_token", "remember_me": True})
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        data = res.json()
        assert data["success"] is True
        assert data["user"]["full_name"] == mock_name
        assert data["user"]["email"] == mock_email
        assert "password" not in data["user"]
        assert "set-cookie" in res.headers
        assert "max-age=2592000" in res.headers["set-cookie"].lower()
        print("✓ New Google user created with 30-day cookie!")

        # Verify DB
        db = SessionLocal()
        user_id = data["user"]["id"]
        user_row = db.query(User).filter(User.id == user_id).first()
        assert user_row is not None
        assert user_row.password_hash is None, "Password hash must be NULL for Google user!"

        profile_row = db.query(UserProfile).filter(UserProfile.user_id == user_id).first()
        assert profile_row is not None and profile_row.full_name == mock_name

        identities = db.query(UserIdentity).filter(UserIdentity.user_id == user_id).all()
        assert len(identities) == 2
        providers = {i.provider: i.identifier for i in identities}
        assert providers["google"] == mock_sub, "Google identifier must store 'sub'!"
        assert providers["email"] == mock_email
        db.close()
        print("✓ Database verified: password_hash is NULL, Google sub stored properly!")

    print("\n--- TEST 4: Regular login on Google-created user -> 401 without crashing ---")
    res_normal = client.post("/api/v1/auth/login", json={"identifier": mock_email, "password": "AnyPassword123"})
    assert res_normal.status_code == 401
    assert res_normal.json()["errors"][0]["code"] == "INVALID_CREDENTIALS"
    print("✓ Regular login on user with NULL password returned 401 INVALID_CREDENTIALS cleanly!")

    print("\n--- TEST 5: Existing Google User signs in again ---")
    with patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_info):
        res_again = client.post("/api/v1/auth/google", json={"id_token": "valid_token", "remember_me": False})
        assert res_again.status_code == 200
        assert res_again.json()["user"]["id"] == user_id
        assert "max-age=86400" in res_again.headers["set-cookie"].lower()
        print("✓ Existing Google user signed in again (1-day cookie)!")

    print("\n--- TEST 6: Link Google to existing Email user ---")
    existing_email = "regular.existing@stuki.vn"
    new_sub = "999888777666555"
    cleanup(existing_email, new_sub)

    # Register regular email user
    client.post("/api/v1/auth/register", json={
        "full_name": "Regular User",
        "email": existing_email,
        "phone": "0912345678",
        "password": "Password123",
        "confirm_password": "Password123",
        "terms_accepted": True
    })

    # Now sign in with Google using that email
    mock_link_info = {
        "sub": new_sub,
        "email": existing_email,
        "name": "Regular User via Google",
        "email_verified": True
    }
    with patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_link_info):
        res_link = client.post("/api/v1/auth/google", json={"id_token": "link_token", "remember_me": True})
        assert res_link.status_code == 200
        linked_user_id = res_link.json()["user"]["id"]

        db = SessionLocal()
        linked_user = db.query(User).filter(User.id == linked_user_id).first()
        assert linked_user.password_hash is not None, "Original password hash preserved!"
        idents = db.query(UserIdentity).filter(UserIdentity.user_id == linked_user_id).all()
        # Should now have 3 identities: email, phone, and google!
        providers_linked = {i.provider: i.identifier for i in idents}
        assert "google" in providers_linked and providers_linked["google"] == new_sub
        assert "email" in providers_linked
        assert "phone" in providers_linked
        db.close()
        print("✓ Google identity successfully linked to existing email user!")

    print("\n--- TEST 7: Locked or banned user -> 403 ACCOUNT_LOCKED ---")
    db = SessionLocal()
    user_row = db.query(User).filter(User.id == user_id).first()
    user_row.status = "locked"
    db.commit()
    db.close()

    with patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_info):
        res_locked = client.post("/api/v1/auth/google", json={"id_token": "valid_token"})
        assert res_locked.status_code == 403
        assert res_locked.json()["errors"][0]["code"] == "ACCOUNT_LOCKED"
        print("✓ Locked account returns 403 ACCOUNT_LOCKED!")

    cleanup(mock_email, mock_sub)
    cleanup(existing_email, new_sub)
    print("\n==========================================")


def test_google_user_passwordless_setup_and_change():
    test_email = "google.nopass@stuki.vn"
    test_sub = "112233445566778"
    cleanup(test_email, test_sub)

    try:
        client = TestClient(app)
        mock_info = {
            "sub": test_sub,
            "email": test_email,
            "name": "Google NoPass",
            "email_verified": True,
        }
        with patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_info):
            res_login = client.post("/api/v1/auth/google", json={"id_token": "tok"})
            assert res_login.status_code == 200

        # Profile should report has_password=False
        res_me = client.get("/api/v1/users/me")
        assert res_me.status_code == 200
        assert res_me.json()["data"]["has_password"] is False

        # Set initial password WITHOUT current_password
        res_set = client.post(
            "/api/v1/users/me/password",
            headers={"Origin": "http://localhost:3000"},
            json={"current_password": None, "new_password": "NewPass123"},
        )
        assert res_set.status_code == 200

        # Profile now reports has_password=True
        res_me2 = client.get("/api/v1/users/me")
        assert res_me2.status_code == 200
        assert res_me2.json()["data"]["has_password"] is True

        # Subsequent change without current_password -> 400
        res_fail = client.post(
            "/api/v1/users/me/password",
            headers={"Origin": "http://localhost:3000"},
            json={"current_password": None, "new_password": "AnotherPass123"},
        )
        assert res_fail.status_code == 400

        # Subsequent change with valid current_password -> 200
        res_ok = client.post(
            "/api/v1/users/me/password",
            headers={"Origin": "http://localhost:3000"},
            json={"current_password": "NewPass123", "new_password": "UpdatedPass123"},
        )
        assert res_ok.status_code == 200
    finally:
        cleanup(test_email, test_sub)
    print("🎉 ALL 7 GOOGLE AUTH BACKEND TESTS PASSED!")
    print("==========================================")

if __name__ == "__main__":
    test_google_auth_flow()
