import uuid
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from pydantic import SecretStr

from app.core.config import get_settings, get_uploads_dir
from app.core.security import create_access_token
from app.models.profile import StudentProfile
from app.models.user import AccountStatus, User, UserRole
from app.services.image_storage import delete_image, extract_cloud_public_id

# Minimal valid 1x1 PNG bytes
PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n"
    b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
    b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\x18\xdd\x8d\xb0"
    b"\x00\x00\x00\x00IEND\xaeB`\x82"
)


async def _student_headers(db) -> tuple[User, dict[str, str]]:
    uid = uuid.uuid4().hex[:8]
    user = User(
        full_name="Avatar Test",
        email=f"avatar-{uid}@univ.edu",
        role=UserRole.STUDENT,
        password_hash="unused",
        status=AccountStatus.ACTIVE,
    )
    user.student_profile = StudentProfile(department="Information Technology", roll_number=f"UE-{uid}")
    db.add(user)
    await db.commit()
    token = create_access_token({"sub": user.id, "role": user.role.value})
    return user, {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_replacing_avatar_deletes_old_local_file(client, db_session, tmp_path, monkeypatch):
    monkeypatch.setattr("app.services.image_storage.get_uploads_dir", lambda: tmp_path)
    _, headers = await _student_headers(db_session)

    # First upload via /auth/me/avatar
    r1 = await client.post(
        "/api/v1/auth/me/avatar",
        headers=headers,
        files={"file": ("first.png", PNG_BYTES, "image/png")},
    )
    assert r1.status_code == 200
    first_url = r1.json()["avatar_url"]
    first_path = tmp_path / first_url.split("/uploads/")[1]
    assert first_path.is_file()

    # Replace via /students/me/avatar -> old file deleted, new file kept
    r2 = await client.post(
        "/api/v1/students/me/avatar",
        headers=headers,
        files={"file": ("second.png", PNG_BYTES, "image/png")},
    )
    assert r2.status_code == 200
    second_url = r2.json()["avatar_url"]
    second_path = tmp_path / second_url.split("/uploads/")[1]
    assert second_url != first_url
    assert not first_path.exists()
    assert second_path.is_file()

    # Switch to a preset portrait via PATCH /auth/me/avatar -> second uploaded file deleted
    r3 = await client.patch(
        "/api/v1/auth/me/avatar",
        headers=headers,
        json={"avatar_url": "/assets/portraits/dev.svg"},
    )
    assert r3.status_code == 200
    assert not second_path.exists()
    assert r3.json()["avatar_url"] == "/assets/portraits/dev.svg"


@pytest.mark.asyncio
async def test_delete_image_cloudinary_destroy(monkeypatch):
    token = "a" * 32
    cloud = "demo-cloud"
    url = f"https://res.cloudinary.com/{cloud}/image/upload/v123456/campusfolio/avatars/{token}.png"
    cert_url = f"https://res.cloudinary.com/{cloud}/image/upload/v123456/campusfolio/certificates/{token}.png"

    fake_settings = get_settings().model_copy(update={
        "cloudinary_cloud_name": cloud,
        "cloudinary_api_key": "key123",
        "cloudinary_api_secret": SecretStr("secret456"),
    })
    monkeypatch.setattr("app.services.image_storage.get_settings", lambda: fake_settings)

    assert extract_cloud_public_id(url, purpose="avatars") == f"campusfolio/avatars/{token}"
    # Wrong folder must NOT match avatars
    assert extract_cloud_public_id(cert_url, purpose="avatars") is None
    # External URL must NOT match
    assert extract_cloud_public_id("https://example.com/pic.png", purpose="avatars") is None

    fake_resp = MagicMock()
    fake_resp.raise_for_status = MagicMock()
    fake_resp.json.return_value = {"result": "ok"}

    mock_post = AsyncMock(return_value=fake_resp)
    mock_client = AsyncMock()
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = False
    mock_client.post = mock_post

    with patch("app.services.image_storage.httpx.AsyncClient", return_value=mock_client):
        assert await delete_image(url, purpose="avatars") is True
        assert mock_post.await_count == 1
        called_url = mock_post.await_args.args[0]
        called_data = mock_post.await_args.kwargs["data"]
        assert called_url == f"https://api.cloudinary.com/v1_1/{cloud}/image/destroy"
        assert called_data["public_id"] == f"campusfolio/avatars/{token}"
        assert "signature" in called_data
        # Wrong folder is ignored without calling Cloudinary
        assert await delete_image(cert_url, purpose="avatars") is False
        assert mock_post.await_count == 1
