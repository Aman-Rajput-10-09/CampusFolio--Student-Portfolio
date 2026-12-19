import asyncio
import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import AsyncSessionLocal
from app.models.newsletter import Newsletter
from app.models.user import User, UserRole
from app.services.newsletter_agents import PaginationAgent

DATA_FILE = Path(__file__).resolve().parents[1] / "data" / "uiet_it_newsletter_2024_25.json"


async def import_template_newsletter(db: AsyncSession, json_path: Path = DATA_FILE) -> Newsletter:
    raw = json.loads(json_path.read_text(encoding="utf-8"))
    pages = PaginationAgent.recompute_toc_and_numbering(raw["pages"])

    # Remove previous copy with the exact same title & academic year to keep it idempotent
    existing = (
        await db.execute(
            select(Newsletter).where(
                Newsletter.title == raw["title"],
                Newsletter.academic_year == raw["academic_year"],
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        await db.delete(existing)
        await db.flush()

    admin = (
        await db.execute(select(User).where(User.role == UserRole.ADMIN).limit(1))
    ).scalar_one_or_none()

    newsletter = Newsletter(
        title=raw["title"],
        subtitle=raw["subtitle"],
        academic_year=raw["academic_year"],
        scope=raw.get("scope", "department"),
        department=raw.get("department", "Information Technology"),
        theme=raw.get("theme", "uiet_dark"),
        editor_note=raw.get("editor_note", ""),
        selected_student_ids=[],
        snapshot_data={
            "stats": {
                "student_count": 30,
                "department_count": 1,
                "project_count": 12,
                "achievement_count": 18,
                "avg_cgpa": 9.0,
                "top_skills": ["AI/ML", "Open Source", "Robotics", "NLP", "IIoT", "Full-Stack"],
            },
            "spotlight": None,
            "departments": [],
            "pages": pages,
        },
        created_by_id=admin.id if admin else None,
    )
    db.add(newsletter)
    await db.commit()
    await db.refresh(newsletter)
    return newsletter


async def main() -> None:
    async with AsyncSessionLocal() as session:
        n = await import_template_newsletter(session)
        print(
            f"[OK] Imported '{n.title}' ({n.academic_year}) with "
            f"{len(n.snapshot_data['pages'])} slides (id={n.id})"
        )


if __name__ == "__main__":
    asyncio.run(main())
