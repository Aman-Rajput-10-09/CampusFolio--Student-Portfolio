import asyncio

from sqlalchemy import inspect, text
from sqlalchemy.schema import CreateColumn

from app.models.profile import Achievement, Project

from app.db.base import Base
from app.db.session import engine
import app.models  # noqa: F401


async def init_db() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        columns = await conn.run_sync(lambda db: inspect(db).get_columns("student_profiles"))
        if not any(column["name"] == "programme" for column in columns):
            await conn.execute(text("ALTER TABLE student_profiles ADD COLUMN programme VARCHAR(32)"))
        if not any(column["name"] == "batch" for column in columns):
            await conn.execute(text("ALTER TABLE student_profiles ADD COLUMN batch VARCHAR(20)"))
        user_columns = await conn.run_sync(lambda db: inspect(db).get_columns("users"))
        if not any(column["name"] == "avatar_url" for column in user_columns):
            await conn.execute(text("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500)"))
        notif_columns = await conn.run_sync(lambda db: inspect(db).get_columns("notifications"))
        if not any(column["name"] == "target_role" for column in notif_columns):
            await conn.execute(text("ALTER TABLE notifications ADD COLUMN target_role VARCHAR(20)"))
        for model in (Project, Achievement):
            table = model.__table__
            columns = await conn.run_sync(lambda db: inspect(db).get_columns(table.name))
            if not any(column["name"] == "shared_at" for column in columns):
                definition = CreateColumn(table.c.shared_at).compile(dialect=conn.dialect)
                await conn.execute(text(f"ALTER TABLE {table.name} ADD COLUMN {definition}"))
            for index in table.indexes:
                if "shared_at" in index.columns:
                    await conn.run_sync(lambda db: index.create(db, checkfirst=True))
    await engine.dispose()
    print("[OK] Database tables created/verified.")


if __name__ == "__main__":
    asyncio.run(init_db())
