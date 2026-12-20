from drf_spectacular.extensions import OpenApiAuthenticationExtension
from rest_framework.authentication import BaseAuthentication
from rest_framework.permissions import IsAuthenticated

from . import services

COOKIE = "sanad_session"


class SessionAuth(BaseAuthentication):
    def authenticate(self, request):
        token = request.COOKIES.get(COOKIE)
        user = services.session_user(token) if token else None
        return (user, token) if user else None

    def authenticate_header(self, request):
        # Shu sarlavha bo'lmasa DRF 401 o'rniga 403 qaytaradi.
        return "Session"


class IsSeller(IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.is_seller


class SessionAuthScheme(OpenApiAuthenticationExtension):
    target_class = SessionAuth
    name = "Kirish"

    def get_security_definition(self, auto_schema):
        return {"type": "apiKey", "in": "cookie", "name": COOKIE}
