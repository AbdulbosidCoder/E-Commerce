from rest_framework import serializers

from apps.core.phone import normalize_phone

from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "phone", "first_name", "last_name", "is_seller"]


class TelegramSerializer(serializers.Serializer):
    init_data = serializers.CharField(max_length=4096, help_text="Telegram.WebApp.initData")


class LoginSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=20, help_text="+998901234567")
    password = serializers.CharField(max_length=128, trim_whitespace=False)
    init_data = serializers.CharField(
        max_length=4096, required=False, allow_blank=True, default="", help_text="Telegram ichida ochilgan bo'lsa"
    )

    def validate_phone(self, value):
        try:
            return normalize_phone(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc


class RegisterSerializer(LoginSerializer):
    first_name = serializers.CharField(max_length=60)
    last_name = serializers.CharField(max_length=60)


class LogoutSerializer(serializers.Serializer):
    init_data = serializers.CharField(max_length=4096, required=False, allow_blank=True, default="")
