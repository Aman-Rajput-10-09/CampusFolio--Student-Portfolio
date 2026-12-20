from datetime import datetime, timedelta, timezone

import pytest

from app.core.security import create_access_token
from app.models.notice import Notice
from app.models.profile import FacultyProfile, StudentProfile
from app.models.user import AccountStatus, User, UserRole


async def account(db, name, role=UserRole.STUDENT):
    user = User(full_name=name, email=name+"@example.edu", role=role,
                password_hash="unused", status=AccountStatus.ACTIVE)
    if role == UserRole.STUDENT:
        user.student_profile = StudentProfile(department="IT", roll_number=name)
    if role == UserRole.FACULTY:
        user.faculty_profile = FacultyProfile(department="IT", employee_id=name, designation="Professor")
    db.add(user)
    await db.commit()
    return {"Authorization": "Bearer " + create_access_token({"sub": user.id})}


@pytest.mark.asyncio
async def test_feed_opt_in_and_ownership(client, db_session):
    owner = await account(db_session, "Alice")
    peer = await account(db_session, "Bob")
    faculty = await account(db_session, "Teacher", UserRole.FACULTY)
    base = "/api/v1/campus"
    feed = base + "/feed"
    assert (await client.get(feed)).status_code == 401
    projects = "/api/v1/students/me/projects"
    private = await client.post(projects, headers=owner, json={"title": "Private"})
    assert private.json()["shared_at"] is None
    assert (await client.get(feed, headers=peer)).json()["posts"] == []
    post = await client.post(projects, headers=owner, json={
        "title": "Demo", "live_url": "https://example.org", "share_on_feed": True})
    share = base + "/sharing/projects/" + post.json()["id"]
    await client.post("/api/v1/students/me/achievements", headers=owner, json={
        "title": "Placement", "category": "internship", "share_on_feed": True,
        "image_url": "/uploads/private.jpg"})
    await client.put("/api/v1/students/me/portfolio", headers=owner, json={"avatar_url": "/uploads/me.png"})
    for headers in [peer, faculty]:
        posts = (await client.get(feed, headers=headers)).json()["posts"]
        assert [p["title"] for p in posts] == ["Placement", "Demo"]
        assert all(p["avatar_url"] == "/uploads/me.png" for p in posts)
        assert posts[1]["live_url"] == "https://example.org"
        assert not {"email", "roll_number", "cgpa", "image_url"}.intersection(posts[0])
    assert (await client.get(feed+"?q=demo", headers=peer)).json()["posts"] == posts[1:]
    assert (await client.get(feed+"?q=Private", headers=peer)).json()["posts"] == []
    assert (await client.get(feed+"?topic=internships", headers=peer)).json()["posts"] == posts[:1]
    assert (await client.get(feed+"?size=1&page=2", headers=peer)).json()["posts"] == posts[1:]
    assert (await client.put(share, headers=peer, json={"share_on_feed": False})).status_code == 404
    assert (await client.put(share, headers=owner, json={"share_on_feed": False})).status_code == 204
    assert (await client.get(feed, headers=peer)).json()["posts"] == posts[:1]
    assert (await client.put(share, headers=owner, json={"share_on_feed": True})).status_code == 204
    assert (await client.delete(projects+"/"+post.json()["id"], headers=owner)).status_code == 204
    assert (await client.get(feed, headers=peer)).json()["posts"] == posts[:1]


@pytest.mark.asyncio
async def test_notices_permissions_expiration_and_attribution(client, db_session, monkeypatch):
    pushes = []
    monkeypatch.setattr("app.api.routes.campus.send_notice_push", pushes.append)
    student = await account(db_session, "Reader")
    admin = await account(db_session, "Editor", UserRole.ADMIN)
    faculty = await account(db_session, "Teacher", UserRole.FACULTY)
    url = "/api/v1/campus/notices"
    payload = {"title": "Exam", "body": "Bring ID", "days": 1}
    assert (await client.post(url, headers=student, json=payload)).status_code == 403
    for bad in [{"days": 0}, {"days": 1.5}, {"body": " "}, {"author_name": "Fake"}]:
        assert (await client.post(url, headers=faculty, json=payload | bad)).status_code == 422
    first = (await client.post(url, headers=admin, json=payload)).json()
    second = (await client.post(url, headers=faculty, json=payload | {"days": 17})).json()
    events = (await client.get("/api/v1/notifications", headers=student)).json()["items"]
    assert len(pushes) == 2
    assert set(pushes) == {event["id"] for event in events if event["kind"] == "notice"}
    assert first["designation"] == "Administrator"
    assert second["designation"] == "Professor" and second["author_name"] == "Teacher"
    for item, days in [(first, 1), (second, 17)]:
        assert datetime.fromisoformat(item["expires_at"]) - datetime.fromisoformat(item["posted_at"]) == timedelta(days=days)
    notices = (await client.get(url, headers=student)).json()
    assert len(notices) == 2 and all(not n["can_remove"] for n in notices)
    assert (await client.delete(url+"/"+first["id"], headers=faculty)).status_code == 404
    expired = await db_session.get(Notice, first["id"])
    expired.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    await db_session.commit()
    assert len((await client.get(url, headers=student)).json()) == 1
    assert (await client.delete(url+"/"+second["id"], headers=faculty)).status_code == 204
    assert (await client.get(url, headers=student)).json() == []
