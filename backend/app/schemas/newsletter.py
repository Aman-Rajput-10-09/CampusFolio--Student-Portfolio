from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator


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

    @model_validator(mode="after")
    def validate_scope(self) -> "NewsletterCreateRequest":
        if self.scope == "department" and (not self.department or not self.department.strip()):
            raise ValueError("department is required when scope is 'department'")
        if self.scope == "college":
            self.department = None
        return self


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
    created_at: datetime
