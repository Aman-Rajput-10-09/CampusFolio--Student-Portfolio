import uuid
from collections import defaultdict

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy.orm.attributes import flag_modified

from app.models.newsletter import Newsletter
from app.models.profile import FacultyProfile, StudentProfile
from app.models.user import AccountStatus, User
from app.schemas.newsletter import (
    NewsletterCreateRequest,
    NewsletterDetailOut,
    NewsletterOptionsOut,
    NewsletterPageCreateRequest,
    NewsletterPageReorderRequest,
    NewsletterPageUpdateRequest,
    NewsletterStudentOption,
    NewsletterSummaryOut,
)
from app.services.newsletter_evidence import is_internship, project_links
from app.services.newsletter_agents import (
    PaginationAgent,
    PlannerAgent,
    compute_overall_score,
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
        "avatar_url": profile.avatar_url,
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
                "image_url": a.image_url,
            }
            for a in profile.achievements
        ],
    }


def _ensure_pages(n: Newsletter) -> list[dict]:
    """Return pages from snapshot_data, auto-synthesizing for legacy newsletters."""
    snap = n.snapshot_data or {}
    pages = snap.get("pages")
    if isinstance(pages, list) and len(pages) > 0:
        return pages

    departments = snap.get("departments", [])
    all_students = [s for d in departments for s in d.get("students", [])]
    return PlannerAgent.build_pages(
        title=n.title,
        subtitle=n.subtitle,
        academic_year=n.academic_year,
        scope=n.scope,
        department=n.department,
        editor_note=n.editor_note,
        stats=snap.get("stats", {}),
        spotlight=snap.get("spotlight"),
        departments_payload=departments,
        all_students=all_students,
        students_per_page=2,
        include_charts=True,
        include_spotlight=True,
    )


def _to_detail_out(n: Newsletter) -> NewsletterDetailOut:
    snap = dict(n.snapshot_data or {})
    pages = _ensure_pages(n)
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
        snapshot=snap,
        pages=pages,
        created_at=n.created_at,
    )


def _to_summary_out(n: Newsletter) -> NewsletterSummaryOut:
    snap = n.snapshot_data or {}
    stats = snap.get("stats", {})
    pages = snap.get("pages") or []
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
        page_count=len(pages),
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

    # Compute holistic overall score (projects + achievements + publications + internships + skills + CGPA)
    serialized_all: list[dict] = []
    for p in profiles:
        item = _serialize_student_for_snapshot(p)
        # The legacy wizard has no approval UI. Leave internships to Studio.
        item["projects"] = [project for project in item["projects"] if project_links(project)]
        item["achievements"] = [award for award in item["achievements"] if not is_internship(award)]
        if payload.top_n or payload.include_spotlight:
            item["overall_score"] = compute_overall_score(item)
        serialized_all.append(item)

    if payload.selected_student_ids:
        order_map = {sid: idx for idx, sid in enumerate(payload.selected_student_ids)}
        serialized_all.sort(key=lambda s: order_map.get(s["student_id"], 9999))
    elif payload.top_n or payload.include_spotlight:
        serialized_all.sort(
            key=lambda s: (-s["overall_score"], -(s["cgpa"] or 0.0), s["full_name"])
        )
        if payload.top_n is not None and payload.top_n > 0:
            serialized_all = serialized_all[: payload.top_n]

    else:
        serialized_all.sort(key=lambda s: (s["full_name"].casefold(), s["student_id"]))

    grouped: dict[str, list[dict]] = defaultdict(list)
    total_projects = 0
    total_achievements = 0
    cgpa_values: list[float] = []
    skill_counts: dict[str, int] = defaultdict(int)

    for item in serialized_all:
        grouped[item["department"]].append(item)
        total_projects += len(item["projects"])
        total_achievements += len(item["achievements"])
        if item["cgpa"] is not None:
            cgpa_values.append(float(item["cgpa"]))
        for sk in item["skills"]:
            skill_counts[sk] += 1

    # Pull real faculty directory from PostgreSQL
    fac_stmt = (
        select(FacultyProfile)
        .join(User, User.id == FacultyProfile.user_id)
        .options(selectinload(FacultyProfile.user))
        .where(User.status == AccountStatus.ACTIVE)
    )
    if payload.scope == "department" and payload.department:
        fac_stmt = fac_stmt.where(FacultyProfile.department.ilike(payload.department.strip()))
    fac_profiles = list((await db.execute(fac_stmt)).scalars().all())
    fac_by_role: dict[str, list[str]] = defaultdict(list)
    lead_avatar = None
    for fp in fac_profiles:
        role_label = fp.designation or "Faculty"
        if "coordinator" in role_label.lower() and lead_avatar is None:
            lead_avatar = fp.avatar_url
        fac_by_role[role_label].append(fp.user.full_name)
    faculty_groups = [
        {
            "role": role,
            "members": members,
            "lead_avatar": lead_avatar if "coordinator" in role.lower() else None,
        }
        for role, members in fac_by_role.items()
    ]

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

    # Spotlight is the #1 overall holistic scorer
    spotlight = serialized_all[0] if payload.include_spotlight else None

    stats = {
        "student_count": len(serialized_all),
        "department_count": len(departments_payload),
        "project_count": total_projects,
        "achievement_count": total_achievements,
        "avg_cgpa": round(sum(cgpa_values) / len(cgpa_values), 2) if cgpa_values else None,
        "top_skills": top_skills,
    }

    default_note = (
        f"This {payload.academic_year} edition features {len(serialized_all)} students, "
        f"{total_projects} projects and {total_achievements} achievements."
    )
    final_note = (payload.editor_note or "").strip() or default_note

    pages = PlannerAgent.build_pages(
        title=payload.title.strip(),
        subtitle=payload.subtitle.strip(),
        academic_year=payload.academic_year.strip(),
        scope=payload.scope,
        department=payload.department.strip() if payload.department else None,
        editor_note=final_note,
        stats=stats,
        spotlight=spotlight,
        departments_payload=departments_payload,
        all_students=serialized_all,
        students_per_page=payload.students_per_page,
        include_charts=payload.include_charts,
        include_spotlight=payload.include_spotlight,
        faculty_groups=faculty_groups if payload.include_faculty else None,
        include_publications=payload.include_publications,
        include_placements=payload.include_placements,
    )

    snapshot = {
        "stats": stats,
        "spotlight": spotlight,
        "departments": departments_payload,
        "pages": pages,
    }

    newsletter = Newsletter(
        title=payload.title.strip(),
        subtitle=payload.subtitle.strip(),
        academic_year=payload.academic_year.strip(),
        scope=payload.scope,
        department=payload.department.strip() if payload.department else None,
        theme=payload.theme,
        editor_note=final_note,
        selected_student_ids=[s["student_id"] for s in serialized_all],
        snapshot_data=snapshot,
        created_by_id=admin_user.id,
    )
    db.add(newsletter)
    await db.commit()
    await db.refresh(newsletter)
    return _to_detail_out(newsletter)


async def _get_newsletter_model(db: AsyncSession, newsletter_id: str) -> Newsletter:
    res = await db.execute(select(Newsletter).where(Newsletter.id == newsletter_id))
    newsletter = res.scalar_one_or_none()
    if newsletter is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Newsletter not found",
        )
    return newsletter


async def add_newsletter_page(
    db: AsyncSession,
    newsletter_id: str,
    payload: NewsletterPageCreateRequest,
) -> NewsletterDetailOut:
    n = await _get_newsletter_model(db, newsletter_id)
    snap = dict(n.snapshot_data or {})
    pages = list(_ensure_pages(n))

    new_page = {
        "id": str(uuid.uuid4()),
        "type": payload.type,
        "title": payload.title.strip(),
        "data": dict(payload.data or {}),
    }

    if payload.insert_at is not None and 0 <= payload.insert_at <= len(pages):
        pages.insert(payload.insert_at, new_page)
    else:
        # Insert right before back_cover if one exists
        if pages and pages[-1].get("type") == "back_cover":
            pages.insert(len(pages) - 1, new_page)
        else:
            pages.append(new_page)

    snap["pages"] = PaginationAgent.recompute_toc_and_numbering(pages)
    n.snapshot_data = snap
    flag_modified(n, "snapshot_data")
    await db.commit()
    await db.refresh(n)
    return _to_detail_out(n)


async def update_newsletter_page(
    db: AsyncSession,
    newsletter_id: str,
    page_id: str,
    payload: NewsletterPageUpdateRequest,
) -> NewsletterDetailOut:
    n = await _get_newsletter_model(db, newsletter_id)
    snap = dict(n.snapshot_data or {})
    pages = list(_ensure_pages(n))

    target = next((p for p in pages if p.get("id") == page_id), None)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Page not found")

    if payload.title is not None:
        target["title"] = payload.title.strip()
    if payload.data is not None:
        target["data"] = {**(target.get("data") or {}), **payload.data}

    snap["pages"] = PaginationAgent.recompute_toc_and_numbering(pages)
    n.snapshot_data = snap
    flag_modified(n, "snapshot_data")
    await db.commit()
    await db.refresh(n)
    return _to_detail_out(n)


async def delete_newsletter_page(
    db: AsyncSession,
    newsletter_id: str,
    page_id: str,
) -> NewsletterDetailOut:
    n = await _get_newsletter_model(db, newsletter_id)
    snap = dict(n.snapshot_data or {})
    pages = list(_ensure_pages(n))

    new_pages = [p for p in pages if p.get("id") != page_id]
    if len(new_pages) == len(pages):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Page not found")

    snap["pages"] = PaginationAgent.recompute_toc_and_numbering(new_pages)
    n.snapshot_data = snap
    flag_modified(n, "snapshot_data")
    await db.commit()
    await db.refresh(n)
    return _to_detail_out(n)


async def reorder_newsletter_pages(
    db: AsyncSession,
    newsletter_id: str,
    payload: NewsletterPageReorderRequest,
) -> NewsletterDetailOut:
    n = await _get_newsletter_model(db, newsletter_id)
    snap = dict(n.snapshot_data or {})
    pages = list(_ensure_pages(n))

    by_id = {p["id"]: p for p in pages}
    reordered = [by_id[pid] for pid in payload.page_ids if pid in by_id]
    # Append any pages omitted from the reorder payload to avoid accidental loss
    included = {p["id"] for p in reordered}
    reordered.extend([p for p in pages if p["id"] not in included])

    snap["pages"] = PaginationAgent.recompute_toc_and_numbering(reordered)
    n.snapshot_data = snap
    flag_modified(n, "snapshot_data")
    await db.commit()
    await db.refresh(n)
    return _to_detail_out(n)


async def list_newsletters(db: AsyncSession) -> list[NewsletterSummaryOut]:
    res = await db.execute(select(Newsletter).order_by(Newsletter.created_at.desc()))
    return [_to_summary_out(n) for n in res.scalars().all()]


async def get_newsletter_by_id(db: AsyncSession, newsletter_id: str) -> NewsletterDetailOut:
    return _to_detail_out(await _get_newsletter_model(db, newsletter_id))


async def delete_newsletter(db: AsyncSession, newsletter_id: str) -> None:
    newsletter = await _get_newsletter_model(db, newsletter_id)
    await db.delete(newsletter)
    await db.commit()
