"""Kirish qoidalari: parol, sessiya va Telegram'ga bog'lash."""
import hashlib
import secrets
from datetime import timedelta

from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.core.errors import AppError

from .models import Session, User

# Shuncha vaqt umuman kirmagan qurilmadan qayta parol so'raladi.
SESSION_IDLE = timedelta(days=90)
MAX_FAILS = 10
BLOCK_SECONDS = 15 * 60


def check_login(phone, password):
    """Akkauntni qaytaradi. Raqam yangi bo'lsa NEW_USER: ekran ism va familiyani so'raydi."""
    user = User.objects.filter(phone=phone).first()
    if user is None:
        check_strength(password)
        raise AppError("NEW_USER", "Bu raqam hali ro'yxatdan o'tmagan", status_code=404)

    key = f"login-fails:{phone}"
    cache.add(key, 0, BLOCK_SECONDS)
    # Avval sanaladi, keyin tekshiriladi: parallel urinishlar ham chegaradan o'tolmaydi.
    if _count(key) > MAX_FAILS:
        raise AppError("TOO_MANY_ATTEMPTS", "Ko'p xato urinish. 15 daqiqadan keyin qayta kiring", status_code=429)
    if not user.check_password(password):
        raise AppError("WRONG_PASSWORD", "Parol noto'g'ri", status_code=400)
    cache.delete(key)
    return user


def _count(key):
    try:
        return cache.incr(key)
    except ValueError:  # Muddati aynan shu payt tugadi.
        cache.set(key, 1, BLOCK_SECONDS)
        return 1


def check_strength(password):
    try:
        validate_password(password)
    except ValidationError as exc:
        raise AppError("WEAK_PASSWORD", " ".join(exc.messages), status_code=400) from exc


def register(phone, password, first_name, last_name):
    check_strength(password)
    user = User(phone=phone, first_name=first_name, last_name=last_name)
    user.set_password(password)
    try:
        with transaction.atomic():
            user.save()
    except IntegrityError as exc:
        raise AppError("PHONE_TAKEN", "Bu raqam ro'yxatdan o'tgan") from exc
    return user


# ---------- Sessiya


def _hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def open_session(user):
    token = secrets.token_urlsafe(32)
    Session.objects.create(user=user, token_hash=_hash(token), used_at=timezone.now())
    return token


def session_user(token):
    now = timezone.now()
    session = (
        Session.objects.select_related("user")
        .filter(token_hash=_hash(token), used_at__gt=now - SESSION_IDLE)
        .first()
    )
    if session is None:
        return None
    # Har so'rovda emas, kuniga bir marta yoziladi.
    if now - session.used_at > timedelta(days=1):
        Session.objects.filter(id=session.id).update(used_at=now)
    return session.user


def close_session(token):
    Session.objects.filter(token_hash=_hash(token)).delete()


# ---------- Telegram


@transaction.atomic
def link_telegram(user, telegram_id):
    """Bitta Telegram - bitta akkaunt: oxirgi kirgan akkauntga bog'lanadi."""
    User.objects.filter(telegram_id=telegram_id).exclude(id=user.id).update(telegram_id=None)
    User.objects.filter(id=user.id).update(telegram_id=telegram_id)


def unlink_telegram(telegram_id):
    User.objects.filter(telegram_id=telegram_id).update(telegram_id=None)
