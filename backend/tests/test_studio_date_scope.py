import pytest
from fastapi import HTTPException

from app.services.studio_agents import _filter_students_by_date, resolve_date_range


def test_resolve_date_range_modes() -> None:
    assert resolve_date_range("all", "2026-27") == (None, None)
    assert resolve_date_range("this_year", "2026-27") == ("2026-07-01", "2027-06-30")
    assert resolve_date_range("this_year", "2025-2026") == ("2025-07-01", "2026-06-30")
    assert resolve_date_range("this_year", "2026") == ("2026-01-01", "2026-12-31")
    assert resolve_date_range("custom", "2026-27", "2026-08-01", "2026-12-31") == (
        "2026-08-01",
        "2026-12-31",
    )
    with pytest.raises(HTTPException):
        resolve_date_range("custom", "2026-27", "2027-01-01", "2026-01-01")


def test_filter_students_by_date_keeps_matching_records_only() -> None:
    students = [
        {
            "student_id": "s1",
            "full_name": "Aman Anand",
            "projects": [
                {"id": "p-old", "title": "Old Project", "created_at": "2024-03-10T12:00:00+00:00"},
                {"id": "p-new", "title": "New Project", "created_at": "2026-09-15T12:00:00+00:00"},
            ],
            "achievements": [
                {"id": "a-old", "title": "Old Award", "achieved_on": "2024-05", "created_at": "2026-08-01T00:00:00+00:00"},
                {"id": "a-new", "title": "New Award", "achieved_on": "2026-11", "created_at": "2026-11-05T00:00:00+00:00"},
            ],
        }
    ]
    scoped = _filter_students_by_date(students, "2026-07-01", "2027-06-30")
    assert [p["id"] for p in scoped[0]["projects"]] == ["p-new"]
    assert [a["id"] for a in scoped[0]["achievements"]] == ["a-new"]

    all_data = _filter_students_by_date(students, None, None)
    assert len(all_data[0]["projects"]) == 2
    assert len(all_data[0]["achievements"]) == 2
