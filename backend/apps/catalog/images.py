"""Yuklangan rasmni tekshiradi va telefonga mos hajmga keltiradi."""
from io import BytesIO

from django.conf import settings
from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError

from apps.core.errors import AppError

FULL_SIZE = 1600
THUMB_SIZE = 600
MAX_PIXELS = 60_000_000


def _jpeg(img, size, quality):
    copy = img.copy()
    copy.thumbnail((size, size), Image.Resampling.LANCZOS)
    out = BytesIO()
    copy.save(out, "JPEG", quality=quality, optimize=True, progressive=True)
    return ContentFile(out.getvalue(), name="image.jpg")


def prepare(upload):
    """(katta rasm, kichik rasm) qaytaradi. Qayta yozilgani uchun EXIF (GPS) ham o'chadi."""
    if upload.size > settings.MAX_IMAGE_MB * 1024 * 1024:
        raise AppError("IMAGE_TOO_BIG", f"Rasm {settings.MAX_IMAGE_MB} MB dan oshmasin", status_code=400)
    try:
        img = Image.open(upload, formats=["JPEG", "PNG", "WEBP"])
        if img.width * img.height > MAX_PIXELS:
            raise AppError("IMAGE_TOO_BIG", "Rasm o'lchami juda katta", status_code=400)
        # Katta JPEG kichraytirilgan holda o'qiladi: tezroq va kam xotira.
        img.draft("RGB", (FULL_SIZE, FULL_SIZE))
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
            white = Image.new("RGB", img.size, "white")
            white.paste(img, mask=img.getchannel("A"))
            img = white
        else:
            img = img.convert("RGB")
        return _jpeg(img, FULL_SIZE, 85), _jpeg(img, THUMB_SIZE, 80)
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
        raise AppError("BAD_IMAGE", "Faqat JPG, PNG yoki WEBP rasm yuklang", status_code=400) from exc
