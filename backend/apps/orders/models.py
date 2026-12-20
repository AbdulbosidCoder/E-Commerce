"""Buyurtma jadvallari. Nom va narx buyurtmaga nusxalanadi: keyin tovar o'zgarsa ham tarix buzilmaydi."""
from django.db import models

from apps.accounts.models import User
from apps.catalog.models import Product, Variant


class Order(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "Yangi"
        CONFIRMED = "confirmed", "Tasdiqlandi"
        SHIPPED = "shipped", "Yuborildi"
        DELIVERED = "delivered", "Yetkazildi"
        CANCELLED = "cancelled", "Bekor qilindi"

    buyer = models.ForeignKey(User, on_delete=models.PROTECT, related_name="orders", db_index=False)
    # Tugma ikki marta bosilsa ham bitta buyurtma yaratiladi.
    idempotency_key = models.CharField(max_length=64)
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=13)
    address = models.CharField(max_length=300)
    comment = models.CharField(max_length=500, blank=True)
    total = models.PositiveBigIntegerField()
    status = models.CharField(max_length=10, choices=Status, default=Status.NEW)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-id"]
        constraints = [models.UniqueConstraint(fields=["buyer", "idempotency_key"], name="order_once")]
        indexes = [
            models.Index(fields=["buyer", "-id"], name="order_buyer_idx"),
            models.Index(fields=["status", "-id"], name="order_status_idx"),
            models.Index(fields=["created_at"], name="order_created_idx"),
        ]

    @property
    def number(self) -> str:
        return f"S-{self.pk:06d}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="order_items")
    variant = models.ForeignKey(Variant, on_delete=models.SET_NULL, null=True, related_name="order_items")
    title = models.CharField(max_length=200)
    size = models.CharField(max_length=40, blank=True)
    color = models.CharField(max_length=40, blank=True)
    price = models.PositiveBigIntegerField()
    quantity = models.PositiveIntegerField()

    class Meta:
        ordering = ["id"]
