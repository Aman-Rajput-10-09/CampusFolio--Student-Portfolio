import pytest
from httpx import AsyncClient

from app.core.config import get_settings


@pytest.mark.asyncio
async def test_student_registration_restricted_to_configured_departments(
    client: AsyncClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("ALLOWED_REGISTRATION_DEPARTMENTS", "Information Technology")
    get_settings.cache_clear()
    try:
        opts = await client.get("/api/v1/auth/registration-options")
        assert opts.status_code == 200
        assert opts.json() == {"departments": ["Information Technology"]}

        # Non-IT student is rejected
        rejected = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "cse.student@univ.edu",
                "full_name": "CSE Student",
                "password": "Password123!",
                "role": "student",
                "department": "Computer Science",
                "roll_number": "CS2026-999",
                "year_of_study": 2,
            },
        )
        assert rejected.status_code == 400
        assert "Information Technology" in rejected.json()["detail"]

        # IT student succeeds (case-insensitive check)
        ok = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "it.student@univ.edu",
                "full_name": "IT Student",
                "password": "Password123!",
                "role": "student",
                "department": "information technology",
                "roll_number": "UE268001",
                "year_of_study": 1,
            },
        )
        assert ok.status_code == 201
    finally:
        get_settings.cache_clear()
