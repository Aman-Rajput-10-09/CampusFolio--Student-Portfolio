import pytest

from app.core.security import create_access_token
from app.models.profile import FacultyProfile, StudentProfile
from app.models.user import AccountStatus, User, UserRole


async def _make_headers(db, name: str, role: UserRole) -> dict[str, str]:
    user = User(
        full_name=name,
        email=f"{name.lower()}@univ.edu",
        role=role,
        password_hash="unused",
        status=AccountStatus.ACTIVE,
    )
    if role == UserRole.STUDENT:
        user.student_profile = StudentProfile(department="Information Technology", roll_number=f"UE-{name}")
    elif role == UserRole.FACULTY:
        user.faculty_profile = FacultyProfile(
            department="Information Technology", employee_id=f"EMP-{name}", designation="Professor"
        )
    db.add(user)
    await db.commit()
    token = create_access_token({"sub": user.id, "role": role.value})
    return {"Authorization": f"Bearer {token}"}


SAMPLE_PAYLOAD = {
    "academic_year": "2025-26",
    "department": "Information Technology",
    "total_students": 120,
    "students_placed": 102,
    "total_offers": 134,
    "highest_package_lpa": 44.0,
    "average_package_lpa": 12.6,
    "median_package_lpa": 10.5,
    "recruiting_companies": 48,
    "package_distribution": [
        {"range": "20+ LPA", "count": 14},
        {"range": "10–20 LPA", "count": 38},
        {"range": "6–10 LPA", "count": 40},
        {"range": "<6 LPA", "count": 10},
    ],
    "sector_breakdown": [
        {"sector": "Product / SaaS", "count": 46},
        {"sector": "FinTech & Analytics", "count": 24},
        {"sector": "IT Services", "count": 32},
    ],
    "company_highlights": [
        {"company": "Microsoft", "offers": 4, "ctc_lpa": 44.0},
        {"company": "Amazon", "offers": 7, "ctc_lpa": 32.0},
        {"company": "Infosys", "offers": 18, "ctc_lpa": 9.5},
    ],
    "notes": "Verified placement cell report for 2025-26.",
}


@pytest.mark.asyncio
async def test_placements_rbac_and_charts(client, db_session):
    student = await _make_headers(db_session, "StudentA", UserRole.STUDENT)
    faculty = await _make_headers(db_session, "FacultyA", UserRole.FACULTY)
    admin = await _make_headers(db_session, "AdminA", UserRole.ADMIN)

    # Unauthenticated blocked
    assert (await client.get("/api/v1/placements")).status_code == 401
    assert (await client.put("/api/v1/placements", json=SAMPLE_PAYLOAD)).status_code == 401

    # Student cannot write
    assert (await client.put("/api/v1/placements", headers=student, json=SAMPLE_PAYLOAD)).status_code == 403

    # Validation: students_placed > total_students rejected
    bad = {**SAMPLE_PAYLOAD, "students_placed": 150}
    assert (await client.put("/api/v1/placements", headers=faculty, json=bad)).status_code == 400

    # Faculty creates placement record
    res = await client.put("/api/v1/placements", headers=faculty, json=SAMPLE_PAYLOAD)
    assert res.status_code == 200
    data = res.json()
    assert data["placement_rate"] == 85.0
    assert len(data["kpis"]) == 6
    assert data["kpis"][0]["key"] == "placement_rate"
    assert data["kpis"][0]["value"] == "85.0%"
    assert data["bar_chart"]["chart_type"] == "bar"
    assert len(data["bar_chart"]["data"]) == 4
    assert data["company_bar_chart"]["data"][0]["name"] == "Infosys"
    assert data["pie_chart"]["chart_type"] == "pie"
    assert len(data["pie_chart"]["data"]) == 3
    assert data["placed_vs_unplaced_pie"]["data"] == [
        {"name": "Placed", "value": 102, "extra": {}},
        {"name": "Unplaced / Higher Studies", "value": 18, "extra": {}},
    ]

    # Student can read list & summary for presentation
    listed = await client.get("/api/v1/placements?department=Information%20Technology", headers=student)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    summary = await client.get("/api/v1/placements/summary", headers=student)
    assert summary.status_code == 200
    assert summary.json()["id"] == data["id"]

    # Upsert updates existing record instead of duplicating
    updated_payload = {**SAMPLE_PAYLOAD, "students_placed": 108, "total_offers": 140}
    upd = await client.put("/api/v1/placements", headers=admin, json=updated_payload)
    assert upd.status_code == 200
    assert upd.json()["id"] == data["id"]
    assert upd.json()["placement_rate"] == 90.0

    # Only admin can delete
    pid = data["id"]
    assert (await client.delete(f"/api/v1/placements/{pid}", headers=faculty)).status_code == 403
    assert (await client.delete(f"/api/v1/placements/{pid}", headers=admin)).status_code == 204
    assert (await client.get(f"/api/v1/placements/{pid}", headers=admin)).status_code == 404
