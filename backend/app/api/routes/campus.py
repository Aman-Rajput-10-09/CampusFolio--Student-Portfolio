from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import and_, or_, literal, select, union_all
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_user, get_db, require_roles
from app.models.notice import Notice
from app.models.profile import Achievement, FacultyProfile, Project, StudentProfile
from app.models.user import AccountStatus, User, UserRole
from app.services.notification_service import publish_notification
from app.services.notice_push import send_notice_push

router = APIRouter(prefix="/campus", tags=["campus"])
staff = require_roles(UserRole.FACULTY, UserRole.ADMIN)


def utc(value: datetime) -> datetime:
    # SQLite returns naive timestamps even when written as UTC.
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


class Sharing(BaseModel):
    share_on_feed: bool


@router.put("/sharing/{kind}/{entry_id}", status_code=204)
async def change_sharing(
    kind: Literal["projects", "achievements"], entry_id: str, payload: Sharing,
    user: User = Depends(require_roles(UserRole.STUDENT)), db: AsyncSession = Depends(get_db),
) -> Response:
    model = Project if kind == "projects" else Achievement
    entry = await db.scalar(select(model).join(StudentProfile).where(
        model.id == entry_id, StudentProfile.user_id == user.id
    ))
    if entry is None:
        raise HTTPException(404, "Portfolio entry not found.")
    if payload.share_on_feed != (entry.shared_at is not None):
        entry.shared_at = datetime.now(timezone.utc) if payload.share_on_feed else None
        await db.commit()
        if payload.share_on_feed:
            if kind == "projects":
                notif_kind = "feed_project"
                label = "project"
            elif getattr(entry, "category", "") == "internship":
                notif_kind = "feed_internship"
                label = "internship"
            else:
                notif_kind = "feed_achievement"
                label = "achievement"
            await publish_notification(
                db,
                kind=notif_kind,
                title=f"New {label}: {entry.title}",
                message=f"Shared on Campus Feed by {user.full_name}",
                link="/campus",
                actor_id=user.id,
            )
    return Response(status_code=204)


@router.get("/feed")
async def feed(
    q: str = "",
    topic: Literal["all", "projects", "internships", "achievements"] = "all",
    page: int = Query(1, ge=1), size: int = Query(15, ge=1, le=50),
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    # Page the two sources together. Only explicitly shared entries can join the result.
    def shared(model, kind):
        return select(model.id.label("entry_id"), model.student_profile_id,
                      model.shared_at, literal(kind).label("kind")).where(model.shared_at.is_not(None))

    projects = shared(Project, "project")
    awards = shared(Achievement, "achievement")
    if topic == "all":
        entries = union_all(projects, awards).subquery()
    elif topic == "projects":
        entries = projects.subquery()
    else:
        internship = Achievement.category == "internship"
        entries = awards.where(internship if topic == "internships" else ~internship).subquery()

    query = (select(User.full_name, StudentProfile.department, StudentProfile.avatar_url, Project, Achievement)
             .select_from(entries)
             .join(StudentProfile, StudentProfile.id == entries.c.student_profile_id)
             .join(User, User.id == StudentProfile.user_id)
             .outerjoin(Project, and_(entries.c.kind == "project", Project.id == entries.c.entry_id))
             .outerjoin(Achievement, and_(entries.c.kind == "achievement", Achievement.id == entries.c.entry_id))
             .where(User.status == AccountStatus.ACTIVE)
             .order_by(entries.c.shared_at.desc(), entries.c.entry_id.desc(), entries.c.kind)
             .offset((page - 1) * size).limit(size + 1))
    if q.strip():
        query = query.where(or_(*(field.icontains(q.strip()[:120], autoescape=True) for field in (
            User.full_name, StudentProfile.department, Project.title, Project.description,
            Achievement.title, Achievement.category, Achievement.description, Achievement.issuer
        ))))
    rows = (await db.execute(query)).all()
    posts = []
    for name, department, avatar_url, project, award in rows[:size]:
        item = project or award
        post = dict(id=item.id, author_name=name, department=department, avatar_url=avatar_url,
                    title=item.title, description=item.description, shared_at=utc(item.shared_at))
        if project:
            post.update(kind="project", category="project", tech_stack=project.tech_stack,
                        repo_url=project.repo_url, live_url=project.live_url)
        else:
            post.update(kind="achievement", category=award.category, issuer=award.issuer,
                        achieved_on=award.achieved_on)
        posts.append(post)
    viewer = None
    if user.role == UserRole.ADMIN:
        viewer = dict(avatar_url=user.avatar_url, department="Administration")
    else:
        model = StudentProfile if user.role == UserRole.STUDENT else FacultyProfile
        row = (await db.execute(select(model.avatar_url, model.department).where(model.user_id == user.id))).first()
        if row:
            viewer = dict(avatar_url=row.avatar_url or user.avatar_url, department=row.department)
        else:
            viewer = dict(avatar_url=user.avatar_url, department=user.role.value.title())
    return {"posts": posts, "has_more": len(rows) > size, "viewer": viewer}


class NoticeCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=160)
    body: str = Field(min_length=1, max_length=5000)
    days: int = Field(strict=True, ge=1, le=3650)


def notice_view(notice: Notice, user: User):
    return dict(id=notice.id, title=notice.title, body=notice.body,
                author_name=notice.author_name, designation=notice.designation,
                posted_at=utc(notice.posted_at), expires_at=utc(notice.expires_at),
                can_remove=user.role == UserRole.ADMIN or user.id == notice.author_id)


@router.get("/top-skills")
async def top_skills(
    limit: int = Query(8, ge=1, le=20),
    _: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.execute(
            select(StudentProfile.skills)
            .join(User, User.id == StudentProfile.user_id)
            .where(User.status == AccountStatus.ACTIVE)
        )
    ).scalars().all()
    counts: dict[str, int] = {}
    labels: dict[str, dict[str, int]] = {}
    for skill_list in rows:
        seen_in_student: set[str] = set()
        for raw in skill_list or []:
            label = str(raw).strip()
            if not label:
                continue
            key = label.casefold()
            if key in seen_in_student:
                continue
            seen_in_student.add(key)
            counts[key] = counts.get(key, 0) + 1
            labels.setdefault(key, {})
            labels[key][label] = labels[key].get(label, 0) + 1
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:limit]
    return [
        {"skill": max(labels[key].items(), key=lambda x: x[1])[0], "count": count}
        for key, count in ranked
    ]


@router.get("/notices")
async def notices(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rows = await db.scalars(select(Notice).where(Notice.expires_at > datetime.now(timezone.utc))
                            .order_by(Notice.posted_at.desc(), Notice.id))
    return [notice_view(row, user) for row in rows]


@router.post("/notices", status_code=201)
async def post_notice(
    payload: NoticeCreate, background_tasks: BackgroundTasks,
    user: User = Depends(staff), db: AsyncSession = Depends(get_db),
):
    designation = "Administrator"
    if user.role == UserRole.FACULTY:
        designation = await db.scalar(select(FacultyProfile.designation).where(
            FacultyProfile.user_id == user.id
        )) or "Faculty"
    now = datetime.now(timezone.utc)
    notice = Notice(author_id=user.id, author_name=user.full_name, designation=designation,
                    title=payload.title, body=payload.body, posted_at=now,
                    expires_at=now + timedelta(days=payload.days))
    db.add(notice)
    await db.commit()
    await db.refresh(notice)
    event = await publish_notification(
        db,
        kind="notice",
        title=f"Notice: {notice.title}",
        message=f"Posted by {notice.author_name} ({notice.designation})",
        link=f"/notices#{notice.id}",
        actor_id=user.id,
    )
    background_tasks.add_task(send_notice_push, event.id)
    return notice_view(notice, user)


@router.delete("/notices/{notice_id}", status_code=204)
async def remove_notice(
    notice_id: str, user: User = Depends(staff), db: AsyncSession = Depends(get_db),
) -> Response:
    notice = await db.get(Notice, notice_id)
    if not notice or (user.role != UserRole.ADMIN and user.id != notice.author_id):
        raise HTTPException(404, "Notice not found.")
    await db.delete(notice)
    await db.commit()
    return Response(status_code=204)
