import uuid
from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class PlacementStatistic(Base):
    __tablename__ = "placement_statistics"
    __table_args__ = (
        UniqueConstraint("academic_year", "department", name="uq_placement_year_dept"),
    )

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    academic_year: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    department: Mapped[str] = mapped_column(
        String(120), index=True, default="Information Technology", nullable=False
    )

    total_students: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    students_placed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_offers: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    highest_package_lpa: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    average_package_lpa: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    median_package_lpa: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    recruiting_companies: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    on_campus_placed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    off_campus_placed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    male_placed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    female_placed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    male_offers: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    female_offers: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Multi-bar comparison dataset (5+ bars): [{"label": "2024-25", "on_campus": 24, "off_campus": 42, "average": 9.1}, ...]
    yearly_comparison: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    # Bar chart dataset: [{"range": "20+ LPA", "count": 6}, ...]
    package_distribution: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    # Pie chart dataset: [{"sector": "Product / SaaS", "count": 28}, ...]
    sector_breakdown: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    # Optional highlights table / bar chart: [{"company": "Google", "offers": 3, "ctc_lpa": 32.0}, ...]
    company_highlights: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)

    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    updated_by_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )
