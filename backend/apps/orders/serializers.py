from rest_framework import serializers

from apps.core.phone import normalize_phone

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    thumb = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ["id", "product", "variant", "title", "size", "color", "price", "quantity", "thumb"]

    def get_thumb(self, obj) -> str | None:
        images = obj.product.images.all()
        return images[0].thumb.url if images else None


class OrderSerializer(serializers.ModelSerializer):
    number = serializers.CharField(read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ["id", "number", "status", "total", "name", "phone", "address", "comment", "items", "created_at"]


class CartItemSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField(min_value=1, max_value=2**63 - 1)
    quantity = serializers.IntegerField(min_value=1, max_value=99)


class CheckoutSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    phone = serializers.CharField(max_length=20, help_text="+998901234567")
    address = serializers.CharField(max_length=300)
    comment = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    items = CartItemSerializer(many=True, min_length=1, max_length=50)
    expected_total = serializers.IntegerField(min_value=1, help_text="Xaridor ekranda ko'rgan summa")

    def validate_phone(self, value):
        try:
            return normalize_phone(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc

    def validate_items(self, items):
        if len({i["variant_id"] for i in items}) != len(items):
            raise serializers.ValidationError("Bitta variant ikki marta yuborilgan")
        return items


class OrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status)


class SummarySerializer(serializers.Serializer):
    new_orders = serializers.IntegerField()
    today_orders = serializers.IntegerField()
    today_revenue = serializers.IntegerField()
    active_products = serializers.IntegerField()
    low_stock = serializers.IntegerField(help_text="Qoldig'i kam variantlar soni")
