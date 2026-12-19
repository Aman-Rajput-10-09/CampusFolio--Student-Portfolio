from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, require_roles
from app.models.user import User, UserRole
from app.schemas.portfolio import (
    AchievementCreate,
    AchievementOut,
    ProjectCreate,
    ProjectOut,
    StudentPortfolioOut,
    StudentProfileUpdate,
)
from app.services.portfolio_service import (
    add_student_achievement,
    add_student_project,
    delete_student_achievement,
    delete_student_project,
    get_student_profile_by_user,
    serialize_portfolio,
    update_student_portfolio,
)

router = APIRouter(prefix="/students", tags=["students"])


@router.get("/me/portfolio", response_model=StudentPortfolioOut)
async def get_my_portfolio(
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudentPortfolioOut:
    profile = await get_student_profile_by_user(db, current_user.id)
    return serialize_portfolio(profile)


@router.put("/me/portfolio", response_model=StudentPortfolioOut)
async def update_my_portfolio(
    payload: StudentProfileUpdate,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudentPortfolioOut:
    return await update_student_portfolio(db, current_user, payload)


@router.post(
    "/me/projects",
    response_model=ProjectOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_my_project(
    payload: ProjectCreate,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> ProjectOut:
    project = await add_student_project(db, current_user, payload)
    return ProjectOut.model_validate(project)


@router.delete("/me/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_my_project(
    project_id: str,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    await delete_student_project(db, current_user, project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/me/achievements",
    response_model=AchievementOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_my_achievement(
    payload: AchievementCreate,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AchievementOut:
    ach = await add_student_achievement(db, current_user, payload)
    return AchievementOut.model_validate(ach)


@router.delete("/me/achievements/{achievement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_my_achievement(
    achievement_id: str,
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> Response:
    await delete_student_achievement(db, current_user, achievement_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
