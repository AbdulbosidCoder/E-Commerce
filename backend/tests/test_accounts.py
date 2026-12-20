"""Kirish, ro'yxatdan o'tish, Telegram va huquqlar."""
import hashlib
import hmac
import io
import json
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from urllib.parse import urlencode

import pytest
import yaml
from django.contrib.auth.hashers import Argon2PasswordHasher
from django.core.cache import cache
from django.core.management import CommandError, call_command
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.hashers import Argon2
from apps.accounts.models import Session, User

AUTH = "/api/v1/auth"
PHONE, PASSWORD = "+998901112233", "uzun-parol-77"
BOT_TOKEN = "111:test-token"
pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def isolated(settings):
    settings.CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    settings.TELEGRAM_BOT_TOKENS = [BOT_TOKEN]
    cache.clear()


def post(api, path, **body):
    return api.post(f"{AUTH}/{path}/", body, format="json")


def register(api, phone=PHONE, **extra):
    return post(api, "register", phone=phone, password=PASSWORD, first_name="Ali", last_name="Valiyev", **extra)


def init_data(user_id=42, token=BOT_TOKEN, age=0):
    fields = {"auth_date": str(int(time.time()) - age), "user": json.dumps({"id": user_id}), "query_id": "q"}
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    text = "\n".join(f"{k}={v}" for k, v in sorted(fields.items()))
    return urlencode({**fields, "hash": hmac.new(secret, text.encode(), hashlib.sha256).hexdigest()})


def test_new_phone_asks_for_name_then_registers():
    api = APIClient()
    first = post(api, "login", phone="90 111 22 33", password=PASSWORD)
    assert (first.status_code, first.data["code"]) == (404, "ACCOUNTS.NEW_USER")
    done = register(api)
    assert done.status_code == 201, done.data
    assert set(done.data) == {"id", "phone", "first_name", "last_name", "is_seller"}
    cookie = done.cookies["sanad_session"]
    assert cookie["httponly"] and cookie["samesite"] == "Lax"
    assert api.get(f"{AUTH}/me/").data["phone"] == PHONE
    # Parol ham, token ham bazada ochiq turmaydi.
    assert PASSWORD not in User.objects.get().password
    assert Session.objects.get().token_hash != cookie.value


def test_login_and_logout():
    register(APIClient())
    api = APIClient()
    assert api.get(f"{AUTH}/me/").status_code == 401
    assert post(api, "login", phone=PHONE, password="boshqa-parol").data["code"] == "ACCOUNTS.WRONG_PASSWORD"
    assert post(api, "login", phone=PHONE, password=PASSWORD).status_code == 200
    stolen = api.cookies["sanad_session"].value
    assert post(api, "logout").status_code == 204
    api.cookies["sanad_session"] = stolen
    assert api.get(f"{AUTH}/me/").status_code == 401


def test_register_cannot_take_over_or_become_seller():
    assert register(APIClient(), is_seller=True).data["is_seller"] is False
    again = register(APIClient())
    assert (again.status_code, again.data["code"]) == (409, "ACCOUNTS.PHONE_TAKEN")


@pytest.mark.parametrize("password", ["12345678", "qisqa"])
def test_weak_password_is_refused_before_asking_the_name(password):
    assert post(APIClient(), "login", phone=PHONE, password=password).data["code"] == "ACCOUNTS.WEAK_PASSWORD"
    assert User.objects.count() == 0


def test_guessing_is_blocked():
    register(APIClient())
    api = APIClient()
    codes = [post(api, "login", phone=PHONE, password=f"taxmin-{i}").status_code for i in range(11)]
    assert codes == [400] * 10 + [429]
    assert post(api, "login", phone=PHONE, password=PASSWORD).status_code == 429


def test_unused_session_expires():
    api = APIClient()
    register(api)
    Session.objects.update(used_at=timezone.now() - timedelta(days=2))
    assert api.get(f"{AUTH}/me/").status_code == 200
    assert timezone.now() - Session.objects.get().used_at < timedelta(minutes=1)
    Session.objects.update(used_at=timezone.now() - timedelta(days=91))
    assert api.get(f"{AUTH}/me/").status_code == 401


def test_telegram_remembers_the_login():
    assert post(APIClient(), "telegram", init_data=init_data()).data["code"] == "ACCOUNTS.TELEGRAM_NOT_LINKED"
    register(APIClient(), init_data=init_data())
    phone = APIClient()
    assert post(phone, "telegram", init_data=init_data()).data["phone"] == PHONE
    assert phone.get(f"{AUTH}/me/").status_code == 200
    # Chiqsa, Telegram ham parolsiz kirgizmaydi.
    post(phone, "logout", init_data=init_data())
    assert post(phone, "telegram", init_data=init_data()).status_code == 404


def test_telegram_moves_to_the_last_account():
    register(APIClient(), init_data=init_data())
    register(APIClient(), phone="+998904445566", init_data=init_data())
    assert post(APIClient(), "telegram", init_data=init_data()).data["phone"] == "+998904445566"


@pytest.mark.parametrize(
    "forge",
    [
        lambda: init_data(token="222:boshqa-bot"),
        lambda: init_data(age=25 * 60 * 60),
        lambda: init_data(user_id=7).replace("%3A+7%7D", "%3A+42%7D"),
        lambda: "hash=%D0%B6&user=x",
        lambda: "axlat",
    ],
)
def test_forged_telegram_data_is_refused(forge):
    register(APIClient(), init_data=init_data())
    assert forge() != init_data(user_id=7)
    assert post(APIClient(), "telegram", init_data=forge()).status_code == 404


def test_telegram_is_off_without_tokens(settings):
    settings.TELEGRAM_BOT_TOKENS = []
    register(APIClient(), init_data=init_data(token=""))
    assert User.objects.get().telegram_id is None


def test_every_private_address_is_closed():
    """Yangi endpoint qo'shilib himoyasi unutilsa, shu test yiqiladi."""
    paths = yaml.safe_load(APIClient().get("/api/schema/").content)["paths"]
    buyer = APIClient()
    register(buyer)
    public = {"/categories/", "/products/", "/products/{id}/", "/cart-variants/"}
    public |= {f"/auth/{name}/" for name in ("login", "register", "telegram", "logout")}
    checked = 0
    for path, methods in paths.items():
        short = path.removeprefix("/api/v1")
        if short in public:
            continue
        url = re.sub(r"\{\w+\}", "1", path)
        for method in methods:
            assert getattr(APIClient(), method)(url).status_code == 401, (method, path)
            if short.startswith("/seller/"):
                assert getattr(buyer, method)(url).status_code == 403, (method, path)
            checked += 1
    assert checked >= 20


def test_account_command(monkeypatch):
    def run(password, *args):
        monkeypatch.setattr("sys.stdin", io.StringIO(password + "\n"))
        call_command("account", *args)

    with pytest.raises(CommandError):
        run(PASSWORD, PHONE)
    run(PASSWORD, "90 111 22 33", "--first-name=Ali", "--last-name=Valiyev", "--seller")
    api = APIClient()
    assert post(api, "login", phone=PHONE, password=PASSWORD).data["is_seller"] is True
    # Parol almashsa, eski qurilma chiqib ketadi; ism va huquq qoladi.
    run("yangi-parol-88", PHONE)
    assert api.get(f"{AUTH}/me/").status_code == 401
    assert post(api, "login", phone=PHONE, password="yangi-parol-88").data["first_name"] == "Ali"
    assert User.objects.get().is_seller is True


def test_passwords_are_hashed_one_at_a_time(monkeypatch):
    """Ko'p odam birdan kirsa, server xotirasi tugab qotib qolmasin."""
    running, most = 0, 0
    guard = threading.Lock()

    def slow(*args):
        nonlocal running, most
        with guard:
            running += 1
            most = max(most, running)
        time.sleep(0.01)
        with guard:
            running -= 1
        return True

    monkeypatch.setattr(Argon2PasswordHasher, "encode", slow)
    monkeypatch.setattr(Argon2PasswordHasher, "verify", slow)
    with ThreadPoolExecutor(8) as pool:
        for i in range(16):
            pool.submit(Argon2().encode if i % 2 else Argon2().verify, "parol", "x")
    assert most == 1


@pytest.mark.django_db
def test_account_command_asks_the_password_twice(monkeypatch):
    class Terminal(io.StringIO):
        def isatty(self):
            return True

    command = "apps.accounts.management.commands.account.getpass"
    monkeypatch.setattr("sys.stdin", Terminal())
    args = ("account", "+998901112299", "--first-name", "Ali", "--last-name", "Valiyev")
    answers = iter(["uzun-parol-77", "uzun-parol-78", "uzun-parol-77", "uzun-parol-77"])
    monkeypatch.setattr(command, lambda prompt: next(answers))
    with pytest.raises(CommandError, match="bir xil emas"):
        call_command(*args)
    assert not User.objects.filter(phone="+998901112299").exists()
    call_command(*args, stdout=io.StringIO())
    assert User.objects.get(phone="+998901112299").check_password("uzun-parol-77")
