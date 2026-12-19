import pytest
from sqlalchemy import select

from app.models.user import AccountStatus, User
from app.services.seed_admin import seed_admin_user


async def _register_and_activate(client, db_session, payload: dict) -> tuple[str, dict]:
    reg = await client.post("/api/v1/auth/register", json=payload)
    assert reg.status_code == 201, reg.text
    user_data = reg.json()
    res = await db_session.execute(select(User).where(User.id == user_data["id"]))
    u = res.scalar_one()
    u.status = AccountStatus.ACTIVE
    await db_session.commit()
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    return login.json()["access_token"], user_data


async def _setup_admin_and_cohort(client, db_session):
    await seed_admin_user(db_session, "admin@univ.edu", "Admin", "AdminPass123!")
    admin_tok = (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "admin@univ.edu", "password": "AdminPass123!"},
        )
    ).json()["access_token"]

    s1_tok, s1 = await _register_and_activate(
        client,
        db_session,
        {
            "email": "maya@univ.edu",
            "full_name": "Maya Lin",
            "password": "Password123!",
            "role": "student",
            "roll_number": "CS-501",
            "department": "Computer Science",
            "year_of_study": 4,
        },
    )
    await client.put(
        "/api/v1/students/me/portfolio",
        headers={"Authorization": f"Bearer {s1_tok}"},
        json={
            "cgpa": 9.6,
            "headline": "AI Systems & NLP Researcher",
            "bio": "Published research on efficient retrieval-augmented generation.",
            "skills": ["Python", "PyTorch", "FastAPI", "RAG"],
        },
    )
    await client.post(
        "/api/v1/students/me/projects",
        headers={"Authorization": f"Bearer {s1_tok}"},
        json={
            "title": "NeuroSearch RAG",
            "repo_url": "https://github.com/demo/neurosearch",
            "description": "Fast academic retrieval engine for university labs.",
            "tech_stack": ["FastAPI", "PostgreSQL", "PyTorch"],
        },
    )
    await client.post(
        "/api/v1/students/me/achievements",
        headers={"Authorization": f"Bearer {s1_tok}"},
        json={
            "title": "National AI Hackathon Winner",
            "category": "hackathon",
            "issuer": "IEEE",
            "description": "First place among 180 university teams.",
            "achieved_on": "2026-09",
        },
    )

    s2_tok, s2 = await _register_and_activate(
        client,
        db_session,
        {
            "email": "dev@univ.edu",
            "full_name": "Dev Sharma",
            "password": "Password123!",
            "role": "student",
            "roll_number": "EC-502",
            "department": "Electronics",
            "year_of_study": 3,
        },
    )
    await client.put(
        "/api/v1/students/me/portfolio",
        headers={"Authorization": f"Bearer {s2_tok}"},
        json={
            "cgpa": 8.8,
            "headline": "VLSI & Robotics Builder",
            "bio": "Building low-power IoT nodes and autonomous drones.",
            "skills": ["C++", "Verilog", "ROS2"],
        },
    )
    await client.post(
        "/api/v1/students/me/projects",
        headers={"Authorization": f"Bearer {s2_tok}"},
        json={
            "title": "Smart Grid Sensor Mesh",
            "description": "Low-latency telemetry hardware for campus solar grids.",
            "tech_stack": ["C++", "LoRa", "Embedded"],
        },
    )

    return admin_tok, s1_tok, s1, s2


@pytest.mark.asyncio
async def test_newsletter_options_and_rbac(client, db_session):
    admin_tok, s1_tok, _, _ = await _setup_admin_and_cohort(client, db_session)

    # Non-admin denied
    forbidden = await client.get(
        "/api/v1/admin/newsletters/options",
        headers={"Authorization": f"Bearer {s1_tok}"},
    )
    assert forbidden.status_code == 403

    res = await client.get(
        "/api/v1/admin/newsletters/options",
        headers={"Authorization": f"Bearer {admin_tok}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "Computer Science" in data["departments"]
    assert "Electronics" in data["departments"]
    assert data["total_active_students"] == 2


@pytest.mark.asyncio
async def test_admin_can_create_college_and_department_newsletters(client, db_session):
    admin_tok, _, s1, s2 = await _setup_admin_and_cohort(client, db_session)
    headers = {"Authorization": f"Bearer {admin_tok}"}

    # Whole-college newsletter
    college_res = await client.post(
        "/api/v1/admin/newsletters",
        headers=headers,
        json={
            "title": "Annual Chronicle 2026",
            "subtitle": "Celebrating a year of innovation and academic excellence.",
            "academic_year": "2025-2026",
            "scope": "college",
            "theme": "editorial",
            "editor_note": "We are proud to highlight our remarkable students.",
        },
    )
    assert college_res.status_code == 201, college_res.text
    college = college_res.json()
    assert college["scope"] == "college"
    assert college["snapshot"]["stats"]["student_count"] == 2
    assert college["snapshot"]["stats"]["project_count"] == 1  # Only one linked project
    assert "Smart Grid Sensor Mesh" not in str(college["pages"])
    assert len(college["snapshot"]["departments"]) == 2

    # Department-wise newsletter
    dept_res = await client.post(
        "/api/v1/admin/newsletters",
        headers=headers,
        json={
            "title": "CSE Year in Review 2026",
            "academic_year": "2025-2026",
            "scope": "department",
            "department": "Computer Science",
            "theme": "classic",
        },
    )
    assert dept_res.status_code == 201, dept_res.text
    dept = dept_res.json()
    assert dept["scope"] == "department"
    assert dept["department"] == "Computer Science"
    assert dept["snapshot"]["stats"]["student_count"] == 1
    assert dept["snapshot"]["departments"][0]["students"][0]["full_name"] == "Maya Lin"

    # Curated selection using selected_student_ids
    curated_res = await client.post(
        "/api/v1/admin/newsletters",
        headers=headers,
        json={
            "title": "AI Spotlight Issue",
            "academic_year": "2025-2026",
            "scope": "college",
            "selected_student_ids": [s1["id"]],
        },
    )
    assert curated_res.status_code == 201
    assert curated_res.json()["snapshot"]["stats"]["student_count"] == 1

    # List & Delete
    listed = await client.get("/api/v1/admin/newsletters", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 3

    del_res = await client.delete(f"/api/v1/admin/newsletters/{dept['id']}", headers=headers)
    assert del_res.status_code == 204


@pytest.mark.asyncio
async def test_newsletter_ai_bot_suggests_students_for_admin(client, db_session):
    admin_tok, _, _, _ = await _setup_admin_and_cohort(client, db_session)
    headers = {"Authorization": f"Bearer {admin_tok}"}

    res = await client.post(
        "/api/v1/admin/newsletters/suggest",
        headers=headers,
        json={"query": "hackathon winner PyTorch FastAPI RAG", "top_k": 3},
    )
    assert res.status_code == 200
    body = res.json()
    assert len(body["results"]) >= 1
    assert body["results"][0]["full_name"] == "Maya Lin"
    assert "Maya Lin" in body["answer"]
