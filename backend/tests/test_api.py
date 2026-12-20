"""Asosiy zanjir va xavfli joylar: docker compose run --rm backend pytest"""
import threading
import uuid
from io import BytesIO

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.catalog.models import Category, Product, ProductImage, Variant
from apps.orders.models import Order

API = "/api/v1"
pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def isolated(settings, tmp_path):
    """Testlar haqiqiy rasm papkasi va haqiqiy keshga tegmaydi."""
    settings.MEDIA_ROOT = tmp_path
    settings.CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    cache.clear()


def client(phone="+998900000001", **fields):
    """Kirgan foydalanuvchi nomidan so'rov yuboradi."""
    user, _ = User.objects.get_or_create(phone=phone, defaults={"first_name": "Ali", "last_name": "Valiyev", **fields})
    result = APIClient()
    result.force_authenticate(user)
    return result


@pytest.fixture
def api():
    """Sotuvchi. U ham oddiy akkaunt, shuning uchun o'zi ham xarid qila oladi."""
    return client("+998900000000", is_seller=True)


def photo(name="a.jpg", size=(2400, 1200), fmt="JPEG"):
    out = BytesIO()
    Image.new("RGB", size, "green").save(out, fmt)
    return SimpleUploadedFile(name, out.getvalue())


def make_product(api, stock=5, price=100_000, title="Krossovka"):
    category, _ = Category.objects.get_or_create(name="Poyabzal")
    body = {
        "title": title,
        "category": category.id,
        "variants": [
            {"size": "42", "color": "Oq", "price": price, "stock": stock},
            {"size": "43", "color": "Oq", "price": price + 10_000, "stock": stock},
        ],
    }
    product = api.post(f"{API}/seller/products/", body, format="json")
    assert product.status_code == 201, product.data
    pid = product.data["id"]
    images = api.post(f"{API}/seller/products/{pid}/images/", {"images": [photo(), photo("b.jpg")]})
    assert images.status_code == 201, images.data
    live = api.post(f"{API}/seller/products/{pid}/status/", {"status": "active"}, format="json")
    assert live.status_code == 200, live.data
    return live.data


def checkout(api, variant_id, quantity=1, total=100_000, key=None):
    return api.post(
        f"{API}/orders/",
        {
            "name": "Ali",
            "phone": "90 123 45 67",
            "address": "Toshkent",
            "items": [{"variant_id": variant_id, "quantity": quantity}],
            "expected_total": total,
        },
        format="json",
        headers={"Idempotency-Key": key or uuid.uuid4().hex},
    )


def test_full_chain(api):
    product = make_product(api)
    listed = api.get(f"{API}/products/?search=KROSS").data
    assert [p["id"] for p in listed["results"]] == [product["id"]]
    assert listed["next_page"] is None

    buyer, variant = client(), product["variants"][0]["id"]
    order = checkout(buyer, variant, 2, 200_000)
    assert order.status_code == 201, order.data
    assert order.data["phone"] == "+998901234567"
    assert Variant.objects.get(id=variant).stock == 3

    for status in ("confirmed", "shipped", "delivered"):
        done = api.post(f"{API}/seller/orders/{order.data['id']}/status/", {"status": status}, format="json")
        assert done.data["status"] == status
    mine = buyer.get(f"{API}/orders/").data["results"]
    assert mine[0]["status"] == "delivered"


def test_images_are_resized_and_reordered(api, settings):
    product = make_product(api)
    first, second = product["images"]
    full = Image.open(settings.MEDIA_ROOT / first["image"].removeprefix("/media/"))
    assert full.size == (1600, 800)
    assert api.post(f"{API}/seller/images/{second['id']}/main/").status_code == 204
    images = api.get(f"{API}/products/{product['id']}/").data["images"]
    assert images[0]["id"] == second["id"]


def test_deleted_image_leaves_no_file(api, settings, django_capture_on_commit_callbacks):
    product = make_product(api)
    path = settings.MEDIA_ROOT / product["images"][0]["image"].removeprefix("/media/")
    assert path.exists()
    with django_capture_on_commit_callbacks(execute=True):
        assert api.delete(f"{API}/seller/images/{product['images'][0]['id']}/").status_code == 204
    assert not path.exists()
    last = api.delete(f"{API}/seller/images/{product['images'][1]['id']}/")
    assert last.data["code"] == "CATALOG.LAST_IMAGE"


def test_bad_uploads_are_rejected(api):
    product = make_product(api)
    url = f"{API}/seller/products/{product['id']}/images/"
    fake = SimpleUploadedFile("x.jpg", b"<script>alert(1)</script>")
    assert api.post(url, {"images": [fake]}).data["code"] == "CATALOG.BAD_IMAGE"
    many = [photo(f"{i}.jpg", (10, 10)) for i in range(9)]
    assert api.post(url, {"images": many}).data["code"] == "CATALOG.TOO_MANY_IMAGES"
    assert ProductImage.objects.count() == 2


def test_draft_is_hidden_and_needs_a_photo(api):
    category = Category.objects.create(name="Kiyim")
    body = {"title": "Ko'ylak", "category": category.id, "variants": [{"price": 5000}]}
    product = api.post(f"{API}/seller/products/", body, format="json").data
    assert api.get(f"{API}/products/{product['id']}/").status_code == 404
    live = api.post(f"{API}/seller/products/{product['id']}/status/", {"status": "active"}, format="json")
    assert live.status_code == 409
    assert live.data["code"] == "CATALOG.NOT_READY"


def test_edit_without_stock_keeps_sold_quantity(api):
    product = make_product(api)
    first = product["variants"][0]
    checkout(api, first["id"])
    edit = [{"id": first["id"], "size": "42", "color": "Oq", "price": 90_000}]
    saved = api.patch(f"{API}/seller/products/{product['id']}/", {"variants": edit}, format="json")
    assert saved.status_code == 200, saved.data
    assert [(v["id"], v["stock"]) for v in saved.data["variants"]] == [(first["id"], 4)]
    assert saved.data["min_price"] == 90_000


def test_variant_of_another_product_is_rejected(api):
    one, two = make_product(api), make_product(api, title="Boshqa")
    edit = {"variants": [{"id": two["variants"][0]["id"], "price": 1}]}
    assert api.patch(f"{API}/seller/products/{one['id']}/", edit, format="json").status_code == 400


def test_checkout_guards(api):
    product = make_product(api, stock=2)
    variant = product["variants"][0]["id"]
    short = checkout(api, variant, 3, 300_000)
    assert (short.status_code, short.data["code"]) == (409, "ORDERS.OUT_OF_STOCK")
    assert short.data["errors"] == [{"loc": ["items", variant], "msg": "2"}]
    assert checkout(api, variant, 1, 99).data["code"] == "ORDERS.PRICE_CHANGED"
    api.post(f"{API}/seller/products/{product['id']}/status/", {"status": "archived"}, format="json")
    assert checkout(api, variant).data["code"] == "ORDERS.OUT_OF_STOCK"
    assert Variant.objects.get(id=variant).stock == 2


def test_double_tap_creates_one_order(api):
    variant = make_product(api)["variants"][0]["id"]
    one = checkout(api, variant, key="same-key-1")
    two = checkout(api, variant, key="same-key-1")
    assert (one.status_code, two.status_code) == (201, 200)
    assert one.data["id"] == two.data["id"]
    assert Variant.objects.get(id=variant).stock == 4


def test_buyers_do_not_see_each_other_and_cancel_returns_stock(api):
    product = make_product(api, stock=1)
    variant, buyer, stranger = product["variants"][0]["id"], client(), client("+998900000002")
    order = checkout(buyer, variant).data
    assert stranger.get(f"{API}/orders/").data["results"] == []
    assert stranger.get(f"{API}/orders/{order['id']}/").status_code == 404
    assert stranger.post(f"{API}/orders/{order['id']}/cancel/").status_code == 404

    for _ in range(2):  # ikki marta bosilsa ham qoldiq bir marta qaytadi
        assert buyer.post(f"{API}/orders/{order['id']}/cancel/").data["status"] == "cancelled"
    assert Variant.objects.get(id=variant).stock == 1


def test_buyer_cannot_cancel_confirmed_order(api):
    variant, buyer = make_product(api)["variants"][0]["id"], client()
    order = checkout(buyer, variant).data
    api.post(f"{API}/seller/orders/{order['id']}/status/", {"status": "confirmed"}, format="json")
    cancel = buyer.post(f"{API}/orders/{order['id']}/cancel/")
    assert cancel.data["code"] == "ORDERS.BAD_TRANSITION"


def test_ordered_product_cannot_be_deleted(api):
    product = make_product(api)
    checkout(api, product["variants"][0]["id"])
    gone = api.delete(f"{API}/seller/products/{product['id']}/")
    assert (gone.status_code, gone.data["code"]) == (409, "CATALOG.HAS_ORDERS")
    assert ProductImage.objects.count() == 2


@pytest.mark.parametrize("query", ["page=0", "page=abc", "page=99999999999999999999", "category=x", "ordering=zzz"])
def test_bad_query_is_400(api, query):
    response = api.get(f"{API}/products/?{query}")
    assert response.status_code == 400
    assert response.data["request_id"]


def test_docs_open(api):
    assert api.get("/api/docs/").status_code == 200
    assert b"/seller/products/" in api.get("/api/schema/").content


@pytest.mark.django_db(transaction=True)
def test_last_items_are_never_oversold(api):
    """20 kishi bir vaqtda 5 dona tovarga talashsa, aniq 5 kishi oladi."""
    variant = make_product(api, stock=5)["variants"][0]["id"]
    buyers = [client(f"+9989000001{i:02}") for i in range(20)]
    codes = []

    def buy(buyer):
        try:
            codes.append(checkout(buyer, variant).status_code)
        finally:
            connection.close()

    threads = [threading.Thread(target=buy, args=[buyer]) for buyer in buyers]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert sorted(codes) == [201] * 5 + [409] * 15
    assert Variant.objects.get(id=variant).stock == 0
    assert Order.objects.count() == 5
    assert Product.objects.get().in_stock is True
