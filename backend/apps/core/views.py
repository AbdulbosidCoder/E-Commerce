import logging

from django.core.cache import cache
from django.db import connection
from django.http import JsonResponse

from .errors import problem

log = logging.getLogger("sanad.health")


class PublicView:
    """Hammaga ochiq endpoint: kim so'rayotgani tekshirilmaydi, baza bekorga band bo'lmaydi."""

    authentication_classes = []
    permission_classes = []


def _check_db():
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")


def health(request):
    """Baza va Redis ishlayaptimi. Docker shu manzilni tekshirib turadi."""
    components = {}
    for name, check in (("postgres", _check_db), ("redis", lambda: cache.get("health"))):
        try:
            check()
            components[name] = "ok"
        except Exception:
            log.exception("%s ishlamayapti", name)
            components[name] = "down"
    ok = all(v == "ok" for v in components.values())
    return JsonResponse(
        {"status": "ok" if ok else "degraded", "components": components}, status=200 if ok else 503
    )


def not_found(request, exception=None):
    return JsonResponse(problem(request, 404, "NOT_FOUND"), status=404)


def server_error(request):
    return JsonResponse(problem(request, 500, "SERVER_ERROR"), status=500)
