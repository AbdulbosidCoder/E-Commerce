"""Xaridor ko'radigan ro'yxatlar Redis'da qisqa vaqt saqlanadi: ko'p odam kirsa ham baza charchamaydi."""
import hashlib

from django.core.cache import cache
from django.db import transaction

TTL = 30
VERSION_KEY = "catalog:version"


def cached(name, params, build):
    version = cache.get_or_set(VERSION_KEY, 1, None)
    digest = hashlib.sha256(repr(params).encode()).hexdigest()[:24]
    return cache.get_or_set(f"catalog:{version}:{name}:{digest}", build, TTL)


def _bump():
    try:
        cache.incr(VERSION_KEY)
    except ValueError:
        # Kalit yo'q. 1 dan boshlansa, eski 1-versiya keshi qaytib qolishi mumkin.
        cache.set(VERSION_KEY, 2, None)


def clear():
    """Sotuvchi biror narsani o'zgartirsa, eski ro'yxatlar darhol bekor bo'ladi."""
    transaction.on_commit(_bump)
