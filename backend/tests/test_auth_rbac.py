import pytest
from sqlalchemy import select

from app.models.user import AccountStatus, User


@pytest.mark.asyncio
async def test_student_registration_creates_pending_account(client):
    payload = {
        "email": "alice@univ.edu",
        "full_name": "Alice Johnson",
        "password": "Password123!",
        "role": "student",
        "roll_number": "CS2026-001",
        "department": "Computer Science",
        "year_of_study": 3,
    }
    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "alice@univ.edu"
    assert data["role"] == "student"
    assert data["status"] == "pending_approval"
    assert "password" not in data


@pytest.mark.asyncio
async def test_faculty_registration_creates_pending_account(client):
    payload = {
        "email": "prof.bob@univ.edu",
        "full_name": "Dr. Bob Smith",
        "password": "Password123!",
        "role": "faculty",
        "employee_id": "FAC-101",
        "department": "Computer Science",
        "designation": "Associate Professor",
        "specialization": "Machine Learning",
    }
    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 201
    data = res.json()
    assert data["role"] == "faculty"
    assert data["status"] == "pending_approval"


@pytest.mark.asyncio
async def test_cannot_self_register_as_admin(client):
    payload = {
        "email": "hacker@univ.edu",
        "full_name": "Evil Admin",
        "password": "Password123!",
        "role": "admin",
    }
    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_duplicate_email_returns_conflict(client):
    payload = {
        "email": "dup@univ.edu",
        "full_name": "First User",
        "password": "Password123!",
        "role": "student",
        "roll_number": "CS2026-010",
        "department": "CSE",
        "year_of_study": 2,
    }
    r1 = await client.post("/api/v1/auth/register", json=payload)
    assert r1.status_code == 201

    payload["roll_number"] = "CS2026-011"
    r2 = await client.post("/api/v1/auth/register", json=payload)
    assert r2.status_code == 409


@pytest.mark.asyncio
async def test_pending_user_cannot_login_until_activated(client, db_session):
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "pending@univ.edu",
            "full_name": "Pending Student",
            "password": "Password123!",
            "role": "student",
            "roll_number": "CS2026-099",
            "department": "Computer Science",
            "year_of_study": 1,
        },
    )

    # Blocked while pending_approval
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "pending@univ.edu", "password": "Password123!"},
    )
    assert login_res.status_code == 403
    assert "pending" in login_res.json()["detail"].lower()

    # Simulate admin activation
    result = await db_session.execute(select(User).where(User.email == "pending@univ.edu"))
    user = result.scalar_one()
    user.status = AccountStatus.ACTIVE
    await db_session.commit()

    # Login now succeeds
    active_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "pending@univ.edu", "password": "Password123!"},
    )
    assert active_res.status_code == 200
    token = active_res.json()["access_token"]
    assert active_res.json()["user"]["status"] == "active"

    # /me returns authenticated user
    me_res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "pending@univ.edu"


@pytest.mark.asyncio
async def test_login_invalid_credentials_returns_401(client):
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@univ.edu", "password": "WrongPassword!"},
    )
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_me_requires_auth(client):
    res = await client.get("/api/v1/auth/me")
    assert res.status_code == 401
