from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.deps import get_db, require_roles
from app.models.profile import StudentProfile
from app.models.user import AccountStatus, User, UserRole
from app.schemas.faculty import RagQueryRequest, RagQueryResponse, StudentSummaryOut
from app.schemas.portfolio import StudentPortfolioOut
from app.services.portfolio_service import serialize_portfolio
from app.services.rag_service import retrieve_top_students_rag

router = APIRouter(prefix="/faculty", tags=["faculty"])


@router.get("/students", response_model=list[StudentSummaryOut])
async def search_students(
    q: str | None = Query(default=None, description="Keyword search across name, roll, headline, bio, skills, projects"),
    department: str | None = Query(default=None),
    year_of_study: int | None = Query(default=None, ge=1, le=6),
    batch: str | None = Query(default=None),
    min_cgpa: float | None = Query(default=None, ge=0.0, le=10.0),
    skill: str | None = Query(default=None),
    _: User = Depends(require_roles(UserRole.FACULTY, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[StudentSummaryOut]:
    stmt = (
        select(StudentProfile)
        .join(User, User.id == StudentProfile.user_id)
        .options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.projects),
            selectinload(StudentProfile.achievements),
        )
        .where(User.status == AccountStatus.ACTIVE)
        .order_by(StudentProfile.cgpa.desc().nulls_last(), User.full_name.asc())
    )
    if department and department.strip():
        stmt = stmt.where(StudentProfile.department.ilike(f"%{department.strip()}%"))
    if year_of_study is not None:
        stmt = stmt.where(StudentProfile.year_of_study == year_of_study)
    if batch and batch.strip():
        stmt = stmt.where(StudentProfile.batch == batch.strip())
    if min_cgpa is not None:
        stmt = stmt.where(StudentProfile.cgpa >= min_cgpa)

    result = await db.execute(stmt)
    profiles = list(result.scalars().all())

    if skill and skill.strip():
        s_needle = skill.strip().lower()
        profiles = [
            p
            for p in profiles
            if any(s_needle in sk.lower() for sk in (p.skills or []))
        ]

    if q and q.strip():
        needle = q.strip().lower()
        filtered: list[StudentProfile] = []
        for p in profiles:
            haystack = " ".join(
                [
                    p.user.full_name,
                    p.user.email,
                    p.roll_number,
                    p.department,
                    p.headline,
                    p.bio,
                    p.resume_summary,
                    " ".join(p.skills or []),
                    " ".join(f"{pr.title} {pr.description} {' '.join(pr.tech_stack or [])}" for pr in p.projects),
                    " ".join(f"{ac.title} {ac.description}" for ac in p.achievements),
                ]
            ).lower()
            if needle in haystack:
                filtered.append(p)
        profiles = filtered

    return [
        StudentSummaryOut(
            student_id=p.user_id,
            profile_id=p.id,
            full_name=p.user.full_name,
            avatar_url=p.avatar_url,
            email=p.user.email,
            roll_number=p.roll_number,
            department=p.department,
            year_of_study=p.year_of_study,
            batch=p.batch,
            cgpa=p.cgpa,
            headline=p.headline,
            skills=list(p.skills or []),
            project_count=len(p.projects),
            achievement_count=len(p.achievements),
        )
        for p in profiles
    ]


@router.get("/students/{student_id}", response_model=StudentPortfolioOut)
async def get_student_detail(
    student_id: str,
    _: User = Depends(require_roles(UserRole.FACULTY, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> StudentPortfolioOut:
    result = await db.execute(
        select(StudentProfile)
        .join(User, User.id == StudentProfile.user_id)
        .options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.projects),
            selectinload(StudentProfile.achievements),
        )
        .where(
            StudentProfile.user_id == student_id,
            User.status == AccountStatus.ACTIVE,
        )
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active student portfolio not found",
        )
    return serialize_portfolio(profile)


@router.post("/rag/query", response_model=RagQueryResponse)
async def rag_query_students(
    payload: RagQueryRequest,
    _: User = Depends(require_roles(UserRole.FACULTY, UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> RagQueryResponse:
    data = await retrieve_top_students_rag(
        db,
        query=payload.query,
        top_k=payload.top_k,
        department=payload.department,
        year_of_study=payload.year_of_study,
        min_cgpa=payload.min_cgpa,
    )
    return RagQueryResponse.model_validate(data)
