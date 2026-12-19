import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, require_roles
from app.models.media import MediaAsset
from app.models.user import User, UserRole
from app.schemas.newsletter import MediaAssetOut

router = APIRouter(prefix="/admin/media", tags=["admin-media"])

UPLOAD_DIR = Path(__file__).resolve().parents[3] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_TYPES = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/webp": ".webp",
}
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB


@router.post("", response_model=MediaAssetOut, status_code=status.HTTP_201_CREATED)
async def upload_media_asset(
    file: UploadFile = File(...),
    caption: str = Form(default=""),
    category: str = Form(default="event"),
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> MediaAssetOut:
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PNG, JPEG, and WebP images are supported",
        )
    content = await file.read()
    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty",
        )
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image must be 10 MB or smaller",
        )

    ext = ALLOWED_TYPES[file.content_type]
    stored_name = f"{uuid.uuid4().hex}{ext}"
    target_path = UPLOAD_DIR / stored_name
    target_path.write_bytes(content)

    asset = MediaAsset(
        filename=file.filename or stored_name,
        stored_name=stored_name,
        content_type=file.content_type,
        size_bytes=len(content),
        category=category.strip() or "event",
        caption=caption.strip(),
        url=f"/uploads/{stored_name}",
        uploaded_by_id=admin_user.id,
    )
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    return MediaAssetOut.model_validate(asset)


@router.get("", response_model=list[MediaAssetOut])
async def list_media_assets(
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> list[MediaAssetOut]:
    res = await db.execute(select(MediaAsset).order_by(MediaAsset.created_at.desc()))
    return [MediaAssetOut.model_validate(m) for m in res.scalars().all()]
