import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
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
    theme: Mapped[str] = mapped_column(String(32), default="uiet_dark", nullable=False)
    editor_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    selected_student_ids: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    snapshot_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)

    # Studio v2 publishing & canvas fields (backward-compatible)
    status: Mapped[str] = mapped_column(String(24), default="draft", index=True, nullable=False)
    schema_version: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    doc_version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    document_data: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    published_snapshot: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    created_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )


class NewsletterRevision(Base):
    __tablename__ = "newsletter_revisions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    newsletter_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("newsletters.id", ondelete="CASCADE"), index=True, nullable=False
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    summary: Mapped[str] = mapped_column(String(300), default="Saved revision", nullable=False)
    document_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )


class NewsletterTemplate(Base):
    __tablename__ = "newsletter_templates"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    category: Mapped[str] = mapped_column(String(60), index=True, default="custom", nullable=False)
    description: Mapped[str] = mapped_column(String(400), default="", nullable=False)
    page_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    is_system: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )


class NewsletterExportJob(Base):
    __tablename__ = "newsletter_export_jobs"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    newsletter_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("newsletters.id", ondelete="CASCADE"), index=True, nullable=False
    )
    status: Mapped[str] = mapped_column(String(24), default="queued", nullable=False)
    progress: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    pdf_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    page_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class NewsletterSubmission(Base):
    __tablename__ = "newsletter_submissions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    author_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    department: Mapped[str] = mapped_column(String(120), index=True)
    academic_year: Mapped[str] = mapped_column(String(40), index=True)
    section: Mapped[str] = mapped_column(String(60))
    title: Mapped[str] = mapped_column(String(200))
    credit: Mapped[str] = mapped_column(String(220))
    body: Mapped[str] = mapped_column(Text)
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    evidence: Mapped[str] = mapped_column(String(500), default="")
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)
    feedback: Mapped[str] = mapped_column(Text, default="")
    reviewed_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    version: Mapped[int] = mapped_column(Integer, default=1)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)
    __mapper_args__ = {"version_id_col": version}
