from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ProjectCreate(BaseModel):
    share_on_feed: bool = False
    title: str = Field(..., min_length=2, max_length=200)
    description: str = Field(default="", max_length=3000)
    tech_stack: list[str] = Field(default_factory=list)
    repo_url: str | None = Field(default=None, max_length=500)
    live_url: str | None = Field(default=None, max_length=500)


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    description: str
    tech_stack: list[str]
    repo_url: str | None = None
    live_url: str | None = None
    shared_at: datetime | None = None
    created_at: datetime


class AchievementCreate(BaseModel):
    share_on_feed: bool = False
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(default="award", max_length=80)
    issuer: str = Field(default="", max_length=150)
    description: str = Field(default="", max_length=2000)
    achieved_on: str | None = Field(default=None, max_length=32)
    image_url: str | None = Field(default=None, max_length=500)


class AchievementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    category: str
    issuer: str
    description: str
    achieved_on: str | None = None
    image_url: str | None = None
    shared_at: datetime | None = None
    created_at: datetime


Programme = Literal["B.E.", "B.Tech", "M.E.", "M.Tech", "PhD", "Other"]


class StudentProfileUpdate(BaseModel):
    programme: Programme | None = None
    department: str | None = Field(default=None, min_length=2, max_length=120)
    year_of_study: int | None = Field(default=None, ge=1, le=6)
    batch: str | None = Field(default=None, max_length=20)
    cgpa: float | None = Field(default=None, ge=0.0, le=10.0)
    headline: str | None = Field(default=None, max_length=200)
    bio: str | None = Field(default=None, max_length=3000)
    skills: list[str] | None = None
    github_url: str | None = Field(default=None, max_length=500)
    linkedin_url: str | None = Field(default=None, max_length=500)
    portfolio_url: str | None = Field(default=None, max_length=500)
    avatar_url: str | None = Field(default=None, max_length=500)
    resume_summary: str | None = Field(default=None, max_length=4000)


class StudentPortfolioOut(BaseModel):
    programme: Programme | None = None
    id: str
    user_id: str
    full_name: str
    email: str
    roll_number: str
    department: str
    year_of_study: int
    batch: str | None = None
    cgpa: float | None = None
    headline: str
    bio: str
    skills: list[str]
    github_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    avatar_url: str | None = None
    resume_summary: str
    updated_at: datetime
    projects: list[ProjectOut] = Field(default_factory=list)
    achievements: list[AchievementOut] = Field(default_factory=list)


class PeerAchievementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    category: str
    issuer: str
    description: str
    achieved_on: str | None = None


class PeerStudentSummaryOut(BaseModel):
    student_id: str
    full_name: str
    department: str
    programme: str | None = None
    year_of_study: int
    batch: str | None = None
    headline: str
    skills: list[str] = Field(default_factory=list)
    avatar_url: str | None = None
    github_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    project_count: int = 0
    achievement_count: int = 0


class PeerPortfolioOut(BaseModel):
    student_id: str
    full_name: str
    department: str
    programme: str | None = None
    year_of_study: int
    batch: str | None = None
    headline: str
    bio: str
    skills: list[str] = Field(default_factory=list)
    avatar_url: str | None = None
    github_url: str | None = None
    linkedin_url: str | None = None
    portfolio_url: str | None = None
    projects: list[ProjectOut] = Field(default_factory=list)
    achievements: list[PeerAchievementOut] = Field(default_factory=list)
