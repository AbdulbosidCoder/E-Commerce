from django.conf import settings
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.errors import AppError
from apps.core.views import PublicView

from . import services
from .auth import COOKIE
from .models import User
from .serializers import (
    LoginSerializer,
    LogoutSerializer,
    RegisterSerializer,
    TelegramSerializer,
    UserSerializer,
)
from .telegram import telegram_id

TAG = ["Kirish"]
COOKIE_AGE = 400 * 24 * 60 * 60  # Brauzerlar bundan uzog'iga ruxsat bermaydi.


def valid(serializer_class, request):
    serializer = serializer_class(data=request.data)
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


def signed_in(user, init_data="", status=200):
    """Qurilmani eslab qoladi. Telegram ichida bo'lsa, keyingi safar parolsiz kiradi."""
    if init_data and (tg := telegram_id(init_data)):
        services.link_telegram(user, tg)
    response = Response(UserSerializer(user).data, status=status)
    # httponly: sahifadagi kod tokenni o'qiy olmaydi. Lax: begona sayt bizning nomimizdan so'rov yubora olmaydi.
    response.set_cookie(
        COOKIE,
        services.open_session(user),
        max_age=COOKIE_AGE,
        httponly=True,
        samesite="Lax",
        secure=settings.COOKIE_SECURE,
    )
    return response


class LoginView(PublicView, APIView):
    @extend_schema(
        tags=TAG,
        summary="Kirish",
        description="Raqam yangi bo'lsa 404 `ACCOUNTS.NEW_USER`: ism-familiya bilan `register` ga yuboring.",
        request=LoginSerializer,
        responses=UserSerializer,
    )
    def post(self, request):
        data = valid(LoginSerializer, request)
        return signed_in(services.check_login(data["phone"], data["password"]), data["init_data"])


class RegisterView(PublicView, APIView):
    @extend_schema(
        tags=TAG, summary="Ro'yxatdan o'tish", request=RegisterSerializer, responses={201: UserSerializer}
    )
    def post(self, request):
        data = valid(RegisterSerializer, request)
        init_data = data.pop("init_data")
        return signed_in(services.register(**data), init_data, 201)


class TelegramLoginView(PublicView, APIView):
    @extend_schema(
        tags=TAG,
        summary="Telegram orqali parolsiz kirish",
        description="Avval shu Telegram ichida bir marta parol bilan kirilgan bo'lishi kerak.",
        request=TelegramSerializer,
        responses=UserSerializer,
    )
    def post(self, request):
        tg = telegram_id(valid(TelegramSerializer, request)["init_data"])
        user = User.objects.filter(telegram_id=tg).first() if tg else None
        if user is None:
            raise AppError("TELEGRAM_NOT_LINKED", "Telefon raqam va parol bilan kiring", status_code=404)
        return signed_in(user)


class LogoutView(PublicView, APIView):
    @extend_schema(tags=TAG, summary="Chiqish", request=LogoutSerializer, responses={204: None})
    def post(self, request):
        data = valid(LogoutSerializer, request)
        if token := request.COOKIES.get(COOKIE):
            services.close_session(token)
        # Telegram ichida "Chiqish" bosilsa, parolsiz kirish ham o'chadi.
        if data["init_data"] and (tg := telegram_id(data["init_data"])):
            services.unlink_telegram(tg)
        response = Response(status=204)
        response.delete_cookie(COOKIE, samesite="Lax")
        return response


class MeView(APIView):
    @extend_schema(tags=TAG, summary="Men kimman", responses=UserSerializer)
    def get(self, request):
        return Response(UserSerializer(request.user).data)
