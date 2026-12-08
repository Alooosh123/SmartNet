"""Shared limits for untrusted uploaded raster images."""
from io import BytesIO
from PIL import Image

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 12_000_000
FORMATS = {"image/jpeg": "JPEG", "image/jpg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}


def validate_image(contents: bytes, content_type: str) -> None:
    if not contents or len(contents) > MAX_IMAGE_BYTES or content_type not in FORMATS:
        raise ValueError("Unsupported image content")
    with Image.open(BytesIO(contents)) as image:
        if image.width * image.height > MAX_IMAGE_PIXELS or image.format != FORMATS[content_type]:
            raise ValueError("Image format or dimensions invalid")
        image.verify()
