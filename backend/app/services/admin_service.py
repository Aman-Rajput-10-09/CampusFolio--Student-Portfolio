from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.user import AccountStatus, User, UserRole
from app.schemas.admin import AdminStatsOut, AdminStatusUpdateRequest, AdminUserOut


def _to_admin_user_out(user: User) -> AdminUserOut:
    department: str | None = None
    identifier: str | None = None
    avatar_url: str | None = user.avatar_url
    if user.role == UserRole.STUDENT and user.student_profile is not None:
        department = user.student_profile.department
        identifier = user.student_profile.roll_number
        avatar_url = user.student_profile.avatar_url or avatar_url
    elif user.role == UserRole.FACULTY and user.faculty_profile is not None:
        department = user.faculty_profile.department
        identifier = user.faculty_profile.employee_id
        avatar_url = user.faculty_profile.avatar_url or avatar_url

    return AdminUserOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        status=user.status,
        rejection_reason=user.rejection_reason,
        verified_at=user.verified_at,
        created_at=user.created_at,
        department=department,
        identifier=identifier,
        avatar_url=avatar_url,
    )


async def list_users_for_admin(
    db: AsyncSession,
    status_filter: AccountStatus | None = None,
    role_filter: UserRole | None = None,
    search: str | None = None,
) -> list[AdminUserOut]:
    query = (
        select(User)
        .options(selectinload(User.student_profile), selectinload(User.faculty_profile))
        .order_by(User.created_at.desc())
    )
    if status_filter is not None:
        query = query.where(User.status == status_filter)
    if role_filter is not None:
        query = query.where(User.role == role_filter)

    result = await db.execute(query)
    users = list(result.scalars().all())
    if search and search.strip():
        needle = search.strip().lower()
        users = [
            u
            for u in users
            if needle in u.full_name.lower() or needle in u.email.lower()
        ]
    return [_to_admin_user_out(u) for u in users]


async def update_user_status(
    db: AsyncSession,
    admin_user: User,
    target_user_id: str,
    payload: AdminStatusUpdateRequest,
) -> AdminUserOut:
    result = await db.execute(
        select(User)
        .options(selectinload(User.student_profile), selectinload(User.faculty_profile))
        .where(User.id == target_user_id)
    )
    target = result.scalar_one_or_none()
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )
    if target.id == admin_user.id and payload.action in ("reject", "suspend"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admins cannot reject or suspend their own account",
        )

    now = datetime.now(timezone.utc)
    if payload.action in ("approve", "reactivate"):
        target.status = AccountStatus.ACTIVE
        target.verified_by_id = admin_user.id
        target.verified_at = now
        target.rejection_reason = None
    elif payload.action == "reject":
        target.status = AccountStatus.REJECTED
        target.verified_by_id = admin_user.id
        target.verified_at = now
        target.rejection_reason = (payload.reason or "").strip() or None
    elif payload.action == "suspend":
        target.status = AccountStatus.SUSPENDED
        target.rejection_reason = (payload.reason or "").strip() or None

    await db.commit()
    await db.refresh(target)
    return _to_admin_user_out(target)


async def get_admin_stats(db: AsyncSession) -> AdminStatsOut:
    total = (await db.execute(select(func.count(User.id)))).scalar_one()
    pending = (
        await db.execute(
            select(func.count(User.id)).where(User.status == AccountStatus.PENDING_APPROVAL)
        )
    ).scalar_one()
    active = (
        await db.execute(select(func.count(User.id)).where(User.status == AccountStatus.ACTIVE))
    ).scalar_one()
    rejected = (
        await db.execute(
            select(func.count(User.id)).where(User.status == AccountStatus.REJECTED)
        )
    ).scalar_one()
    suspended = (
        await db.execute(
            select(func.count(User.id)).where(User.status == AccountStatus.SUSPENDED)
        )
    ).scalar_one()
    students = (
        await db.execute(select(func.count(User.id)).where(User.role == UserRole.STUDENT))
    ).scalar_one()
    faculty = (
        await db.execute(select(func.count(User.id)).where(User.role == UserRole.FACULTY))
    ).scalar_one()
    return AdminStatsOut(
        total_users=total,
        pending_approval=pending,
        active=active,
        rejected=rejected,
        suspended=suspended,
        students=students,
        faculty=faculty,
    )
