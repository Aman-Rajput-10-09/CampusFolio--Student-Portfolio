import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import AccountStatus, User
from app.services.notification_service import broker


async def _register_active(client: AsyncClient, db_session: AsyncSession, payload: dict) -> tuple[str, dict[str, str]]:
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
    assert login.status_code == 200
    return uid, {"Authorization": f"Bearer {login.json()['access_token']}"}


@pytest.mark.asyncio
async def test_live_notifications_for_notices_and_feed_posts(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    _, faculty_headers = await _register_active(
        client,
        db_session,
        {
            "email": "notif.fac@uiet.edu",
            "full_name": "Dr. Notice Faculty",
            "password": "Password123!",
            "role": "faculty",
            "department": "Information Technology",
            "employee_id": "EMP-NOTIF-1",
        },
    )
    student_id, student_headers = await _register_active(
        client,
        db_session,
        {
            "email": "notif.stu@uiet.edu",
            "full_name": "Notice Student",
            "password": "Password123!",
            "role": "student",
            "department": "Information Technology",
            "roll_number": "UE-NOTIF-1",
            "year_of_study": 3,
        },
    )

    queue = broker.subscribe(student_id)
    try:
        # 1. Faculty posts a notice -> student receives live event + persisted notification
        notice_res = await client.post(
            "/api/v1/campus/notices",
            json={"title": "Hackathon Briefing", "body": "Room 201 at 4 PM", "days": 5},
            headers=faculty_headers,
        )
        assert notice_res.status_code == 201
        live_event = queue.get_nowait()
        assert live_event["kind"] == "notice"
        assert "Hackathon Briefing" in live_event["title"]

        # 2. Student fetches notifications -> sees unread notice
        list_res = await client.get("/api/v1/notifications", headers=student_headers)
        assert list_res.status_code == 200
        body = list_res.json()
        assert body["unread_count"] == 1
        notif_id = body["items"][0]["id"]
        assert body["items"][0]["is_read"] is False

        # 3. Faculty does NOT see their own notice notification
        fac_list = await client.get("/api/v1/notifications", headers=faculty_headers)
        assert fac_list.json()["unread_count"] == 0

        # 4. Student shares a project -> faculty sees it
        proj = await client.post(
            "/api/v1/students/me/projects",
            json={
                "title": "Live Radar App",
                "description": "Real-time campus event map",
                "tech_stack": ["React", "FastAPI"],
                "share_on_feed": True,
            },
            headers=student_headers,
        )
        assert proj.status_code == 201
        fac_list2 = await client.get("/api/v1/notifications", headers=faculty_headers)
        assert fac_list2.json()["unread_count"] == 1
        assert fac_list2.json()["items"][0]["kind"] == "feed_project"

        # 5. Mark single read & read-all
        read_one = await client.post(
            f"/api/v1/notifications/{notif_id}/read",
            headers=student_headers,
        )
        assert read_one.status_code == 204
        after_one = await client.get("/api/v1/notifications", headers=student_headers)
        assert after_one.json()["unread_count"] == 0

        read_all = await client.post("/api/v1/notifications/read-all", headers=faculty_headers)
        assert read_all.status_code == 204
        after_all = await client.get("/api/v1/notifications", headers=faculty_headers)
        assert after_all.json()["unread_count"] == 0
    finally:
        broker.unsubscribe(student_id, queue)


@pytest.mark.asyncio
async def test_only_admins_receive_new_registration_notifications(
    client: AsyncClient,
    db_session: AsyncSession,
) -> None:
    from app.core.security import hash_password
    from app.models.user import UserRole

    admin = User(
        email="notif.admin@uiet.edu",
        full_name="Notif Admin",
        password_hash=hash_password("AdminPass123!"),
        role=UserRole.ADMIN,
        status=AccountStatus.ACTIVE,
    )
    db_session.add(admin)
    await db_session.commit()
    admin_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "notif.admin@uiet.edu", "password": "AdminPass123!"},
    )
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    _, student_headers = await _register_active(
        client,
        db_session,
        {
            "email": "existing.stu@uiet.edu",
            "full_name": "Existing Student",
            "password": "Password123!",
            "role": "student",
            "department": "Information Technology",
            "roll_number": "UE-EX-1",
            "year_of_study": 2,
        },
    )

    admin_q = broker.subscribe(admin.id, role="admin")
    try:
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "new.fac@uiet.edu",
                "full_name": "Dr. New Faculty",
                "password": "Password123!",
                "role": "faculty",
                "department": "Information Technology",
                "employee_id": "EMP-NEW-9",
            },
        )
        assert reg.status_code == 201

        live = admin_q.get_nowait()
        assert live["kind"] == "verification_request"
        assert live["link"] == "/admin"

        adm_res = await client.get("/api/v1/notifications", headers=admin_headers)
        assert adm_res.json()["unread_count"] >= 1
        assert any(i["kind"] == "verification_request" for i in adm_res.json()["items"])

        stu_res = await client.get("/api/v1/notifications", headers=student_headers)
        assert not any(i["kind"] == "verification_request" for i in stu_res.json()["items"])
    finally:
        broker.unsubscribe(admin.id, admin_q)
