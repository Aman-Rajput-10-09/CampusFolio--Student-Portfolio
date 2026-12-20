"""Store authenticated uploads and return a stable reference for the database."""
import hashlib
import os
import re
import time
import uuid
from dataclasses import dataclass
from typing import Literal

import httpx
from fastapi import HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool

from app.core.config import Settings, get_settings, get_uploads_dir

Purpose = Literal["avatars", "certificates", "newsletter"]
MAX_BYTES = 10 * 1024 * 1024
TYPES = {"image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg", "image/webp": "webp"}


@dataclass(frozen=True)
class StoredImage:
    url: str
    name: str
    size: int


def is_cloud_image(url: str, *, newsletter_only: bool = False) -> bool:
    cloud = get_settings().cloudinary_cloud_name.strip()
    if not cloud:
        return False
    folder = "newsletter" if newsletter_only else "(?:avatars|certificates|newsletter)"
    return bool(re.fullmatch(
        rf"https://res\.cloudinary\.com/{re.escape(cloud)}/image/upload/v[0-9]+/"
        rf"campusfolio/{folder}/[a-f0-9]{{32}}\.(?:png|jpe?g|webp)", url,
    ))


def _validate(data: bytes, ext: str) -> None:
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Image must be 10 MB or smaller.")
    valid = {
        "png": data.startswith(b"\x89PNG\r\n\x1a\n"),
        "jpg": data.startswith(b"\xff\xd8\xff"),
        "webp": data.startswith(b"RIFF") and data[8:12] == b"WEBP",
    }
    if not valid.get(ext):
        raise HTTPException(400, "Choose a PNG, JPEG or WebP file matching its image type.")


async def _upload(settings: Settings, data: bytes, name: str, mime: str, public_id: str) -> str:
    cloud = settings.cloudinary_cloud_name.strip()
    key = settings.cloudinary_api_key.strip()
    secret = settings.cloudinary_api_secret.get_secret_value().strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]+", cloud) or not key or not secret or key == secret:
        raise HTTPException(503, "Image storage is not configured. Contact the administrator.")
    # Cloudinary signs sorted request fields, excluding the file, API key and resource type.
    fields = {"timestamp": str(int(time.time())), "public_id": public_id,
              "overwrite": "false", "allowed_formats": "jpg,jpeg,png,webp"}
    canonical = "&".join(f"{k}={fields[k]}" for k in sorted(fields))
    signature = hashlib.sha256((canonical + secret).encode()).hexdigest()
    try:
        async with httpx.AsyncClient(timeout=25, follow_redirects=False) as client:
            response = await client.post(
                f"https://api.cloudinary.com/v1_1/{cloud}/image/upload",
                data={**fields, "api_key": key, "signature": signature},
                files={"file": (name, data, mime)},
            )
            response.raise_for_status()
            result = response.json()
    except httpx.TimeoutException:
        raise HTTPException(504, "Image upload timed out. Please retry.") from None
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Image storage rejected the upload. Please retry or contact the administrator.") from None
    if not isinstance(result, dict) or result.get("public_id") != public_id:
        raise HTTPException(502, "Unexpected image storage response.")
    url = result.get("secure_url")
    if not isinstance(url, str) or not is_cloud_image(url) or f"/{public_id}." not in url:
        raise HTTPException(502, "Invalid image storage URL.")
    return url


async def store_image(file: UploadFile, purpose: Purpose) -> StoredImage:
    mime = file.content_type or ""
    ext = TYPES.get(mime)
    if not ext:
        raise HTTPException(400, "Only PNG, JPEG and WebP images are supported.")
    data = await file.read(MAX_BYTES + 1)
    _validate(data, ext)
    settings = get_settings()
    token = uuid.uuid4().hex
    name = f"{token}.{ext}"
    configured = (settings.cloudinary_cloud_name or settings.cloudinary_api_key
                  or settings.cloudinary_api_secret.get_secret_value())
    if configured or os.getenv("VERCEL") or os.getenv("VERCEL_ENV") or settings.environment.lower() == "production":
        url = await _upload(settings, data, name, mime, f"campusfolio/{purpose}/{token}")
    else:
        # Preserve offline development without silently writing production images to /tmp.
        await run_in_threadpool((get_uploads_dir() / name).write_bytes, data)
        url = f"/uploads/{name}"
    return StoredImage(url, name, len(data))
