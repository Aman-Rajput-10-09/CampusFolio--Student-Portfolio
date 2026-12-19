import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models.user import AccountStatus, User, UserRole


async def _register_active(client: AsyncClient, db_session: AsyncSession, payload: dict) -> dict[str, str]:
    reg = await client.post("/api/v1/auth/register", json=payload)
    assert reg.status_code == 201, reg.text
    uid = reg.json()["id"]
    u = (await db_session.execute(select(User).where(User.id == uid))).scalar_one()
    u.status = AccountStatus.ACTIVE
    await db_session.commit()

    login = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert login.status_code == 200, login.text
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


@pytest.mark.asyncio
async def test_all_roles_can_choose_and_reset_avatar(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    admin = User(
        email="avatar.admin@univ.edu",
        full_name="Avatar Admin",
        password_hash=hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
        status=AccountStatus.ACTIVE,
    )
    db_session.add(admin)
    await db_session.commit()
    admin_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "avatar.admin@univ.edu", "password": "AdminPass123!"},
    )
    assert admin_login.status_code == 200
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    student_headers = await _register_active(
        client,
        db_session,
        {
            "email": "avatar.student@univ.edu",
            "full_name": "Avatar Student",
            "password": "Password123!",
            "role": "student",
            "department": "Information Technology",
            "roll_number": "IT-AV-01",
            "year_of_study": 3,
        },
    )
    faculty_headers = await _register_active(
        client,
        db_session,
        {
            "email": "avatar.faculty@univ.edu",
            "full_name": "Avatar Faculty",
            "password": "Password123!",
            "role": "faculty",
            "department": "Information Technology",
            "employee_id": "EMP-AV-01",
        },
    )

    # Reject unsafe URL scheme
    bad = await client.patch(
        "/api/v1/auth/me/avatar",
        json={"avatar_url": "javascript:alert(1)"},
        headers=student_headers,
    )
    assert bad.status_code == 400

    # Student chooses preset avatar -> reflected on portfolio and auth/me
    st_res = await client.patch(
        "/api/v1/auth/me/avatar",
        json={"avatar_url": "/assets/portraits/aarav.svg"},
        headers=student_headers,
    )
    assert st_res.status_code == 200
    assert st_res.json()["avatar_url"] == "/assets/portraits/aarav.svg"
    portfolio = await client.get("/api/v1/students/me/portfolio", headers=student_headers)
    assert portfolio.json()["avatar_url"] == "/assets/portraits/aarav.svg"

    # Faculty chooses preset avatar -> reflected on campus viewer
    fac_res = await client.patch(
        "/api/v1/auth/me/avatar",
        json={"avatar_url": "/assets/portraits/meera.svg"},
        headers=faculty_headers,
    )
    assert fac_res.status_code == 200
    assert fac_res.json()["avatar_url"] == "/assets/portraits/meera.svg"
    feed = await client.get("/api/v1/campus/feed", headers=faculty_headers)
    assert feed.status_code == 200
    assert feed.json()["viewer"]["avatar_url"] == "/assets/portraits/meera.svg"

    # Admin chooses preset avatar -> reflected on campus viewer & admin list
    adm_res = await client.patch(
        "/api/v1/auth/me/avatar",
        json={"avatar_url": "/assets/portraits/vikram.svg"},
        headers=admin_headers,
    )
    assert adm_res.status_code == 200
    assert adm_res.json()["avatar_url"] == "/assets/portraits/vikram.svg"
    adm_feed = await client.get("/api/v1/campus/feed", headers=admin_headers)
    assert adm_feed.json()["viewer"]["avatar_url"] == "/assets/portraits/vikram.svg"

    # Reset avatar to null
    reset_res = await client.patch(
        "/api/v1/auth/me/avatar",
        json={"avatar_url": None},
        headers=admin_headers,
    )
    assert reset_res.status_code == 200
    assert reset_res.json()["avatar_url"] is None
