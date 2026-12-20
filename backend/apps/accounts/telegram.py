"""Telegram Mini App ochilganda beradigan `initData` ni tekshirish.

Imzo bot tokeni bilan qilinadi, shuning uchun uni boshqa odam yasay olmaydi.
https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
"""
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

from django.conf import settings

MAX_AGE = 24 * 60 * 60


def telegram_id(init_data):
    """Imzo to'g'ri bo'lsa Telegram foydalanuvchi ID si, aks holda None."""
    fields = dict(parse_qsl(init_data, keep_blank_values=True))
    given = fields.pop("hash", "").encode()
    text = "\n".join(f"{key}={fields[key]}" for key in sorted(fields)).encode()
    if not any(hmac.compare_digest(_sign(token, text), given) for token in settings.TELEGRAM_BOT_TOKENS):
        return None
    try:
        age = time.time() - int(fields["auth_date"])
        return int(json.loads(fields["user"])["id"]) if -60 < age < MAX_AGE else None
    except (KeyError, TypeError, ValueError):
        return None


def _sign(token, text):
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    return hmac.new(secret, text, hashlib.sha256).hexdigest().encode()
