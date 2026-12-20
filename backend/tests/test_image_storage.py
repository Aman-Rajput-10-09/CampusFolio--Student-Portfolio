import base64
import hashlib

import httpx
import pytest
from pydantic import SecretStr, ValidationError
from sqlalchemy import select

from app.core.security import create_access_token
from app.models.profile import StudentProfile, FacultyProfile
from app.models.user import AccountStatus, User, UserRole
from app.schemas.studio import EditorialContribution
from app.services import image_storage

PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aB+QAAAAASUVORK5CYII=")
FILE = {"file": ("sample.png", PNG, "image/png")}


async def account(db, role=UserRole.STUDENT):
    user = User(full_name="Test Member", email="member@example.org", password_hash="unused",
                role=role, status=AccountStatus.ACTIVE)
    if role == UserRole.STUDENT:
        user.student_profile = StudentProfile(department="IT", roll_number="001")
    if role == UserRole.FACULTY:
        user.faculty_profile = FacultyProfile(department="IT", employee_id="001")
    db.add(user)
    await db.commit()
    return {"Authorization": "Bearer " + create_access_token({"sub": user.id})}


@pytest.fixture
def cloud(monkeypatch):
    settings = image_storage.get_settings()
    settings.cloudinary_cloud_name = "test-cloud"
    settings.cloudinary_api_key = "demo-key"
    settings.cloudinary_api_secret = SecretStr("demo-secret")
    calls = []

    async def post(self, url, *, data, files):
        assert url == "https://api.cloudinary.com/v1_1/test-cloud/image/upload"
        assert files["file"][1] == PNG
        assert data["api_key"] == "demo-key"
        assert "demo-secret" not in str(data)
        canonical = (f'allowed_formats=jpg,jpeg,png,webp&overwrite=false&public_id={data["public_id"]}'
                     f'&timestamp={data["timestamp"]}demo-secret')
        assert hashlib.sha256(canonical.encode()).hexdigest() == data["signature"]
        calls.append(data["public_id"])
        return httpx.Response(200, request=httpx.Request("POST", url), json={
            "public_id": calls[-1],
            "secure_url": "https://res.cloudinary.com/test-cloud/image/upload/v123/" + calls[-1] + ".png",
        })

    # Intercept only Cloudinary requests, keeping the test API client intact.
    original = httpx.AsyncClient.post

    async def dispatch(self, url, **kwargs):
        if str(url).startswith("https://"):
            return await post(self, url, **kwargs)
        return await original(self, url, **kwargs)

    monkeypatch.setattr(httpx.AsyncClient, "post", dispatch)
    return calls


@pytest.mark.asyncio
@pytest.mark.parametrize("role", [UserRole.STUDENT, UserRole.FACULTY, UserRole.ADMIN])
async def test_avatar_upload_syncs_account_and_profile(client, db_session, role, cloud):
    headers = await account(db_session, role)
    response = await client.post("/api/v1/auth/me/avatar", headers=headers, files=FILE)
    assert response.status_code == 200, response.text
    url = response.json()["avatar_url"]
    assert cloud[0].startswith("campusfolio/avatars/")
    assert image_storage.is_cloud_image(url)
    db_session.expire_all()
    assert (await client.get("/api/v1/auth/me", headers=headers)).json()["avatar_url"] == url
    if role != UserRole.ADMIN:
        model = StudentProfile if role == UserRole.STUDENT else FacultyProfile
        assert await db_session.scalar(select(model.avatar_url)) == url


@pytest.mark.asyncio
async def test_portfolio_images_and_ownership(client, db_session, cloud):
    headers = await account(db_session)
    base = "/api/v1/students/me"
    missing = await client.post(base+"/achievements/no-such-id/image", headers=headers, files=FILE)
    assert missing.status_code == 404 and not cloud
    avatar = await client.post(base+"/avatar", headers=headers, files=FILE)
    item = await client.post(base+"/achievements", headers=headers, json={"title": "Award"})
    certificate = await client.post(base+"/achievements/"+item.json()["id"]+"/image", headers=headers, files=FILE)
    assert cloud[1].startswith("campusfolio/certificates/")
    db_session.expire_all()
    saved = (await client.get(base+"/portfolio", headers=headers)).json()
    assert saved["avatar_url"] == avatar.json()["avatar_url"]
    assert saved["achievements"][0]["image_url"] == certificate.json()["image_url"]


@pytest.mark.asyncio
async def test_newsletter_asset_and_allowlist(client, db_session, cloud):
    headers = await account(db_session, UserRole.ADMIN)
    result = await client.post("/api/v1/admin/media", headers=headers, files=FILE)
    assert result.status_code == 201
    url = result.json()["url"]
    assert (await client.get("/api/v1/admin/media", headers=headers)).json()[0]["url"] == url
    values = dict(section="Editorial", title="Welcome", credit="Team", body="Welcome")
    assert EditorialContribution(**values, photo=url).photo == url
    for bad in [url.replace("test-cloud", "other"), url.replace("newsletter", "certificates"),
                url.replace("https:", "http:"), url + "?x=1"]:
        with pytest.raises(ValidationError):
            EditorialContribution(**values, photo=bad)


@pytest.mark.asyncio
async def test_bad_configuration_and_failure_do_not_save(client, db_session, monkeypatch, tmp_path):
    headers = await account(db_session)
    path = "/api/v1/auth/me/avatar"
    settings = image_storage.get_settings()
    settings.environment = "production"
    assert (await client.post(path, headers=headers, files=FILE)).status_code == 503
    settings.cloudinary_cloud_name = "test"
    settings.cloudinary_api_key = "key"
    settings.cloudinary_api_secret = SecretStr("key")
    assert (await client.post(path, headers=headers, files=FILE)).status_code == 503
    settings.cloudinary_api_secret = SecretStr("demo-secret")
    async def fail(*args, **kwargs):
        raise httpx.ConnectError("private upstream diagnostics")
    request = client.post
    monkeypatch.setattr(httpx.AsyncClient, "post", fail)
    result = await request(path, headers=headers, files=FILE)
    assert result.status_code == 502 and "private" not in result.text
    assert await db_session.scalar(select(User.avatar_url)) is None
    assert not list(tmp_path.iterdir())
    invalid = await request(path, headers=headers, files={"file": ("fake.png", b"not an image", "image/png")})
    assert invalid.status_code == 400
