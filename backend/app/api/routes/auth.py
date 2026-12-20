from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.deps import get_current_user, get_db
from app.models.profile import FacultyProfile, StudentProfile
from app.models.user import User, UserRole
from app.schemas.auth import (
    AvatarUpdateRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserOut,
)
from app.services.image_storage import delete_old_avatars, store_image
from app.services.auth_service import authenticate_user, register_user

router = APIRouter(prefix="/auth", tags=["auth"])


def _is_safe_avatar_url(url: str) -> bool:
    return (
        url.startswith("/assets/portraits/")
        or url.startswith("/uploads/")
        or url.startswith("https://")
        or url.startswith("http://")
    )


@router.get("/registration-options")
async def registration_options() -> dict[str, list[str]]:
    return {"departments": get_settings().allowed_registration_department_list}


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    user = await register_user(db, payload)
    return UserOut.model_validate(user)


@router.post("/login", response_model=TokenResponse)
async def login(
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    return await authenticate_user(db, payload)


@router.get("/me", response_model=UserOut)
async def me(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)


@router.patch("/me/avatar", response_model=UserOut)
async def update_my_avatar(
    payload: AvatarUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    raw = payload.avatar_url.strip() if payload.avatar_url else None
    if raw and not _is_safe_avatar_url(raw):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Avatar URL must be a preset portrait, uploaded file, or http(s) URL",
        )
    return await _save_avatar(db, current_user, raw)


@router.post("/me/avatar", response_model=UserOut)
async def upload_my_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserOut:
    stored = await store_image(file, "avatars")
    return await _save_avatar(db, current_user, stored.url)


async def _save_avatar(db: AsyncSession, current_user: User, raw: str | None) -> UserOut:
    old_urls: set[str | None] = {current_user.avatar_url}
    current_user.avatar_url = raw
    if current_user.role == UserRole.STUDENT:
        profile = (
            await db.execute(select(StudentProfile).where(StudentProfile.user_id == current_user.id))
        ).scalar_one_or_none()
        if profile is not None:
            old_urls.add(profile.avatar_url)
            profile.avatar_url = raw
    elif current_user.role == UserRole.FACULTY:
        profile = (
            await db.execute(select(FacultyProfile).where(FacultyProfile.user_id == current_user.id))
        ).scalar_one_or_none()
        if profile is not None:
            old_urls.add(profile.avatar_url)
            profile.avatar_url = raw
    await db.commit()
    await db.refresh(current_user)
    await delete_old_avatars(old_urls, raw)
    return UserOut.model_validate(current_user)
