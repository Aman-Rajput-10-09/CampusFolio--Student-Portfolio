import io
import pytest
from sqlalchemy import select

from app.models.user import AccountStatus, User
from app.services.seed_admin import seed_admin_user


async def _setup_admin_and_students(client, db_session, count: int = 5):
    await seed_admin_user(db_session, "admin@univ.edu", "Admin", "AdminPass123!")
    admin_tok = (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "admin@univ.edu", "password": "AdminPass123!"},
        )
    ).json()["access_token"]

    student_ids = []
    depts = ["Computer Science", "Data Science", "Electronics"]
    for i in range(count):
        email = f"s{i}@univ.edu"
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "full_name": f"Student {i+1}",
                "password": "Password123!",
                "role": "student",
                "roll_number": f"RN-{i+100}",
                "department": depts[i % len(depts)],
                "year_of_study": (i % 4) + 1,
            },
        )
        sid = reg.json()["id"]
        student_ids.append(sid)
        user = (await db_session.execute(select(User).where(User.id == sid))).scalar_one()
        user.status = AccountStatus.ACTIVE
        await db_session.commit()

        s_tok = (
            await client.post(
                "/api/v1/auth/login",
                json={"email": email, "password": "Password123!"},
            )
        ).json()["access_token"]
        await client.put(
            "/api/v1/students/me/portfolio",
            headers={"Authorization": f"Bearer {s_tok}"},
            json={
                "cgpa": round(8.0 + i * 0.3, 2),
                "headline": f"Engineer {i+1}",
                "skills": ["Python", "FastAPI", "React"] if i % 2 == 0 else ["C++", "ROS2"],
            },
        )
        await client.post(
            "/api/v1/students/me/projects",
            headers={"Authorization": f"Bearer {s_tok}"},
            json={"title": f"Project {i+1}", "description": "Built end to end."},
        )
    return admin_tok, student_ids


@pytest.mark.asyncio
async def test_pipeline_paginates_students_and_generates_charts_and_toc(client, db_session):
    admin_tok, _ = await _setup_admin_and_students(client, db_session, count=5)
    headers = {"Authorization": f"Bearer {admin_tok}"}

    res = await client.post(
        "/api/v1/admin/newsletters",
        headers=headers,
        json={
            "title": "Dynamic Annual Issue",
            "academic_year": "2025-2026",
            "scope": "college",
            "theme": "uiet_dark",
            "students_per_page": 2,
            "include_charts": True,
            "include_spotlight": True,
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    pages = data["pages"]

    page_types = [p["type"] for p in pages]
    assert page_types[0] == "cover"
    assert page_types[1] == "toc"
    assert "about" in page_types
    assert "chart_stats" in page_types
    assert "spotlight" in page_types
    # 5 students across 3 depts -> at least 3 achievement_page entries
    assert page_types.count("achievement_page") >= 3
    assert page_types[-1] == "back_cover"

    # Chart stats page contains pie & bar data computed by DataChartAgent
    chart_page = next(p for p in pages if p["type"] == "chart_stats")
    assert len(chart_page["data"]["dept_pie"]) == 3
    assert len(chart_page["data"]["skills_bar"]) >= 1

    # TOC page entries accurately match numbered inner pages
    toc_page = next(p for p in pages if p["type"] == "toc")
    assert len(toc_page["data"]["entries"]) >= 4


@pytest.mark.asyncio
async def test_admin_can_add_reorder_edit_and_delete_pages(client, db_session):
    admin_tok, _ = await _setup_admin_and_students(client, db_session, count=2)
    headers = {"Authorization": f"Bearer {admin_tok}"}

    created = (
        await client.post(
            "/api/v1/admin/newsletters",
            headers=headers,
            json={
                "title": "Editable Issue",
                "academic_year": "2025-2026",
                "scope": "college",
                "students_per_page": 2,
            },
        )
    ).json()
    nid = created["id"]
    initial_count = len(created["pages"])

    # Add an editorial message page (e.g., Words from HOD)
    add_res = await client.post(
        f"/api/v1/admin/newsletters/{nid}/pages",
        headers=headers,
        json={
            "type": "editorial_message",
            "title": "Words from HOD",
            "data": {
                "author": "Dr. Kavita Rao",
                "role": "Head of Department",
                "body": "Proud of every student this academic year.",
            },
        },
    )
    assert add_res.status_code == 201, add_res.text
    after_add = add_res.json()
    assert len(after_add["pages"]) == initial_count + 1
    new_page = next(p for p in after_add["pages"] if p["title"] == "Words from HOD")

    # Edit page title & body
    patch_res = await client.patch(
        f"/api/v1/admin/newsletters/{nid}/pages/{new_page['id']}",
        headers=headers,
        json={"title": "Message from the Principal"},
    )
    assert patch_res.status_code == 200
    edited = next(p for p in patch_res.json()["pages"] if p["id"] == new_page["id"])
    assert edited["title"] == "Message from the Principal"

    # Reorder pages (move the newly added page to index 2)
    ids = [p["id"] for p in patch_res.json()["pages"]]
    ids.remove(new_page["id"])
    ids.insert(2, new_page["id"])
    reorder_res = await client.post(
        f"/api/v1/admin/newsletters/{nid}/pages/reorder",
        headers=headers,
        json={"page_ids": ids},
    )
    assert reorder_res.status_code == 200
    assert reorder_res.json()["pages"][2]["id"] == new_page["id"]

    # Delete the added page
    del_res = await client.delete(
        f"/api/v1/admin/newsletters/{nid}/pages/{new_page['id']}",
        headers=headers,
    )
    assert del_res.status_code == 200
    assert len(del_res.json()["pages"]) == initial_count


@pytest.mark.asyncio
async def test_media_upload_and_listing_for_newsletter(client, db_session):
    admin_tok, _ = await _setup_admin_and_students(client, db_session, count=1)
    headers = {"Authorization": f"Bearer {admin_tok}"}

    # Tiny valid 1x1 PNG bytes
    png_bytes = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
        b"\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0"
        b"\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    upload = await client.post(
        "/api/v1/admin/media",
        headers=headers,
        files={"file": ("campus.png", io.BytesIO(png_bytes), "image/png")},
        data={"caption": "Main Campus Block", "category": "event"},
    )
    assert upload.status_code == 201, upload.text
    asset = upload.json()
    assert asset["caption"] == "Main Campus Block"
    assert asset["url"].startswith("/uploads/")

    listing = await client.get("/api/v1/admin/media", headers=headers)
    assert listing.status_code == 200
    assert any(m["id"] == asset["id"] for m in listing.json())
