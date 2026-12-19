import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Newsletter(Base):
    __tablename__ = "newsletters"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    subtitle: Mapped[str] = mapped_column(String(400), default="", nullable=False)
    academic_year: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    scope: Mapped[str] = mapped_column(String(24), index=True, nullable=False)  # college | department
    department: Mapped[str | None] = mapped_column(String(120), index=True, nullable=True)
    theme: Mapped[str] = mapped_column(String(32), default="editorial", nullable=False)
    editor_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    selected_student_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    snapshot_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
