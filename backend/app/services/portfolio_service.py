from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.profile import Achievement, Project, StudentProfile
from app.models.user import User
from app.schemas.portfolio import (
    AchievementCreate,
    ProjectCreate,
    StudentPortfolioOut,
    StudentProfileUpdate,
)
from app.services.image_storage import delete_old_avatars
from app.services.rag_service import reindex_student_documents
from app.services.notification_service import publish_notification


def serialize_portfolio(profile: StudentProfile) -> StudentPortfolioOut:
    return StudentPortfolioOut(
        id=profile.id,
        user_id=profile.user_id,
        full_name=profile.user.full_name,
        email=profile.user.email,
        roll_number=profile.roll_number,
        department=profile.department,
        programme=profile.programme,
        year_of_study=profile.year_of_study,
        batch=profile.batch,
        cgpa=profile.cgpa,
        headline=profile.headline,
        bio=profile.bio,
        skills=list(profile.skills or []),
        github_url=profile.github_url,
        linkedin_url=profile.linkedin_url,
        portfolio_url=profile.portfolio_url,
        avatar_url=profile.avatar_url,
        resume_summary=profile.resume_summary,
        updated_at=profile.updated_at,
        projects=list(profile.projects),
        achievements=list(profile.achievements),
    )


async def get_student_profile_by_user(db: AsyncSession, user_id: str) -> StudentProfile:
    result = await db.execute(
        select(StudentProfile)
        .options(
            selectinload(StudentProfile.user),
            selectinload(StudentProfile.projects),
            selectinload(StudentProfile.achievements),
        )
        .where(StudentProfile.user_id == user_id)
    )
    profile = result.scalar_one_or_none()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found",
        )
    return profile


async def update_student_portfolio(
    db: AsyncSession,
    user: User,
    payload: StudentProfileUpdate,
) -> StudentPortfolioOut:
    profile = await get_student_profile_by_user(db, user.id)
    data = payload.model_dump(exclude_unset=True)
    if "skills" in data and data["skills"] is not None:
        # Clean whitespace and dedupe preserving order
        seen: set[str] = set()
        cleaned: list[str] = []
        for s in data["skills"]:
            val = s.strip()
            if val and val.lower() not in seen:
                seen.add(val.lower())
                cleaned.append(val)
        data["skills"] = cleaned

    old_avatar_urls: set[str | None] = set()
    if "avatar_url" in data:
        old_avatar_urls = {profile.avatar_url, user.avatar_url}

    for field, value in data.items():
        setattr(profile, field, value)
    if "avatar_url" in data:
        user.avatar_url = data["avatar_url"]

    await db.flush()
    await reindex_student_documents(db, profile.id)
    await db.commit()
    if "avatar_url" in data:
        await delete_old_avatars(old_avatar_urls, data["avatar_url"])
    refreshed = await get_student_profile_by_user(db, user.id)
    return serialize_portfolio(refreshed)


async def add_student_project(
    db: AsyncSession,
    user: User,
    payload: ProjectCreate,
) -> Project:
    profile = await get_student_profile_by_user(db, user.id)
    project = Project(
        student_profile_id=profile.id,
        title=payload.title.strip(),
        shared_at=datetime.now(timezone.utc) if payload.share_on_feed else None,
        description=payload.description.strip(),
        tech_stack=[t.strip() for t in payload.tech_stack if t.strip()],
        repo_url=payload.repo_url,
        live_url=payload.live_url,
    )
    db.add(project)
    await db.flush()
    await reindex_student_documents(db, profile.id)
    await db.commit()
    await db.refresh(project)
    if payload.share_on_feed:
        await publish_notification(
            db,
            kind="feed_project",
            title=f"New project: {project.title}",
            message=f"Shared on Campus Feed by {user.full_name}",
            link="/campus",
            actor_id=user.id,
        )
    return project


async def delete_student_project(
    db: AsyncSession,
    user: User,
    project_id: str,
) -> None:
    profile = await get_student_profile_by_user(db, user.id)
    result = await db.execute(
        select(Project).where(
            Project.id == project_id,
            Project.student_profile_id == profile.id,
        )
    )
    project = result.scalar_one_or_none()
    if project is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    await db.delete(project)
    await db.flush()
    await reindex_student_documents(db, profile.id)
    await db.commit()


async def add_student_achievement(
    db: AsyncSession,
    user: User,
    payload: AchievementCreate,
) -> Achievement:
    profile = await get_student_profile_by_user(db, user.id)
    achievement = Achievement(
        student_profile_id=profile.id,
        title=payload.title.strip(),
        shared_at=datetime.now(timezone.utc) if payload.share_on_feed else None,
        category=payload.category.strip(),
        issuer=payload.issuer.strip(),
        description=payload.description.strip(),
        achieved_on=payload.achieved_on,
        image_url=payload.image_url,
    )
    db.add(achievement)
    await db.flush()
    await reindex_student_documents(db, profile.id)
    await db.commit()
    await db.refresh(achievement)
    if payload.share_on_feed:
        is_internship = achievement.category.lower() == "internship"
        await publish_notification(
            db,
            kind="feed_internship" if is_internship else "feed_achievement",
            title=f"New {'internship' if is_internship else 'achievement'}: {achievement.title}",
            message=f"Shared on Campus Feed by {user.full_name}",
            link="/campus",
            actor_id=user.id,
        )
    return achievement


async def delete_student_achievement(
    db: AsyncSession,
    user: User,
    achievement_id: str,
) -> None:
    profile = await get_student_profile_by_user(db, user.id)
    result = await db.execute(
        select(Achievement).where(
            Achievement.id == achievement_id,
            Achievement.student_profile_id == profile.id,
        )
    )
    achievement = result.scalar_one_or_none()
    if achievement is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Achievement not found",
        )
    await db.delete(achievement)
    await db.flush()
    await reindex_student_documents(db, profile.id)
    await db.commit()
