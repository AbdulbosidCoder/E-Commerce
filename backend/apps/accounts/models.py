"""Akkauntlar. Xaridor va sotuvchi bitta jadvalda: sotuvchi - `is_seller` huquqi bor akkaunt.

Shuning uchun keyin panellar birlashsa yoki xaridorlar ham sotadigan bo'lsa, jadval o'zgarmaydi.
"""
from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models


class User(AbstractBaseUser):
    last_login = None  # Oxirgi kirish sessiyalardan ko'rinadi.

    phone = models.CharField(max_length=13, unique=True, help_text="+998901234567")
    first_name = models.CharField(max_length=60)
    last_name = models.CharField(max_length=60)
    is_seller = models.BooleanField(default=False)
    telegram_id = models.BigIntegerField(null=True, blank=True, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = "phone"
    objects = BaseUserManager()

    def __str__(self):
        return self.phone


class Session(models.Model):
    """Kirgan qurilma. Tokenning o'zi faqat qurilmada turadi, bazada uning izi (hash) saqlanadi."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sessions")
    token_hash = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    used_at = models.DateTimeField()
