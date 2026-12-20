import re


def normalize_phone(value):
    """90 123 45 67 yoki +998901234567 -> +998901234567. Noto'g'ri bo'lsa ValueError."""
    digits = re.sub(r"[\s()+-]", "", value)
    if re.fullmatch(r"[0-9]{9}", digits):
        digits = f"998{digits}"
    if not re.fullmatch(r"998[0-9]{9}", digits):
        raise ValueError("Telefon raqam noto'g'ri. Masalan: +998901234567")
    return f"+{digits}"
