"""Buyurtma berish va holatini o'zgartirish qoidalari."""
from django.db import IntegrityError, transaction
from django.db.models import F

from apps.catalog.models import Product, Variant
from apps.catalog.services import refresh_summary
from apps.core.errors import AppError

from .models import Order, OrderItem

S = Order.Status
# Qaysi holatdan qaysi holatga o'tish mumkin.
TRANSITIONS = {
    S.NEW: {S.CONFIRMED, S.CANCELLED},
    S.CONFIRMED: {S.SHIPPED, S.CANCELLED},
    S.SHIPPED: {S.DELIVERED},
    S.DELIVERED: set(),
    S.CANCELLED: set(),
}


def place_order(buyer, key, data):
    """(buyurtma, yangi_yaratildimi) qaytaradi."""
    try:
        return _place_order(buyer, key, data)
    except IntegrityError:
        # Xuddi shu kalit bilan parallel so'rov ulgurib qolgan bo'lsa, o'sha buyurtma qaytadi.
        existing = Order.objects.filter(buyer=buyer, idempotency_key=key).first()
        if existing is None:
            raise
        return existing, False


@transaction.atomic
def _place_order(buyer, key, data):
    wanted = {item["variant_id"]: item["quantity"] for item in data["items"]}
    # Qatorlar qulflanadi: oxirgi dona tovarni ikki kishi birdan sotib ololmaydi.
    variants = list(
        Variant.objects.select_for_update(of=("self",))
        .select_related("product")
        .filter(id__in=wanted)
        .order_by("id")
    )
    existing = Order.objects.filter(buyer=buyer, idempotency_key=key).first()
    if existing:
        return existing, False

    stock = {v.id: v.stock if v.product.status == Product.Status.ACTIVE else 0 for v in variants}
    problems = [
        {"loc": ["items", variant_id], "msg": str(stock.get(variant_id, 0))}
        for variant_id, quantity in wanted.items()
        if stock.get(variant_id, 0) < quantity
    ]
    if problems:
        raise AppError("OUT_OF_STOCK", "Ba'zi tovarlar qoldig'i yetarli emas", problems)

    total = sum(v.price * wanted[v.id] for v in variants)
    if data["expected_total"] != total:
        raise AppError("PRICE_CHANGED", "Narx o'zgardi, savatni qayta ko'ring")

    order = Order.objects.create(
        buyer=buyer,
        idempotency_key=key,
        total=total,
        **{field: data[field] for field in ("name", "phone", "address", "comment")},
    )
    OrderItem.objects.bulk_create(
        OrderItem(
            order=order,
            product=v.product,
            variant=v,
            title=v.product.title,
            size=v.size,
            color=v.color,
            price=v.price,
            quantity=wanted[v.id],
        )
        for v in variants
    )
    for v in variants:
        Variant.objects.filter(id=v.id).update(stock=F("stock") - wanted[v.id])
    refresh_summary(v.product_id for v in variants)
    return order, True


@transaction.atomic
def change_status(order_id, new_status, by_buyer=False):
    order = Order.objects.select_for_update().get(id=order_id)
    if order.status == new_status:
        return order
    allowed = TRANSITIONS[order.status]
    if by_buyer and order.status != S.NEW:
        allowed = set()
    if new_status not in allowed:
        raise AppError("BAD_TRANSITION", f"Bu buyurtmani o'zgartirib bo'lmaydi: {order.get_status_display()}")

    order.status = new_status
    order.save(update_fields=["status", "updated_at"])
    if new_status == S.CANCELLED:
        _return_stock(order)
    return order


def _return_stock(order):
    """Bekor qilingan buyurtma tovarlari omborga qaytadi."""
    items = {item.variant_id: item for item in order.items.all() if item.variant_id}
    list(Variant.objects.select_for_update().filter(id__in=items).order_by("id"))
    for variant_id, item in items.items():
        Variant.objects.filter(id=variant_id).update(stock=F("stock") + item.quantity)
    refresh_summary(item.product_id for item in items.values())
