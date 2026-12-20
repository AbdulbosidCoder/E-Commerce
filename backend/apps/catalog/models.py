"""Katalog jadvallari: kategoriya -> tovar -> variantlar (o'lcham/rang) va rasmlar.

Narxlar butun so'mda saqlanadi.
"""
import uuid

from django.contrib.postgres.indexes import GinIndex, OpClass
from django.db import models, transaction
from django.db.models.functions import Upper
from django.db.models.signals import post_delete
from django.dispatch import receiver


class Category(models.Model):
    name = models.CharField(max_length=80, unique=True, help_text="O'zbekcha nomi")
    name_ru = models.CharField(max_length=80, blank=True)
    name_en = models.CharField(max_length=80, blank=True)
    position = models.PositiveIntegerField(default=0, help_text="Kichik raqam oldinda turadi")

    class Meta:
        ordering = ["position", "id"]

    def __str__(self):
        return self.name


class Product(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Qoralama"
        ACTIVE = "active", "Sotuvda"
        ARCHIVED = "archived", "Arxivda"

    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="products")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, max_length=5000)
    status = models.CharField(max_length=10, choices=Status, default=Status.DRAFT)
    # Variantlardan hisoblangan qisqacha ma'lumot: ro'yxat tez ochilishi uchun.
    min_price = models.PositiveBigIntegerField(default=0, editable=False)
    in_stock = models.BooleanField(default=False, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-id"]
        indexes = [
            models.Index(fields=["status", "-id"], name="product_new_idx"),
            models.Index(fields=["status", "category", "-id"], name="product_category_idx"),
            models.Index(fields=["status", "min_price"], name="product_price_idx"),
            # Nomning istalgan qismi bo'yicha tez qidirish.
            GinIndex(OpClass(Upper("title"), name="gin_trgm_ops"), name="product_title_trgm_idx"),
        ]

    def __str__(self):
        return self.title


class Variant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    size = models.CharField(max_length=40, blank=True)
    color = models.CharField(max_length=40, blank=True)
    price = models.PositiveBigIntegerField()
    old_price = models.PositiveBigIntegerField(null=True, blank=True, help_text="Chegirmadan oldingi narx")
    stock = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["id"]
        constraints = [
            # Tekshiruv saqlash oxirida bo'ladi: ikki variantning o'lchamini almashtirish mumkin.
            models.UniqueConstraint(
                fields=["product", "size", "color"],
                name="variant_unique",
                deferrable=models.Deferrable.DEFERRED,
            ),
            models.CheckConstraint(condition=models.Q(price__gt=0), name="variant_price_positive"),
        ]


def _path(prefix, instance):
    return f"products/{instance.product_id}/{prefix}{uuid.uuid4().hex}.jpg"


def image_path(instance, filename):
    return _path("", instance)


def thumb_path(instance, filename):
    return _path("thumb_", instance)


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to=image_path)
    thumb = models.ImageField(upload_to=thumb_path)
    position = models.PositiveIntegerField(default=0, help_text="0 - asosiy rasm")

    class Meta:
        ordering = ["position", "id"]


@receiver(post_delete, sender=ProductImage)
def delete_files(sender, instance, **kwargs):
    """Bazadan o'chgan rasm papkada ham qolib ketmasin."""
    transaction.on_commit(lambda: (instance.image.delete(save=False), instance.thumb.delete(save=False)))
