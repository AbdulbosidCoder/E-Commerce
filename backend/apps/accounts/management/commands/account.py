"""Akkaunt ochish, parolni almashtirish yoki sotuvchi huquqini berish.

    docker compose exec backend python manage.py account +998901234567 --seller

Parol ekranda so'raladi: buyruqlar tarixida qolib ketmaydi.
"""
import sys
from getpass import getpass

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.accounts import services
from apps.accounts.models import User
from apps.core.errors import AppError
from apps.core.phone import normalize_phone


class Command(BaseCommand):
    help = "Akkaunt ochadi yoki borining parolini almashtiradi"

    def add_arguments(self, parser):
        parser.add_argument("phone")
        parser.add_argument("--first-name")
        parser.add_argument("--last-name")
        parser.add_argument("--seller", action="store_true", help="Sotuvchi huquqini beradi")

    @transaction.atomic
    def handle(self, *args, **options):
        try:
            phone = normalize_phone(options["phone"])
        except ValueError as exc:
            raise CommandError(str(exc)) from exc
        user = User.objects.filter(phone=phone).first() or User(phone=phone)
        created = user.pk is None
        if created and not (options["first_name"] and options["last_name"]):
            raise CommandError("Yangi akkaunt uchun --first-name va --last-name kerak")

        if sys.stdin.isatty():
            password = getpass("Parol: ")
            if getpass("Parolni takrorlang: ") != password:
                raise CommandError("Parollar bir xil emas")
        else:
            password = sys.stdin.readline().rstrip("\r\n")
        try:
            services.check_strength(password)
        except AppError as exc:
            raise CommandError(str(exc.detail)) from exc

        user.first_name = options["first_name"] or user.first_name
        user.last_name = options["last_name"] or user.last_name
        user.is_seller = user.is_seller or options["seller"]
        user.set_password(password)
        user.save()
        # Parol almashsa, eski qurilmalar chiqib ketadi.
        user.sessions.all().delete()
        role = "sotuvchi" if user.is_seller else "xaridor"
        self.stdout.write(f"{'Ochildi' if created else 'Yangilandi'}: {phone} ({role})")
