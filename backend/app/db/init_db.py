import asyncio

from app.db.base import Base
from app.db.session import engine
import app.models  # noqa: F401


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()
    print("[OK] Database tables created/verified.")


if __name__ == "__main__":
    asyncio.run(init_db())
