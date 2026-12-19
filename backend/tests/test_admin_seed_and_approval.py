import pytest

from app.core.security import verify_password
from app.models.user import AccountStatus, UserRole
from app.services.seed_admin import seed_admin_user


async def _login(client, email: str, password: str) -> str:
    res = await client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


@pytest.mark.asyncio
async def test_seed_admin_creates_active_admin_and_is_idempotent(db_session):
    admin, created = await seed_admin_user(
        db_session,
        email="admin@univ.edu",
        full_name="System Admin",
        password="AdminStrongPassword!1",
    )
    assert created is True
    assert admin.role == UserRole.ADMIN
    assert admin.status == AccountStatus.ACTIVE
    assert verify_password("AdminStrongPassword!1", admin.password_hash) is True

    # Running seed again updates nothing / returns created=False
    admin_again, created_again = await seed_admin_user(
        db_session,
        email="admin@univ.edu",
        full_name="System Admin",
        password="AdminStrongPassword!1",
    )
    assert created_again is False
    assert admin_again.id == admin.id


@pytest.mark.asyncio
async def test_non_admin_cannot_access_admin_endpoints(client, db_session):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "stud@univ.edu",
            "full_name": "Student One",
            "password": "Password123!",
            "role": "student",
            "roll_number": "CS-101",
            "department": "CSE",
            "year_of_study": 2,
        },
    )
    # Seed admin and approve student
    await seed_admin_user(db_session, "admin@univ.edu", "Admin", "AdminPass123!")
    admin_token = await _login(client, "admin@univ.edu", "AdminPass123!")
    users = (
        await client.get(
            "/api/v1/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
    ).json()
    stud_id = next(u["id"] for u in users if u["email"] == "stud@univ.edu")
    await client.patch(
        f"/api/v1/admin/users/{stud_id}/status",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"action": "approve"},
    )

    stud_token = await _login(client, "stud@univ.edu", "Password123!")
    res = await client.get(
        "/api/v1/admin/users",
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_admin_approves_rejects_and_suspends_accounts(client, db_session):
    await seed_admin_user(db_session, "admin@univ.edu", "Admin", "AdminPass123!")
    admin_token = await _login(client, "admin@univ.edu", "AdminPass123!")
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Register student and faculty
    s_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "s1@univ.edu",
            "full_name": "Sara Lee",
            "password": "Password123!",
            "role": "student",
            "roll_number": "CS-201",
            "department": "Computer Science",
            "year_of_study": 3,
        },
    )
    f_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "f1@univ.edu",
            "full_name": "Dr. Rao",
            "password": "Password123!",
            "role": "faculty",
            "employee_id": "EMP-201",
            "department": "Computer Science",
            "designation": "Professor",
        },
    )
    s_id = s_res.json()["id"]
    f_id = f_res.json()["id"]

    # Check stats
    stats = (await client.get("/api/v1/admin/stats", headers=headers)).json()
    assert stats["pending_approval"] == 2
    assert stats["active"] == 1

    # Approve student
    approve_res = await client.patch(
        f"/api/v1/admin/users/{s_id}/status",
        headers=headers,
        json={"action": "approve"},
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "active"
    assert approve_res.json()["verified_at"] is not None

    # Student can now login
    s_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "s1@univ.edu", "password": "Password123!"},
    )
    assert s_login.status_code == 200

    # Reject faculty with reason
    reject_res = await client.patch(
        f"/api/v1/admin/users/{f_id}/status",
        headers=headers,
        json={"action": "reject", "reason": "Invalid employee ID"},
    )
    assert reject_res.status_code == 200
    assert reject_res.json()["status"] == "rejected"
    assert reject_res.json()["rejection_reason"] == "Invalid employee ID"

    # Rejected faculty cannot login
    f_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "f1@univ.edu", "password": "Password123!"},
    )
    assert f_login.status_code == 403
    assert "Invalid employee ID" in f_login.json()["detail"]

    # Suspend student -> existing token rejected
    stud_token = s_login.json()["access_token"]
    sus_res = await client.patch(
        f"/api/v1/admin/users/{s_id}/status",
        headers=headers,
        json={"action": "suspend"},
    )
    assert sus_res.status_code == 200
    assert sus_res.json()["status"] == "suspended"

    me_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert me_res.status_code == 403
