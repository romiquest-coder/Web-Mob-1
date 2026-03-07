"""
Cloud storage abstraction.
- If CLOUDINARY_CLOUD_NAME is set → use Cloudinary (production)
- Otherwise → local filesystem (development fallback)
"""
import os
import io
import uuid
import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)

UPLOADS_DIR = Path(__file__).parent / "uploads" / "posts"
THUMBS_DIR  = Path(__file__).parent / "uploads" / "thumbs"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
THUMBS_DIR.mkdir(parents=True, exist_ok=True)

MAX_FILE_SIZE       = 10 * 1024 * 1024    # 10 MB per image
MAX_VIDEO_SIZE      = 100 * 1024 * 1024   # 100 MB per video
VIDEO_EXTENSIONS    = {".mp4", ".mov", ".avi", ".webm", ".mkv", ".m4v"}
IMAGE_EXTENSIONS    = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic"}

# ── Cloudinary helper ─────────────────────────────────────────────────────────

def _cloudinary_available() -> bool:
    return bool(os.environ.get("CLOUDINARY_CLOUD_NAME"))


def _init_cloudinary():
    import cloudinary
    cloudinary.config(
        cloud_name=os.environ.get("CLOUDINARY_CLOUD_NAME"),
        api_key=os.environ.get("CLOUDINARY_API_KEY"),
        api_secret=os.environ.get("CLOUDINARY_API_SECRET"),
        secure=True,
    )
    return cloudinary


def cloudinary_url(public_id: str, **kwargs) -> str:
    """Build a Cloudinary CDN URL with optional transformations."""
    cloud = os.environ.get("CLOUDINARY_CLOUD_NAME", "")
    transforms = ",".join(f"{k}_{v}" for k, v in kwargs.items()) if kwargs else ""
    path = f"/image/upload/{transforms}/{public_id}" if transforms else f"/image/upload/{public_id}"
    return f"https://res.cloudinary.com/{cloud}{path}"


def thumbnail_url(public_id: str, width: int = 480, height: int = 480) -> str:
    """Return a Cloudinary thumbnail URL (auto cropped + quality optimized)."""
    return cloudinary_url(public_id, c="fill", w=width, h=height, q="auto", f="auto", g="auto")


# ── Main upload function ──────────────────────────────────────────────────────

async def upload_image(content: bytes, original_filename: str, folder: str = "posts") -> dict:
    """Upload image or video. Returns {url, thumb_url, public_id, storage, media_type}."""
    suffix = Path(original_filename).suffix.lower() or ".jpg"
    is_video = suffix in VIDEO_EXTENSIONS
    media_type = "video" if is_video else "image"
    max_size = MAX_VIDEO_SIZE if is_video else MAX_FILE_SIZE

    if len(content) > max_size:
        raise ValueError(f"File too large. Max {max_size // 1024 // 1024}MB for {media_type}.")

    unique_name = f"{folder}/{uuid.uuid4().hex[:20]}"

    if _cloudinary_available():
        return await _upload_cloudinary(content, unique_name, folder, media_type=media_type)
    else:
        return await _upload_local(content, suffix, unique_name)


async def _upload_cloudinary(content: bytes, public_id: str, folder: str, media_type: str = "image") -> dict:
    try:
        import cloudinary.uploader as uploader
        _init_cloudinary()

        upload_opts = dict(
            public_id=public_id,
            folder=folder,
            resource_type=media_type,   # "image" or "video"
            overwrite=True,
            invalidate=True,
        )

        if media_type == "image":
            upload_opts.update(quality="auto", fetch_format="auto")
        else:
            # Video: auto quality, generate poster thumbnail
            upload_opts.update(
                eager=[{"format": "jpg", "transformation": [{"width": 480, "height": 480, "crop": "fill"}]}],
                eager_async=True,
            )

        result = uploader.upload(io.BytesIO(content), **upload_opts)

        pid = result["public_id"]
        cloud = os.environ.get("CLOUDINARY_CLOUD_NAME", "")

        # Thumbnail: image from frame 0 for video, scaled for image
        if media_type == "video":
            thumb = f"https://res.cloudinary.com/{cloud}/video/upload/so_0,w_480,h_480,c_fill,q_auto,f_jpg/{pid}.jpg"
        else:
            thumb = thumbnail_url(pid)

        return {
            "url":        result["secure_url"],
            "thumb_url":  thumb,
            "public_id":  pid,
            "storage":    "cloudinary",
            "media_type": media_type,
            "width":      result.get("width"),
            "height":     result.get("height"),
            "duration":   result.get("duration"),
            "size":       result.get("bytes"),
        }
    except Exception as e:
        logger.error(f"Cloudinary upload failed: {e} — falling back to local")
        suffix = ".mp4" if media_type == "video" else ".jpg"
        return await _upload_local(content, suffix, public_id)


async def _upload_local(content: bytes, suffix: str, name: str) -> dict:
    import aiofiles
    filename = f"{name.replace('/', '_')}{suffix}"
    filepath  = UPLOADS_DIR / filename

    async with aiofiles.open(filepath, "wb") as f:
        await f.write(content)

    # Generate thumbnail
    thumb_path = THUMBS_DIR / f"thumb_{filename}"
    try:
        from PIL import Image as PilImage
        img = PilImage.open(filepath)
        img.thumbnail((480, 480), PilImage.LANCZOS)
        img.save(thumb_path, optimize=True, quality=75)
    except Exception:
        thumb_path = filepath

    api_base = os.environ.get("BACKEND_PUBLIC_URL", "")
    return {
        "url":       f"{api_base}/uploads/posts/{filename}",
        "thumb_url": f"{api_base}/uploads/thumbs/thumb_{filename}" if thumb_path.exists() else f"{api_base}/uploads/posts/{filename}",
        "public_id": filename,
        "storage":   "local",
        "size":      len(content),
    }


async def delete_image(public_id: str, storage: str = "cloudinary"):
    """Delete from Cloudinary or local filesystem."""
    if storage == "cloudinary" and _cloudinary_available():
        try:
            import cloudinary.uploader as uploader
            _init_cloudinary()
            uploader.destroy(public_id, invalidate=True)
        except Exception as e:
            logger.warning(f"Cloudinary delete failed: {e}")
    else:
        # Local
        for path in [UPLOADS_DIR / public_id, THUMBS_DIR / f"thumb_{public_id}"]:
            try:
                if path.exists():
                    path.unlink()
            except Exception:
                pass
