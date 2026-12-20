"""Loyiha sozlamalari. O'zgaradigan qiymatlar ildizdagi .env faylidan keladi."""
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ["SECRET_KEY"]
DEBUG = os.getenv("DEBUG", "0") == "1"
ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

INSTALLED_APPS = [
    "django.contrib.postgres",
    "django.contrib.staticfiles",
    "rest_framework",
    "drf_spectacular",
    "drf_spectacular_sidecar",
    "apps.core",
    "apps.accounts",
    "apps.catalog",
    "apps.orders",
]

MIDDLEWARE = [
    "apps.core.middleware.RequestIdMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
TEMPLATES = [
    {"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True}
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "HOST": os.getenv("POSTGRES_HOST", "postgres"),
        "PORT": os.getenv("POSTGRES_PORT", "5432"),
        "NAME": os.getenv("POSTGRES_DB", "sanad"),
        "USER": os.getenv("POSTGRES_USER", "sanad"),
        "PASSWORD": os.getenv("POSTGRES_PASSWORD", ""),
        # Ulanishlar qayta ishlatiladi: har so'rovda bazaga yangidan ulanilmaydi.
        "OPTIONS": {
            "pool": {"min_size": 2, "max_size": int(os.getenv("WEB_THREADS", "8")), "timeout": 20}
        },
    }
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_USER_MODEL = "accounts.User"
PASSWORD_HASHERS = ["apps.accounts.hashers.Argon2"]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
]
# HTTPS ga o'tilganda 1 qilinadi: kirish belgisi ochiq (http) aloqada yuborilmaydi.
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "0") == "1"
# Telegram orqali kirish. Token yo'q bo'lsa faqat raqam va parol ishlaydi.
TELEGRAM_BOT_TOKENS = [t for t in (os.getenv("BUYER_BOT_TOKEN"), os.getenv("SELLER_BOT_TOKEN")) if t]

CACHES = {
    "default": {
        "BACKEND": "django.core.cache.backends.redis.RedisCache",
        "LOCATION": os.getenv("REDIS_URL", "redis://redis:6379/0"),
    }
}

LANGUAGE_CODE = "en"
TIME_ZONE = "Asia/Tashkent"
USE_TZ = True

STATIC_URL = "/api/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Rasmlar hozircha oddiy papkada turadi.
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
FILE_UPLOAD_PERMISSIONS = 0o644
MAX_IMAGE_MB = 15
MAX_IMAGES_PER_PRODUCT = 10

REST_FRAMEWORK = {
    # Standart holat - yopiq. Ochiq endpoint buni o'zida aniq yozadi (PublicView).
    "DEFAULT_AUTHENTICATION_CLASSES": ["apps.accounts.auth.SessionAuth"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    # Faqat JSON: begona saytdagi oddiy forma so'rov yubora olmaydi.
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "UNAUTHENTICATED_USER": None,
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PAGINATION_CLASS": "apps.core.pagination.NextPagePagination",
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "EXCEPTION_HANDLER": "apps.core.errors.exception_handler",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Sanad API",
    "DESCRIPTION": (
        "Xaridor va sotuvchi uchun API.\n\n"
        "Avval `auth/login` ni bajaring: brauzer sizni eslab qoladi va qolgan so'rovlar ishlaydi. "
        "`seller/` manzillari uchun sotuvchi akkaunti kerak."
    ),
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "SWAGGER_UI_DIST": "SIDECAR",
    "SWAGGER_UI_FAVICON_HREF": "SIDECAR",
    "SWAGGER_UI_SETTINGS": {"persistAuthorization": True, "tryItOutEnabled": True},
    "TAGS": [
        {"name": "Kirish"},
        {"name": "Xaridor: katalog"},
        {"name": "Xaridor: buyurtmalar"},
        {"name": "Sotuvchi: tovarlar"},
        {"name": "Sotuvchi: kategoriyalar"},
        {"name": "Sotuvchi: buyurtmalar"},
    ],
    "ENUM_NAME_OVERRIDES": {
        "ProductStatus": "apps.catalog.models.Product.Status",
        "OrderStatus": "apps.orders.models.Order.Status",
    },
}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {"line": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
    "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "line"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}
