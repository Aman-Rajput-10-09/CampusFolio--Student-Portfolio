from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

PageType = Literal[
    "cover",
    "toc",
    "about",
    "chart_stats",
    "spotlight",
    "achievement_page",
    "editorial_message",
    "event_gallery",
    "faculty_directory",
    "student_publication",
    "doctoral_achievement",
    "placement_stats",
    "event_contributions",
    "back_cover",
]


class NewsletterStudentOption(BaseModel):
    student_id: str
    full_name: str
    email: str
    roll_number: str
    department: str
    year_of_study: int
    cgpa: float | None = None
    headline: str
    skills: list[str] = Field(default_factory=list)
    project_count: int = 0
    achievement_count: int = 0


class NewsletterOptionsOut(BaseModel):
    departments: list[str]
    total_active_students: int
    students: list[NewsletterStudentOption]


class NewsletterCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=220)
    subtitle: str = Field(
        default="Celebrating innovation, research, and student achievements across the year.",
        max_length=400,
    )
    academic_year: str = Field(..., min_length=4, max_length=40)
    scope: Literal["college", "department"] = "college"
    department: str | None = Field(default=None, max_length=120)
    theme: Literal["uiet_dark", "editorial", "modern", "classic"] = "uiet_dark"
    editor_note: str = Field(default="", max_length=3000)
    selected_student_ids: list[str] | None = None
    students_per_page: int = Field(default=2, ge=1, le=6)
    top_n: int | None = Field(default=None, ge=1, le=100)
    include_charts: bool = True
    include_spotlight: bool = False
    include_faculty: bool = True
    include_publications: bool = True
    include_placements: bool = False

    @model_validator(mode="after")
    def validate_scope(self) -> "NewsletterCreateRequest":
        if self.scope == "department" and (not self.department or not self.department.strip()):
            raise ValueError("department is required when scope is 'department'")
        if self.scope == "college":
            self.department = None
        return self


class NewsletterPageCreateRequest(BaseModel):
    type: PageType
    title: str = Field(..., min_length=2, max_length=200)
    data: dict[str, Any] = Field(default_factory=dict)
    insert_at: int | None = Field(default=None, ge=0)


class NewsletterPageUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    data: dict[str, Any] | None = None


class NewsletterPageReorderRequest(BaseModel):
    page_ids: list[str] = Field(..., min_length=1)


class MediaAssetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    content_type: str
    size_bytes: int
    category: str
    caption: str
    url: str
    created_at: datetime


class NewsletterSummaryOut(BaseModel):
    id: str
    title: str
    subtitle: str
    academic_year: str
    scope: str
    department: str | None = None
    theme: str
    student_count: int
    project_count: int
    achievement_count: int
    page_count: int = 0
    created_at: datetime


class NewsletterDetailOut(BaseModel):
    id: str
    title: str
    subtitle: str
    academic_year: str
    scope: str
    department: str | None = None
    theme: str
    editor_note: str
    selected_student_ids: list[str]
    snapshot: dict[str, Any]
    pages: list[dict[str, Any]] = Field(default_factory=list)
    created_at: datetime
