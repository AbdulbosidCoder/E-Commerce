"""Barcha xatolar bitta ko'rinishda qaytadi: status, code, module, detail, request_id."""
import logging

from rest_framework import status
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.response import Response

log = logging.getLogger("sanad.errors")


class AppError(APIException):
    """Biznes qoidasi buzilganda: ``raise AppError("OUT_OF_STOCK", "Qoldiq yetarli emas")``."""

    status_code = status.HTTP_409_CONFLICT

    def __init__(self, code, detail, errors=None, status_code=None):
        super().__init__(detail, code)
        self.app_code = code
        self.errors = errors
        if status_code:
            self.status_code = status_code


def problem(request, status_code, code, module="core", detail="", errors=None):
    return {
        "status": status_code,
        "title": code,
        "code": f"{module.upper()}.{code}",
        "module": module,
        "detail": detail,
        "errors": errors or [],
        "request_id": getattr(request, "request_id", "-"),
    }


def _flatten(data, loc=()):
    """DRF tekshiruv xatolarini [{loc: [maydon], msg: matn}] ro'yxatiga aylantiradi."""
    if isinstance(data, dict):
        return [e for key, value in data.items() for e in _flatten(value, (*loc, key))]
    if isinstance(data, list):
        result = []
        for i, value in enumerate(data):
            nested = isinstance(value, (dict, list))
            result += _flatten(value, (*loc, i) if nested else loc)
        return result
    return [{"loc": list(loc), "msg": str(data)}]


def exception_handler(exc, context):
    # Shu yerda chaqiriladi: yuqorida bo'lsa, DRF sozlamasi (SessionAuth) bilan aylanib qoladi.
    from rest_framework.views import exception_handler as drf_handler

    request = context["request"]
    module = type(context["view"]).__module__.split(".")[1]
    response = drf_handler(exc, context)

    if response is None:
        log.exception("request_id=%s %s", getattr(request, "request_id", "-"), request.path)
        return Response(problem(request, 500, "SERVER_ERROR", module), status=500)

    if isinstance(exc, AppError):
        body = problem(request, exc.status_code, exc.app_code, module, str(exc.detail), exc.errors)
    elif isinstance(exc, ValidationError):
        errors = _flatten(exc.detail)
        body = problem(request, 400, "VALIDATION", module, errors[0]["msg"] if errors else "", errors)
    else:
        code = getattr(exc, "default_code", "not_found").upper()
        body = problem(request, response.status_code, code, module, str(response.data.get("detail", "")))
    response.data = body
    return response
