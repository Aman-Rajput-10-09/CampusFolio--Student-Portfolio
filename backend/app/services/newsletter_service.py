from collections import defaultdict

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.newsletter import Newsletter
from app.models.profile import StudentProfile
from app.models.user import AccountStatus, User
from app.schemas.newsletter import (
    NewsletterCreateRequest,
    NewsletterDetailOut,
    NewsletterOptionsOut,
    NewsletterStudentOption,
    NewsletterSummaryOut,
)


def _serialize_student_for_snapshot(profile: StudentProfile) -> dict:
    return {
        "student_id": profile.user_id,
        "full_name": profile.user.full_name,
        "email": profile.user.email,
        "roll_number": profile.roll_number,
        "department": profile.department,
        "year_of_study": profile.year_of_study,
        "cgpa": profile.cgpa,
        "headline": profile.headline,
        "bio": profile.bio,
        "resume_summary": profile.resume_summary,
        "skills": list(profile.skills or []),
        "github_url": profile.github_url,
        "linkedin_url": profile.linkedin_url,
        "projects": [
            {
                "id": p.id,
                "title": p.title,
                "description": p.description,
                "tech_stack": list(p.tech_stack or []),
                "repo_url": p.repo_url,
                "live_url": p.live_url,
            }
            for p in profile.projects
        ],
        "achievements": [
            {
                "id": a.id,
                "title": a.title,
                "category": a.category,
                "issuer": a.issuer,
                "description": a.description,
                "achieved_on": a.achieved_on,
            }
            for a in profile.achievements
        ],
    }


def _to_detail_out(n: Newsletter) -> NewsletterDetailOut:
    return NewsletterDetailOut(
        id=n.id,
        title=n.title,
        subtitle=n.subtitle,
        academic_year=n.academic_year,
        scope=n.scope,
        department=n.department,
        theme=n.theme,
        editor_note=n.editor_note,
        selected_student_ids=list(n.selected_student_ids or []),
        snapshot=n.snapshot_data or {},
        created_at=n.created_at,
    )


def _to_summary_out(n: Newsletter) -> NewsletterSummaryOut:
    stats = (n.snapshot_data or {}).get("stats", {})
    return NewsletterSummaryOut(
        id=n.id,
        title=n.title,
        subtitle=n.subtitle,
        academic_year=n.academic_year,
        scope=n.scope,
        department=n.department,
        theme=n.theme,
        student_count=int(stats.get("student_count", 0)),
        project_count=int(stats.get("project_count", 0)),
        achievement_count=int(stats.get("achievement_count", 0)),
        created_at=n.created_at,
    )


async def get_newsletter_options(db: AsyncSession) -> NewsletterOptionsOut:
    stmt = (
        select(StudentProfile)
        .join(User, User.id == StudentProfile.user_id)
        .options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.projects),
            selectinload(StudentProfile.achievements),
        )
        .where(User.status == AccountStatus.ACTIVE)
        .order_by(StudentProfile.department.asc(), StudentProfile.cgpa.desc().nulls_last())
    )
    profiles = list((await db.execute(stmt)).scalars().all())
    departments = sorted({p.department for p in profiles if p.department})
    students = [
        NewsletterStudentOption(
            student_id=p.user_id,
            full_name=p.user.full_name,
            email=p.user.email,
            roll_number=p.roll_number,
            department=p.department,
            year_of_study=p.year_of_study,
            cgpa=p.cgpa,
            headline=p.headline,
            skills=list(p.skills or []),
            project_count=len(p.projects),
            achievement_count=len(p.achievements),
        )
        for p in profiles
    ]
    return NewsletterOptionsOut(
        departments=departments,
        total_active_students=len(profiles),
        students=students,
    )


async def create_newsletter(
    db: AsyncSession,
    admin_user: User,
    payload: NewsletterCreateRequest,
) -> NewsletterDetailOut:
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
    if payload.scope == "department" and payload.department:
        stmt = stmt.where(StudentProfile.department.ilike(payload.department.strip()))

    if payload.selected_student_ids:
        stmt = stmt.where(StudentProfile.user_id.in_(payload.selected_student_ids))

    profiles = list((await db.execute(stmt)).scalars().all())
    if not profiles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active students matched the selected newsletter criteria.",
        )

    # Preserve curated order if admin explicitly picked students, else keep CGPA desc
    if payload.selected_student_ids:
        order_map = {sid: idx for idx, sid in enumerate(payload.selected_student_ids)}
        profiles.sort(key=lambda p: order_map.get(p.user_id, 9999))

    grouped: dict[str, list[dict]] = defaultdict(list)
    total_projects = 0
    total_achievements = 0
    cgpa_values: list[float] = []
    skill_counts: dict[str, int] = defaultdict(int)

    serialized_all: list[dict] = []
    for p in profiles:
        item = _serialize_student_for_snapshot(p)
        serialized_all.append(item)
        grouped[p.department].append(item)
        total_projects += len(item["projects"])
        total_achievements += len(item["achievements"])
        if p.cgpa is not None:
            cgpa_values.append(float(p.cgpa))
        for sk in item["skills"]:
            skill_counts[sk] += 1

    departments_payload = [
        {
            "name": dept_name,
            "student_count": len(dept_students),
            "project_count": sum(len(s["projects"]) for s in dept_students),
            "achievement_count": sum(len(s["achievements"]) for s in dept_students),
            "students": dept_students,
        }
        for dept_name, dept_students in sorted(grouped.items(), key=lambda x: x[0])
    ]

    top_skills = [
        name for name, _ in sorted(skill_counts.items(), key=lambda x: (-x[1], x[0]))[:8]
    ]

    # Spotlight student: highest weighted score (achievements + projects + CGPA)
    spotlight = max(
        serialized_all,
        key=lambda s: (
            (s["cgpa"] or 0.0) * 1.0
            + len(s["achievements"]) * 1.5
            + len(s["projects"]) * 0.8
        ),
    )

    snapshot = {
        "stats": {
            "student_count": len(serialized_all),
            "department_count": len(departments_payload),
            "project_count": total_projects,
            "achievement_count": total_achievements,
            "avg_cgpa": round(sum(cgpa_values) / len(cgpa_values), 2) if cgpa_values else None,
            "top_skills": top_skills,
        },
        "spotlight": spotlight,
        "departments": departments_payload,
    }

    default_note = (
        f"As we reflect on the {payload.academic_year} academic year, we celebrate the ingenuity, "
        f"collaboration, and scholarly dedication of {len(serialized_all)} remarkable student(s) "
        f"who completed {total_projects} project(s) and earned {total_achievements} recognition(s)."
    )

    newsletter = Newsletter(
        title=payload.title.strip(),
        subtitle=payload.subtitle.strip(),
        academic_year=payload.academic_year.strip(),
        scope=payload.scope,
        department=payload.department.strip() if payload.department else None,
        theme=payload.theme,
        editor_note=(payload.editor_note or "").strip() or default_note,
        selected_student_ids=[p.user_id for p in profiles],
        snapshot_data=snapshot,
        created_by_id=admin_user.id,
    )
    db.add(newsletter)
    await db.commit()
    await db.refresh(newsletter)
    return _to_detail_out(newsletter)


async def list_newsletters(db: AsyncSession) -> list[NewsletterSummaryOut]:
    res = await db.execute(select(Newsletter).order_by(Newsletter.created_at.desc()))
    return [_to_summary_out(n) for n in res.scalars().all()]


async def get_newsletter_by_id(db: AsyncSession, newsletter_id: str) -> NewsletterDetailOut:
    res = await db.execute(select(Newsletter).where(Newsletter.id == newsletter_id))
    newsletter = res.scalar_one_or_none()
    if newsletter is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Newsletter not found",
        )
    return _to_detail_out(newsletter)


async def delete_newsletter(db: AsyncSession, newsletter_id: str) -> None:
    res = await db.execute(select(Newsletter).where(Newsletter.id == newsletter_id))
    newsletter = res.scalar_one_or_none()
    if newsletter is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Newsletter not found",
        )
    await db.delete(newsletter)
    await db.commit()
