import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, require_roles
from app.models.profile import Achievement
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


_UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads"
_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
_ALLOWED_IMG = {"image/png": ".png", "image/jpeg": ".jpg", "image/jpg": ".jpg", "image/webp": ".webp"}


async def _save_image(file: UploadFile) -> str:
    if file.content_type not in _ALLOWED_IMG:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PNG, JPEG, and WebP images are supported",
        )
    data = await file.read()
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Empty file")
    stored = f"{uuid.uuid4().hex}{_ALLOWED_IMG[file.content_type]}"
    (_UPLOAD_DIR / stored).write_bytes(data)
    return f"/uploads/{stored}"


@router.post("/me/avatar", response_model=StudentPortfolioOut)
async def upload_my_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> StudentPortfolioOut:
    url = await _save_image(file)
    profile = await get_student_profile_by_user(db, current_user.id)
    profile.avatar_url = url
    await db.commit()
    refreshed = await get_student_profile_by_user(db, current_user.id)
    return serialize_portfolio(refreshed)


@router.post("/me/achievements/{achievement_id}/image", response_model=AchievementOut)
async def upload_achievement_image(
    achievement_id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles(UserRole.STUDENT)),
    db: AsyncSession = Depends(get_db),
) -> AchievementOut:
    url = await _save_image(file)
    profile = await get_student_profile_by_user(db, current_user.id)
    res = await db.execute(
        select(Achievement).where(
            Achievement.id == achievement_id,
            Achievement.student_profile_id == profile.id,
        )
    )
    ach = res.scalar_one_or_none()
    if ach is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Achievement not found")
    ach.image_url = url
    await db.commit()
    await db.refresh(ach)
    return AchievementOut.model_validate(ach)
