from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm.exc import StaleDataError

from app.core.deps import get_current_user, get_db, require_roles
from app.models.newsletter import NewsletterSubmission
from app.models.profile import FacultyProfile, StudentProfile
from app.models.user import User, UserRole
from app.services.newsletter_evidence import public_link
from app.services.section_catalog import CATALOG, CLUB, RESEARCH
from app.services.submissions import year_key

router = APIRouter(prefix="/submissions", tags=["newsletter submissions"])
contributor = require_roles(UserRole.STUDENT, UserRole.FACULTY)
editor = require_roles(UserRole.ADMIN)


class SubmissionIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    academic_year: str = Field(min_length=4, max_length=40)
    section: str
    title: str = Field(min_length=1, max_length=200)
    credit: str = Field(max_length=220, default="")
    body: str = Field(max_length=8000, default="")
    details: dict[str, str] = Field(default_factory=dict)
    evidence: str = Field(max_length=500, default="")
    status: Literal["draft", "submitted"] = "draft"
    version: int | None = None

    @model_validator(mode="after")
    def validate_entry(self):
        if self.section not in CLUB and self.section not in RESEARCH:
            raise ValueError("Select a contributor section")
        labels = CATALOG[self.section]["fields"][1:]
        if any(key not in labels or len(value) > 120 for key, value in self.details.items()):
            raise ValueError("Check the section fields and keep each under 121 characters")
        self.details = {name: self.details[name] for name in labels if self.details.get(name)}
        if self.evidence and not public_link(self.evidence):
            raise ValueError("Provide a public HTTP or HTTPS evidence link")
        if self.status == "submitted" and not (self.body and self.credit):
            raise ValueError("Include the credit and story before submitting")
        self.academic_year = year_key(self.academic_year)
        return self


class Decision(BaseModel):
    version: int
    status: Literal["approved", "returned"]
    feedback: str = Field(default="", max_length=1200)


async def department_for(db, user):
    model = StudentProfile if user.role == UserRole.STUDENT else FacultyProfile
    department = await db.scalar(select(model.department).where(model.user_id == user.id))
    if not department or not department.strip():
        raise HTTPException(422, "Complete your department profile before contributing.")
    return department.strip()


async def save(db, entry):
    try:
        await db.commit()
    except StaleDataError:
        await db.rollback()
        raise HTTPException(409, "This submission changed. Refresh and review it again.")
    await db.refresh(entry)
    return entry


@router.get("")
async def dashboard(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    query = select(NewsletterSubmission, User.full_name).join(User, User.id == NewsletterSubmission.author_id)
    if user.role == UserRole.ADMIN:
        query = query.where(NewsletterSubmission.status != "draft")
    else:
        query = query.where(NewsletterSubmission.author_id == user.id)
    rows = await db.execute(query.order_by(NewsletterSubmission.updated_at.desc()))
    return {"catalog": CATALOG, "entries": [{"entry": item, "author": name} for item, name in rows]}


@router.post("", status_code=201)
async def create(payload: SubmissionIn, user: User = Depends(contributor), db: AsyncSession = Depends(get_db)):
    entry = NewsletterSubmission(author_id=user.id, department=await department_for(db, user),
                                 **payload.model_dump(exclude={"version"}))
    db.add(entry)
    return await save(db, entry)


@router.put("/{entry_id}")
async def edit(entry_id: str, payload: SubmissionIn, user: User = Depends(contributor),
               db: AsyncSession = Depends(get_db)):
    entry = await db.get(NewsletterSubmission, entry_id)
    if not entry or entry.author_id != user.id:
        raise HTTPException(404, "Submission not found.")
    if entry.version != payload.version or entry.status not in {"draft", "returned"}:
        raise HTTPException(409, "Only current drafts and returned stories can be edited.")
    entry.department = await department_for(db, user)
    for key, value in payload.model_dump(exclude={"version"}).items():
        setattr(entry, key, value)
    return await save(db, entry)


@router.patch("/{entry_id}/review")
async def review(entry_id: str, payload: Decision, user: User = Depends(editor),
                 db: AsyncSession = Depends(get_db)):
    entry = await db.get(NewsletterSubmission, entry_id)
    if not entry or entry.status == "draft":
        raise HTTPException(404, "Submission not found.")
    if entry.version != payload.version or (entry.status != "submitted" and
            not (entry.status == "approved" and payload.status == "returned")):
        raise HTTPException(409, "Refresh to see the current submission status.")
    if payload.status == "returned" and not payload.feedback.strip():
        raise HTTPException(422, "Explain what the contributor should change.")
    entry.status = payload.status
    entry.feedback = payload.feedback.strip()
    entry.reviewed_by = user.id
    return await save(db, entry)
