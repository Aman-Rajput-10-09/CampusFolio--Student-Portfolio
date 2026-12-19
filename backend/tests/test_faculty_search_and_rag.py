import pytest
from sqlalchemy import select

from app.models.user import AccountStatus, User


async def _register_and_activate(client, db_session, payload: dict) -> tuple[str, dict]:
    reg = await client.post("/api/v1/auth/register", json=payload)
    assert reg.status_code == 201, reg.text
    user_data = reg.json()

    result = await db_session.execute(select(User).where(User.id == user_data["id"]))
    u = result.scalar_one()
    u.status = AccountStatus.ACTIVE
    await db_session.commit()

    login = await client.post(
        "/api/v1/auth/login",
        json={"email": payload["email"], "password": payload["password"]},
    )
    assert login.status_code == 200, login.text
    return login.json()["access_token"], user_data


async def _seed_sample_cohort(client, db_session):
    fac_token, _ = await _register_and_activate(
        client,
        db_session,
        {
            "email": "prof@univ.edu",
            "full_name": "Dr. Priya Nair",
            "password": "Password123!",
            "role": "faculty",
            "employee_id": "FAC-01",
            "department": "Computer Science",
            "designation": "Professor",
        },
    )

    # Student 1: AI / ML / Python / FastAPI, CSE, Year 4, CGPA 9.3
    s1_tok, s1 = await _register_and_activate(
        client,
        db_session,
        {
            "email": "ananya@univ.edu",
            "full_name": "Ananya Verma",
            "password": "Password123!",
            "role": "student",
            "roll_number": "CS-401",
            "department": "Computer Science",
            "year_of_study": 4,
        },
    )
    await client.put(
        "/api/v1/students/me/portfolio",
        headers={"Authorization": f"Bearer {s1_tok}"},
        json={
            "cgpa": 9.3,
            "headline": "AI & NLP Research Engineer",
            "bio": "Focused on retrieval-augmented generation and LLM evaluation.",
            "skills": ["Python", "PyTorch", "FastAPI", "RAG", "PostgreSQL"],
        },
    )
    await client.post(
        "/api/v1/students/me/projects",
        headers={"Authorization": f"Bearer {s1_tok}"},
        json={
            "title": "Medical RAG Copilot",
            "description": "Built a clinical QA bot using vector embeddings and PostgreSQL.",
            "tech_stack": ["Python", "FastAPI", "PostgreSQL", "PyTorch"],
        },
    )

    # Student 2: Embedded Systems / C++ / Robotics, ECE, Year 3, CGPA 8.4
    s2_tok, s2 = await _register_and_activate(
        client,
        db_session,
        {
            "email": "rohan@univ.edu",
            "full_name": "Rohan Patel",
            "password": "Password123!",
            "role": "student",
            "roll_number": "EC-302",
            "department": "Electronics",
            "year_of_study": 3,
        },
    )
    await client.put(
        "/api/v1/students/me/portfolio",
        headers={"Authorization": f"Bearer {s2_tok}"},
        json={
            "cgpa": 8.4,
            "headline": "Robotics & Embedded Firmware Developer",
            "bio": "Designing autonomous drones and ROS2 control loops.",
            "skills": ["C++", "ROS2", "Embedded Linux", "Arduino"],
        },
    )
    await client.post(
        "/api/v1/students/me/projects",
        headers={"Authorization": f"Bearer {s2_tok}"},
        json={
            "title": "Autonomous Rover",
            "description": "SLAM navigation rover built on ROS2 and LiDAR sensors.",
            "tech_stack": ["C++", "ROS2", "Linux"],
        },
    )

    # Student 3: Pending student (must NOT appear in faculty search or RAG!)
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "ghost@univ.edu",
            "full_name": "Unverified Student",
            "password": "Password123!",
            "role": "student",
            "roll_number": "CS-999",
            "department": "Computer Science",
            "year_of_study": 4,
        },
    )
    return fac_token, s1, s2, s1_tok


@pytest.mark.asyncio
async def test_faculty_can_filter_and_search_only_active_students(client, db_session):
    fac_token, s1, s2, _ = await _seed_sample_cohort(client, db_session)
    headers = {"Authorization": f"Bearer {fac_token}"}

    # All active students (excludes pending)
    all_res = await client.get("/api/v1/faculty/students", headers=headers)
    assert all_res.status_code == 200
    names = [s["full_name"] for s in all_res.json()]
    assert "Ananya Verma" in names
    assert "Rohan Patel" in names
    assert "Unverified Student" not in names

    # Filter by department & min_cgpa
    filtered = await client.get(
        "/api/v1/faculty/students?department=Computer&min_cgpa=9.0",
        headers=headers,
    )
    assert filtered.status_code == 200
    assert [s["full_name"] for s in filtered.json()] == ["Ananya Verma"]

    # Filter by skill
    skill_res = await client.get("/api/v1/faculty/students?skill=ROS2", headers=headers)
    assert skill_res.status_code == 200
    assert [s["full_name"] for s in skill_res.json()] == ["Rohan Patel"]

    # Full detail view
    detail = await client.get(f"/api/v1/faculty/students/{s1['id']}", headers=headers)
    assert detail.status_code == 200
    assert detail.json()["projects"][0]["title"] == "Medical RAG Copilot"


@pytest.mark.asyncio
async def test_faculty_rag_bot_returns_top_matching_students_with_snippets(client, db_session):
    fac_token, _, _, _ = await _seed_sample_cohort(client, db_session)
    headers = {"Authorization": f"Bearer {fac_token}"}

    rag_res = await client.post(
        "/api/v1/faculty/rag/query",
        headers=headers,
        json={"query": "students experienced in FastAPI RAG and PyTorch", "top_k": 2},
    )
    assert rag_res.status_code == 200
    data = rag_res.json()
    assert len(data["results"]) >= 1
    assert data["results"][0]["full_name"] == "Ananya Verma"
    assert data["results"][0]["match_score"] > 0
    assert len(data["results"][0]["matched_snippets"]) >= 1
    assert "Ananya Verma" in data["answer"]

    # Robotics query ranks Rohan first
    rob_res = await client.post(
        "/api/v1/faculty/rag/query",
        headers=headers,
        json={"query": "autonomous rover ROS2 embedded C++", "top_k": 2},
    )
    assert rob_res.status_code == 200
    assert rob_res.json()["results"][0]["full_name"] == "Rohan Patel"


@pytest.mark.asyncio
async def test_student_cannot_access_faculty_directory_or_rag_bot(client, db_session):
    _, _, _, s1_tok = await _seed_sample_cohort(client, db_session)
    headers = {"Authorization": f"Bearer {s1_tok}"}
    assert (await client.get("/api/v1/faculty/students", headers=headers)).status_code == 403
    assert (
        await client.post(
            "/api/v1/faculty/rag/query",
            headers=headers,
            json={"query": "FastAPI"},
        )
    ).status_code == 403
