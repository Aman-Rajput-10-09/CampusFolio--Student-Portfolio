from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, require_roles
from app.models.user import AccountStatus, User, UserRole
from app.schemas.admin import AdminStatsOut, AdminStatusUpdateRequest, AdminUserOut
from app.services.admin_service import (
    get_admin_stats,
    list_users_for_admin,
    update_user_status,
)

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats", response_model=AdminStatsOut)
async def stats(
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminStatsOut:
    return await get_admin_stats(db)


@router.get("/users", response_model=list[AdminUserOut])
async def list_users(
    status: AccountStatus | None = Query(default=None),
    role: UserRole | None = Query(default=None),
    search: str | None = Query(default=None),
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[AdminUserOut]:
    return await list_users_for_admin(
        db,
        status_filter=status,
        role_filter=role,
        search=search,
    )


@router.patch("/users/{user_id}/status", response_model=AdminUserOut)
async def change_user_status(
    user_id: str,
    payload: AdminStatusUpdateRequest,
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> AdminUserOut:
    return await update_user_status(db, admin_user, user_id, payload)
