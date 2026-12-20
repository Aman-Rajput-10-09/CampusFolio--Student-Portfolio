import os

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import get_settings

settings = get_settings()

engine_kwargs: dict[str, object] = {
    "echo": False,
    "pool_pre_ping": True,
    "connect_args": settings.async_database_connect_args,
}

if os.getenv("VERCEL") or os.getenv("VERCEL_ENV"):
    # Small bounded pool reuses TLS connections on warm Vercel containers against Neon's PgBouncer pooler
    engine_kwargs.update(pool_size=2, max_overflow=3, pool_recycle=60)

engine = create_async_engine(
    settings.async_database_url,
    **engine_kwargs,
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)
