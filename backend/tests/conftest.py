import os
from collections.abc import AsyncGenerator

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

os.environ.setdefault(
    "ALLOWED_REGISTRATION_DEPARTMENTS",
    "Information Technology,Computer Science,CSE,Electronics,Data Science,Mechanical Engineering",
)

from app.core.deps import get_db
from app.db.base import Base
from app.main import app

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "sqlite+aiosqlite:///:memory:",
)


@pytest_asyncio.fixture
async def db_engine():
    engine = create_async_engine(TEST_DATABASE_URL, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest_asyncio.fixture
async def db_session(db_engine) -> AsyncGenerator[AsyncSession, None]:
    session_factory = async_sessionmaker(
        db_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    async with session_factory() as session:
        yield session


@pytest_asyncio.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def isolate_uploads(monkeypatch, tmp_path):
    """Never send test fixtures to the configured Cloudinary account."""
    from pydantic import SecretStr
    from app.services import image_storage
    monkeypatch.delenv("VERCEL", raising=False)
    monkeypatch.delenv("VERCEL_ENV", raising=False)
    settings = image_storage.get_settings().model_copy(update={
        "environment": "test", "cloudinary_cloud_name": "",
        "cloudinary_api_key": "", "cloudinary_api_secret": SecretStr(""),
    })
    monkeypatch.setattr(image_storage, "get_settings", lambda: settings)
    monkeypatch.setattr(image_storage, "get_uploads_dir", lambda: tmp_path)
