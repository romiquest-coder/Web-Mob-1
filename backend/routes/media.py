"""
Media Upload API - Handle file uploads for FoodCards and posts
"""
from fastapi import APIRouter, Request, UploadFile, File
from cloud_storage import upload_image
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/media")


@router.post("/upload")
async def upload_media(
    request: Request,
    file: UploadFile = File(...)
):
    """
    Upload an image or video file.
    Returns the URL of the uploaded file.
    """
    try:
        # Read file content
        content = await file.read()
        
        if not content:
            return {"error": "Empty file"}
        
        # Upload to cloud storage (Cloudinary or local)
        result = await upload_image(content, file.filename or "upload.jpg", folder="foodcards")
        
        return {
            "success": True,
            "url": result.get("url"),
            "thumb_url": result.get("thumb_url"),
            "public_id": result.get("public_id"),
            "storage": result.get("storage"),
            "media_type": result.get("media_type", "image")
        }
        
    except ValueError as e:
        return {"error": str(e), "success": False}
    except Exception as e:
        logger.error(f"Media upload error: {e}")
        return {"error": "Upload failed", "success": False}
