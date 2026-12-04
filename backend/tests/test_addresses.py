import os
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import create_access_token
from app.database.session import SessionLocal
from app.models.address import UserAddress
from app.models.user import User


@pytest.fixture
def two_test_users():
    db = SessionLocal()
    u1 = User(role="customer", status="active")
    u2 = User(role="customer", status="active")
    db.add_all([u1, u2])
    db.commit()
    db.refresh(u1)
    db.refresh(u2)

    t1 = create_access_token(u1.id)
    t2 = create_access_token(u2.id)

    try:
        yield {
            "u1_id": u1.id,
            "u2_id": u2.id,
            "t1": t1,
            "t2": t2,
        }
    finally:
        db.query(UserAddress).filter(UserAddress.user_id.in_([u1.id, u2.id])).delete(
            synchronize_session=False
        )
        db.query(User).filter(User.id.in_([u1.id, u2.id])).delete(
            synchronize_session=False
        )
        db.commit()
        db.close()


def test_public_locations_endpoints():
    client = TestClient(app)

    res_p = client.get("/api/v1/locations/provinces")
    assert res_p.status_code == 200, res_p.text
    provinces = res_p.json()
    assert len(provinces) == 34
    assert isinstance(provinces[0]["code"], str)

    bn = next((p for p in provinces if p["code"] == "24"), None)
    assert bn is not None
    assert bn["full_name"] == "Thành phố Bắc Ninh"

    # Wards for Ha Noi ('01')
    res_w = client.get("/api/v1/locations/provinces/01/wards")
    assert res_w.status_code == 200, res_w.text
    wards = res_w.json()
    assert len(wards) > 0
    assert any(w["code"] == "00004" for w in wards)

    # Non-existent province -> 404
    res_404 = client.get("/api/v1/locations/provinces/999/wards")
    assert res_404.status_code == 404


def test_addresses_require_auth():
    client = TestClient(app)
    assert client.get("/api/v1/addresses").status_code == 401
    assert client.post("/api/v1/addresses", json={}).status_code == 401
    assert client.patch("/api/v1/addresses/1", json={}).status_code == 401
    assert client.delete("/api/v1/addresses/1").status_code == 401


def test_address_validation_and_province_ward_pair(two_test_users):
    client = TestClient(app)
    headers = {"Authorization": f"Bearer {two_test_users['t1']}"}

    # Client cannot send user_id (extra="forbid")
    res_extra = client.post(
        "/api/v1/addresses",
        headers=headers,
        json={
            "user_id": 999999,
            "recipient_name": "Nguyễn Văn A",
            "phone": "0987654321",
            "address_line": "123 Đường Láng",
            "province_code": "01",
            "ward_code": "00004",
        },
    )
    assert res_extra.status_code == 400

    # Invalid phone / empty recipient_name
    res_bad_phone = client.post(
        "/api/v1/addresses",
        headers=headers,
        json={
            "recipient_name": "   ",
            "phone": "12345",
            "address_line": "123 Đường Láng",
            "province_code": "01",
            "ward_code": "00004",
        },
    )
    assert res_bad_phone.status_code == 400

    # Wrong ward_code for province_code ('00004' belongs to '01', not '24')
    res_mismatch = client.post(
        "/api/v1/addresses",
        headers=headers,
        json={
            "recipient_name": "Nguyễn Văn A",
            "phone": "+84987654321",
            "address_line": "123 Đường Láng",
            "province_code": "24",
            "ward_code": "00004",
        },
    )
    assert res_mismatch.status_code == 400
    assert res_mismatch.json()["errors"][0]["code"] == "WARD_NOT_IN_PROVINCE"

    # Valid creation
    res_ok = client.post(
        "/api/v1/addresses",
        headers=headers,
        json={
            "recipient_name": "Nguyễn Văn A",
            "phone": "+84987654321",
            "address_line": "123 Đường Láng",
            "province_code": "01",
            "ward_code": "00004",
        },
    )
    assert res_ok.status_code == 201, res_ok.text
    addr = res_ok.json()
    assert addr["phone"] == "0987654321"
    assert addr["is_default"] is True  # first address auto-default

    # PATCH changing only province_code without changing ward_code -> 400 WARD_NOT_IN_PROVINCE
    res_patch_mismatch = client.patch(
        f"/api/v1/addresses/{addr['id']}",
        headers=headers,
        json={"province_code": "24"},
    )
    assert res_patch_mismatch.status_code == 400
    assert res_patch_mismatch.json()["errors"][0]["code"] == "WARD_NOT_IN_PROVINCE"


def test_other_user_address_returns_404(two_test_users):
    client = TestClient(app)
    h1 = {"Authorization": f"Bearer {two_test_users['t1']}"}
    h2 = {"Authorization": f"Bearer {two_test_users['t2']}"}

    res1 = client.post(
        "/api/v1/addresses",
        headers=h1,
        json={
            "recipient_name": "User One",
            "phone": "0912345678",
            "address_line": "10 Phố Huế",
            "province_code": "01",
            "ward_code": "00004",
        },
    )
    assert res1.status_code == 201
    addr_id = res1.json()["id"]

    # User 2 tries PATCH & DELETE on User 1's address -> 404
    assert client.patch(
        f"/api/v1/addresses/{addr_id}",
        headers=h2,
        json={"recipient_name": "Hacked"},
    ).status_code == 404
    assert client.delete(f"/api/v1/addresses/{addr_id}", headers=h2).status_code == 404


def test_concurrent_set_default_no_500_and_delete_default_promotion(two_test_users):
    client = TestClient(app)
    h1 = {"Authorization": f"Bearer {two_test_users['t1']}"}

    # Create 2 addresses
    a1 = client.post(
        "/api/v1/addresses",
        headers=h1,
        json={
            "recipient_name": "Addr 1",
            "phone": "0912345671",
            "address_line": "Số 1",
            "province_code": "01",
            "ward_code": "00004",
            "is_default": True,
        },
    ).json()

    time.sleep(0.02)
    a2 = client.post(
        "/api/v1/addresses",
        headers=h1,
        json={
            "recipient_name": "Addr 2",
            "phone": "0912345672",
            "address_line": "Số 2",
            "province_code": "01",
            "ward_code": "00004",
            "is_default": False,
        },
    ).json()

    # Concurrent PATCH setting a1 and a2 as default simultaneously
    def set_def(addr_id: int):
        c = TestClient(app)
        return c.patch(
            f"/api/v1/addresses/{addr_id}",
            headers=h1,
            json={"is_default": True},
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        r1, r2 = pool.submit(set_def, a1["id"]).result(), pool.submit(set_def, a2["id"]).result()

    assert r1.status_code == 200, r1.text
    assert r2.status_code == 200, r2.text

    listed = client.get("/api/v1/addresses", headers=h1).json()
    defaults = [x for x in listed if x["is_default"]]
    assert len(defaults) == 1

    # Delete the current default address -> remaining address must automatically become default
    current_default_id = defaults[0]["id"]
    other_id = [x["id"] for x in listed if x["id"] != current_default_id][0]

    del_res = client.delete(f"/api/v1/addresses/{current_default_id}", headers=h1)
    assert del_res.status_code == 204

    after_del = client.get("/api/v1/addresses", headers=h1).json()
    assert len(after_del) == 1
    assert after_del[0]["id"] == other_id
    assert after_del[0]["is_default"] is True
