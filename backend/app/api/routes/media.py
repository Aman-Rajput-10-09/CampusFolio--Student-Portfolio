from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_db, require_roles
from app.models.media import MediaAsset
from app.models.user import User, UserRole
from app.schemas.newsletter import MediaAssetOut
from app.services.image_storage import store_image

router = APIRouter(prefix="/admin/media", tags=["admin-media"])


@router.post("", response_model=MediaAssetOut, status_code=status.HTTP_201_CREATED)
async def upload_media_asset(
    file: UploadFile = File(...),
    caption: str = Form(default="", max_length=300),
    category: str = Form(default="event", max_length=40),
    admin_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: AsyncSession = Depends(get_db),
) -> MediaAssetOut:
    stored = await store_image(file, "newsletter")
    asset = MediaAsset(
        filename=(file.filename or stored.name)[:255],
        stored_name=stored.name,
        content_type=file.content_type,
        size_bytes=stored.size,
        category=category.strip() or "event",
        caption=caption.strip(),
        url=stored.url,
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
