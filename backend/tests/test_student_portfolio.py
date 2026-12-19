import pytest
from sqlalchemy import select

from app.models.profile import StudentDocument
from app.models.user import AccountStatus, User
from app.services.seed_admin import seed_admin_user


async def _create_active_student(
    client, db_session, email="alice@univ.edu", roll="CS-101", dept="Computer Science", year=3
) -> tuple[str, dict]:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "full_name": "Alice Johnson",
            "password": "Password123!",
            "role": "student",
            "roll_number": roll,
            "department": dept,
            "year_of_study": year,
        },
    )
    user_data = reg.json()
    result = await db_session.execute(select(User).where(User.id == user_data["id"]))
    u = result.scalar_one()
    u.status = AccountStatus.ACTIVE
    await db_session.commit()

    login = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "Password123!"},
    )
    return login.json()["access_token"], user_data


@pytest.mark.asyncio
async def test_student_can_read_and_update_own_portfolio(client, db_session):
    token, _ = await _create_active_student(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}

    me = await client.get("/api/v1/students/me/portfolio", headers=headers)
    assert me.status_code == 200
    assert me.json()["roll_number"] == "CS-101"

    update = await client.put(
        "/api/v1/students/me/portfolio",
        headers=headers,
        json={
            "department": "Computer Science",
            "year_of_study": 4,
            "programme": "M.Tech",
            "cgpa": 9.15,
            "headline": "Full-stack & ML Engineer",
            "bio": "Building scalable FastAPI backends and RAG systems.",
            "skills": ["Python", "FastAPI", "PostgreSQL", "PyTorch"],
            "github_url": "https://github.com/alice",
            "resume_summary": "Summer intern working on distributed vector search.",
        },
    )
    assert update.status_code == 200
    body = update.json()
    assert body["programme"] == "M.Tech"
    assert body["cgpa"] == 9.15
    assert "FastAPI" in body["skills"]

    # Auto-indexed into student_documents
    docs = (await db_session.execute(select(StudentDocument))).scalars().all()
    assert len(docs) >= 1
    assert any("PyTorch" in d.content and len(d.embedding) > 0 for d in docs)


@pytest.mark.asyncio
async def test_student_projects_and_achievements_crud_and_reindex(client, db_session):
    token, _ = await _create_active_student(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}

    # Create project
    p_res = await client.post(
        "/api/v1/students/me/projects",
        headers=headers,
        json={
            "title": "Campus RAG Assistant",
            "description": "Semantic search over university papers using FastAPI and pgvector.",
            "tech_stack": ["FastAPI", "PostgreSQL", "React"],
            "repo_url": "https://github.com/alice/campus-rag",
        },
    )
    assert p_res.status_code == 201
    proj_id = p_res.json()["id"]

    # Create achievement
    a_res = await client.post(
        "/api/v1/students/me/achievements",
        headers=headers,
        json={
            "title": "Smart India Hackathon Winner",
            "category": "hackathon",
            "issuer": "MoE Innovation Cell",
            "description": "Built an AI accessibility assistant in 36 hours.",
            "achieved_on": "2026-08",
        },
    )
    assert a_res.status_code == 201
    ach_id = a_res.json()["id"]

    # Verify RAG chunks contain project and achievement
    docs = (await db_session.execute(select(StudentDocument))).scalars().all()
    assert any("Campus RAG Assistant" in d.content for d in docs)
    assert any("Smart India Hackathon Winner" in d.content for d in docs)

    # Delete project & achievement removes their chunks
    d_proj = await client.delete(f"/api/v1/students/me/projects/{proj_id}", headers=headers)
    assert d_proj.status_code == 204
    d_ach = await client.delete(f"/api/v1/students/me/achievements/{ach_id}", headers=headers)
    assert d_ach.status_code == 204

    docs_after = (await db_session.execute(select(StudentDocument))).scalars().all()
    assert not any("Campus RAG Assistant" in d.content for d in docs_after)
    assert not any("Smart India Hackathon Winner" in d.content for d in docs_after)


@pytest.mark.asyncio
async def test_faculty_and_admin_cannot_use_student_self_edit_endpoints(client, db_session):
    await seed_admin_user(db_session, "admin@univ.edu", "Admin", "AdminPass123!")
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@univ.edu", "password": "AdminPass123!"},
    )
    token = login.json()["access_token"]
    res = await client.get(
        "/api/v1/students/me/portfolio",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 403
