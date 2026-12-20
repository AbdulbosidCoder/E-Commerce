"""Tovar bilan bog'liq biznes qoidalar.

Qulflash tartibi doim bir xil: avval variantlar (id bo'yicha), keyin tovar.
Buyurtma berish ham shunday qiladi, shuning uchun ular bir-birini kutib qotib qolmaydi.
"""
from django.conf import settings
from django.db import transaction
from django.db.models import Max, Min, ProtectedError, Sum

from apps.core.errors import AppError

from . import cache, images
from .models import Product, ProductImage, Variant


def refresh_summary(product_ids):
    """Tovarning eng past narxi va "sotuvda bor" belgisini variantlardan qayta hisoblaydi."""
    for product_id in sorted(set(product_ids)):
        info = Variant.objects.filter(product_id=product_id).aggregate(price=Min("price"), stock=Sum("stock"))
        new = {"min_price": info["price"] or 0, "in_stock": bool(info["stock"])}
        Product.objects.filter(id=product_id).exclude(**new).update(**new)


@transaction.atomic
def save_product(product, data):
    """Tovar va uning variantlarini birga saqlaydi. Ro'yxatda yo'q variant o'chiriladi."""
    data = dict(data)
    variants = data.pop("variants", None)
    existing = {}
    if product.pk:
        existing = {v.id: v for v in product.variants.select_for_update().order_by("id")}
    for field, value in data.items():
        setattr(product, field, value)
    if product.pk:
        # Faqat tahrirlangan ustunlar: parallel buyurtma o'zgartirgan in_stock ustidan yozilmaydi.
        product.save(update_fields=[*data, "updated_at"])
    else:
        product.save()

    if variants is not None:
        keep = {v["id"] for v in variants if v.get("id")}
        if not keep <= existing.keys():
            raise AppError("VARIANT_NOT_FOUND", "Variant bu tovarga tegishli emas", status_code=400)
        product.variants.exclude(id__in=keep).delete()
        for item in variants:
            variant = existing.get(item.get("id")) or Variant(product=product)
            # "stock" yuborilmasa qoldiq o'zgarmaydi: tahrirlash paytida sotilgani yo'qolmaydi.
            for field, value in item.items():
                if field != "id":
                    setattr(variant, field, value)
            variant.save()
        refresh_summary([product.id])
    cache.clear()
    return product


@transaction.atomic
def set_status(product, status):
    if status == Product.Status.ACTIVE and not (product.variants.exists() and product.images.exists()):
        raise AppError("NOT_READY", "Sotuvga chiqarish uchun kamida 1 ta rasm va 1 ta variant kerak")
    product.status = status
    product.save(update_fields=["status", "updated_at"])
    cache.clear()
    return product


def delete_product(product):
    try:
        with transaction.atomic():
            product.delete()
            cache.clear()
    except ProtectedError as exc:
        raise AppError("HAS_ORDERS", "Bu tovarga buyurtma berilgan. O'chirish o'rniga arxivlang") from exc


def add_images(product, uploads):
    if not uploads:
        raise AppError("NO_IMAGES", "Rasm tanlanmagan", status_code=400)
    limit = settings.MAX_IMAGES_PER_PRODUCT
    too_many = AppError("TOO_MANY_IMAGES", f"Bitta tovarga {limit} tagacha rasm", status_code=400)
    if len(uploads) > limit:
        raise too_many
    # Og'ir ish (kichraytirish) baza qulflanmasdan oldin bajariladi.
    ready = [images.prepare(upload) for upload in uploads]
    with transaction.atomic():
        Product.objects.select_for_update().get(id=product.id)
        current = ProductImage.objects.filter(product_id=product.id)
        if current.count() + len(ready) > limit:
            raise too_many
        last = current.aggregate(m=Max("position"))["m"]
        start = 0 if last is None else last + 1
        for i, (full, thumb) in enumerate(ready):
            ProductImage.objects.create(product=product, image=full, thumb=thumb, position=start + i)
        cache.clear()


@transaction.atomic
def delete_image(image):
    product = Product.objects.select_for_update().get(id=image.product_id)
    if product.status == Product.Status.ACTIVE and product.images.count() == 1:
        raise AppError("LAST_IMAGE", "Sotuvdagi tovarda kamida 1 ta rasm qolishi kerak")
    image.delete()
    cache.clear()


@transaction.atomic
def make_main_image(image):
    Product.objects.select_for_update().get(id=image.product_id)
    others = ProductImage.objects.filter(product_id=image.product_id).exclude(id=image.id)
    for position, item in enumerate([image, *others]):
        ProductImage.objects.filter(id=item.id).update(position=position)
    cache.clear()
