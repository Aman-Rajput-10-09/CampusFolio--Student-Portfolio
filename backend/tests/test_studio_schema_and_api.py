import pytest
from sqlalchemy import select

from app.models.user import AccountStatus, User
from app.services.seed_admin import seed_admin_user


async def _admin_token_and_headers(client, db_session) -> dict[str, str]:
    await seed_admin_user(db_session, "admin@univ.edu", "Admin", "AdminPass123!")
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": "admin@univ.edu", "password": "AdminPass123!"},
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _seed_student_and_faculty(client, db_session):
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "maya@univ.edu",
            "full_name": "Maya Lin",
            "password": "Password123!",
            "role": "student",
            "roll_number": "IT-101",
            "department": "Information Technology",
            "year_of_study": 4,
        },
    )
    sid = reg.json()["id"]
    u = (await db_session.execute(select(User).where(User.id == sid))).scalar_one()
    u.status = AccountStatus.ACTIVE
    await db_session.commit()

    s_tok = (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "maya@univ.edu", "password": "Password123!"},
        )
    ).json()["access_token"]
    await client.put(
        "/api/v1/students/me/portfolio",
        headers={"Authorization": f"Bearer {s_tok}"},
        json={
            "cgpa": 9.4,
            "headline": "AI Systems Engineer",
            "bio": "Researching efficient RAG pipelines and medical imaging.",
            "skills": ["Python", "FastAPI", "PyTorch", "RAG"],
        },
    )
    await client.post(
        "/api/v1/students/me/projects",
        headers={"Authorization": f"Bearer {s_tok}"},
        json={
            "title": "NeuroRAG Copilot",
            "description": "Low-latency clinical QA system.",
            "tech_stack": ["Python", "FastAPI"],
        },
    )
    await client.post(
        "/api/v1/students/me/achievements",
        headers={"Authorization": f"Bearer {s_tok}"},
        json={
            "title": "SIH National Winner",
            "category": "hackathon",
            "issuer": "MoE",
            "description": "First place nationally.",
            "achieved_on": "2026-08",
        },
    )

    f_reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "hod@univ.edu",
            "full_name": "Prof. A. Verma",
            "password": "Password123!",
            "role": "faculty",
            "employee_id": "FAC-01",
            "department": "Information Technology",
            "designation": "Professor & Coordinator",
        },
    )
    fid = f_reg.json()["id"]
    fu = (await db_session.execute(select(User).where(User.id == fid))).scalar_one()
    fu.status = AccountStatus.ACTIVE
    await db_session.commit()
    return sid, fid


@pytest.mark.asyncio
async def test_studio_blank_create_element_crud_and_revisions(client, db_session):
    headers = await _admin_token_and_headers(client, db_session)

    # Create blank studio newsletter
    res = await client.post(
        "/api/v1/admin/studio/editions",
        headers=headers,
        json={
            "title": "IT Annual Studio 2026-27",
            "academic_year": "2026-27",
            "department": "Information Technology",
            "mode": "blank",
        },
    )
    assert res.status_code == 201, res.text
    edition = res.json()
    assert edition["schema_version"] == 2
    assert edition["status"] == "draft"
    assert edition["doc_version"] == 1
    assert len(edition["document"]["pages"]) == 1
    nid = edition["id"]
    page_id = edition["document"]["pages"][0]["id"]

    # Apply atomic add_element operation
    op_res = await client.post(
        f"/api/v1/admin/studio/editions/{nid}/operations",
        headers=headers,
        json={
            "expected_version": 1,
            "summary": "Add heading to cover",
            "operations": [
                {
                    "op": "add_element",
                    "page_id": page_id,
                    "element": {
                        "type": "heading",
                        "content": "Welcome to IT 2026-27",
                        "position": {"x": 0.1, "y": 0.15},
                        "size": {"width": 0.8, "height": 0.1},
                        "style": {"font_size": 32, "font_weight": 800, "color": "#FFFFFF"},
                    },
                }
            ],
        },
    )
    assert op_res.status_code == 200, op_res.text
    updated = op_res.json()
    assert updated["doc_version"] == 2
    elements = updated["document"]["pages"][0]["elements"]
    assert len(elements) == 1
    el_id = elements[0]["id"]
    assert elements[0]["content"] == "Welcome to IT 2026-27"

    # Optimistic concurrency mismatch returns 409 Conflict
    conflict_res = await client.post(
        f"/api/v1/admin/studio/editions/{nid}/operations",
        headers=headers,
        json={
            "expected_version": 1,
            "summary": "Stale edit",
            "operations": [{"op": "delete_element", "page_id": page_id, "element_id": el_id}],
        },
    )
    assert conflict_res.status_code == 409

    # Revision history exists and restore works
    revs = (
        await client.get(f"/api/v1/admin/studio/editions/{nid}/revisions", headers=headers)
    ).json()
    assert len(revs) >= 2
    v1_rev = next(r for r in revs if r["version"] == 1)

    restore = await client.post(
        f"/api/v1/admin/studio/editions/{nid}/revisions/{v1_rev['id']}/restore",
        headers=headers,
    )
    assert restore.status_code == 200
    assert len(restore.json()["document"]["pages"][0]["elements"]) == 0


@pytest.mark.asyncio
async def test_studio_ai_prompt_generation_and_scoped_edits(client, db_session):
    headers = await _admin_token_and_headers(client, db_session)
    await _seed_student_and_faculty(client, db_session)

    # Create edition from natural-language prompt
    create_res = await client.post(
        "/api/v1/admin/studio/editions",
        headers=headers,
        json={
            "title": "IT Annual 2026-27",
            "academic_year": "2026-27",
            "department": "Information Technology",
            "mode": "prompt",
            "prompt": "Generate the Information Technology annual newsletter with cover, faculty directory, top students, placement statistics with bar and pie charts, and back cover.",
        },
    )
    assert create_res.status_code == 201, create_res.text
    ed = create_res.json()
    nid = ed["id"]
    pages = ed["document"]["pages"]
    assert len(pages) >= 5

    # Ask AI assistant to change heading color on page 1 to gold (preserves other pages!)
    first_page_id = pages[0]["id"]
    ai_res = await client.post(
        f"/api/v1/admin/studio/editions/{nid}/ai-assist",
        headers=headers,
        json={
            "prompt": "Change the heading color on this page to gold",
            "selected_page_id": first_page_id,
            "apply": True,
        },
    )
    assert ai_res.status_code == 200, ai_res.text
    body = ai_res.json()
    assert len(body["operations"]) >= 1
    assert any(op["op"] == "update_element" for op in body["operations"])
    updated_page = body["edition"]["document"]["pages"][0]
    headings = [e for e in updated_page["elements"] if e["type"] == "heading"]
    assert any(h["style"].get("color", "").upper() == "#D4AF37" for h in headings)


@pytest.mark.asyncio
async def test_studio_validate_layout_publish_freeze_and_templates(client, db_session):
    headers = await _admin_token_and_headers(client, db_session)
    await _seed_student_and_faculty(client, db_session)

    # Built-in template library
    tpls = (await client.get("/api/v1/admin/studio/templates", headers=headers)).json()
    assert len(tpls) >= 12
    assert any(t["category"] == "cover" for t in tpls)

    # Create edition with overlapping & out-of-bounds elements to test DesignValidationAgent
    ed = (
        await client.post(
            "/api/v1/admin/studio/editions",
            headers=headers,
            json={"title": "Validation Test", "academic_year": "2026-27", "mode": "blank"},
        )
    ).json()
    nid = ed["id"]
    pid = ed["document"]["pages"][0]["id"]

    await client.post(
        f"/api/v1/admin/studio/editions/{nid}/operations",
        headers=headers,
        json={
            "expected_version": 1,
            "summary": "Add invalid element",
            "operations": [
                {
                    "op": "add_element",
                    "page_id": pid,
                    "element": {
                        "type": "image",
                        "content": "",
                        "position": {"x": 0.9, "y": 0.9},
                        "size": {"width": 0.3, "height": 0.3},
                    },
                }
            ],
        },
    )

    val = (
        await client.get(f"/api/v1/admin/studio/editions/{nid}/validate", headers=headers)
    ).json()
    assert len(val["issues"]) >= 1
    codes = {i["code"] for i in val["issues"]}
    assert "out_of_bounds" in codes or "missing_image" in codes

    # Publish freezes snapshot
    pub = await client.post(f"/api/v1/admin/studio/editions/{nid}/publish", headers=headers)
    assert pub.status_code == 200
    assert pub.json()["status"] == "published"
    assert pub.json()["published_at"] is not None
    assert pub.json()["published_snapshot"] is not None

    # Save custom template from page
    save_tpl = await client.post(
        "/api/v1/admin/studio/templates",
        headers=headers,
        json={
            "name": "My Custom Cover",
            "category": "custom",
            "description": "Reusable cover page",
            "page_data": ed["document"]["pages"][0],
        },
    )
    assert save_tpl.status_code == 201


@pytest.mark.asyncio
async def test_studio_endpoints_require_admin_role(client, db_session):
    await _seed_student_and_faculty(client, db_session)
    s_tok = (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "maya@univ.edu", "password": "Password123!"},
        )
    ).json()["access_token"]
    res = await client.get(
        "/api/v1/admin/studio/editions",
        headers={"Authorization": f"Bearer {s_tok}"},
    )
    assert res.status_code == 403
