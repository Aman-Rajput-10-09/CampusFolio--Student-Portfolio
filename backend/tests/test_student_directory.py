import pytest
from sqlalchemy import select

from app.models.user import AccountStatus, User


async def _make_active_student(client, db_session, email, name, roll, dept, year, cgpa, skills, proj_title):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "full_name": name,
            "password": "Password123!",
            "role": "student",
            "roll_number": roll,
            "department": dept,
            "year_of_study": year,
        },
    )
    assert reg.status_code == 201
    sid = reg.json()["id"]
    u = (await db_session.execute(select(User).where(User.id == sid))).scalar_one()
    u.status = AccountStatus.ACTIVE
    await db_session.commit()

    tok = (
        await client.post("/api/v1/auth/login", json={"email": email, "password": "Password123!"})
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {tok}"}
    await client.put(
        "/api/v1/students/me/portfolio",
        headers=headers,
        json={
            "cgpa": cgpa,
            "headline": f"{dept} Builder",
            "bio": "Passionate student engineer.",
            "skills": skills,
            "github_url": f"https://github.com/{roll.lower()}",
        },
    )
    await client.post(
        "/api/v1/students/me/projects",
        headers=headers,
        json={
            "title": proj_title,
            "description": "Production-grade student project.",
            "tech_stack": skills[:2],
        },
    )
    return tok, sid


@pytest.mark.asyncio
async def test_student_can_browse_and_view_peer_portfolios_without_private_fields(client, db_session):
    tok1, _ = await _make_active_student(
        client, db_session, "alice@univ.edu", "Alice Roy", "IT-01", "Information Technology", 4, 9.2, ["Python", "React"], "Campus AI"
    )
    _, sid2 = await _make_active_student(
        client, db_session, "bob@univ.edu", "Bob Das", "EC-02", "Electronics", 3, 8.1, ["C++", "ROS2"], "Rover Bot"
    )
    # Pending student must NOT appear
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "ghost@univ.edu",
            "full_name": "Ghost Student",
            "password": "Password123!",
            "role": "student",
            "roll_number": "IT-99",
            "department": "Information Technology",
            "year_of_study": 2,
        },
    )

    headers = {"Authorization": f"Bearer {tok1}"}
    res = await client.get("/api/v1/students/directory", headers=headers)
    assert res.status_code == 200, res.text
    items = res.json()
    names = [i["full_name"] for i in items]
    assert "Alice Roy" in names
    assert "Bob Das" in names
    assert "Ghost Student" not in names

    # Privacy check: no email, roll_number, or cgpa in peer directory list
    bob = next(i for i in items if i["full_name"] == "Bob Das")
    assert "email" not in bob
    assert "roll_number" not in bob
    assert "cgpa" not in bob

    # Filter by skill
    ros = (await client.get("/api/v1/students/directory?skill=ROS2", headers=headers)).json()
    assert [i["full_name"] for i in ros] == ["Bob Das"]

    # Peer detail view excludes private fields too
    detail = await client.get(f"/api/v1/students/directory/{sid2}", headers=headers)
    assert detail.status_code == 200
    d = detail.json()
    assert d["full_name"] == "Bob Das"
    assert d["projects"][0]["title"] == "Rover Bot"
    assert "email" not in d
    assert "roll_number" not in d
    assert "cgpa" not in d
