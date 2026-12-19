from pydantic import BaseModel, Field


class StudentSummaryOut(BaseModel):
    avatar_url: str | None = None
    student_id: str
    profile_id: str
    full_name: str
    email: str
    roll_number: str
    department: str
    year_of_study: int
    batch: str | None = None
    cgpa: float | None = None
    headline: str
    skills: list[str]
    project_count: int
    achievement_count: int


class RagQueryRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=20)
    department: str | None = None
    year_of_study: int | None = Field(default=None, ge=1, le=6)
    batch: str | None = Field(default=None, max_length=20)
    min_cgpa: float | None = Field(default=None, ge=0.0, le=10.0)


class RagSnippetOut(BaseModel):
    source_type: str
    content: str
    score: float


class RagStudentMatchOut(StudentSummaryOut):
    match_score: float
    matched_snippets: list[RagSnippetOut] = Field(default_factory=list)


class RagQueryResponse(BaseModel):
    query: str
    answer: str
    results: list[RagStudentMatchOut] = Field(default_factory=list)
