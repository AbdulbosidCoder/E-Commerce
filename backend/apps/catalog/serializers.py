from django.conf import settings
from rest_framework import serializers

from .models import Category, Product, ProductImage, Variant


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "name_ru", "name_en", "position"]


class ImageSerializer(serializers.ModelSerializer):
    # Nisbiy manzil (/media/...): qaysi domendan ochilsa ham ishlaydi.
    image = serializers.CharField(source="image.url", read_only=True)
    thumb = serializers.CharField(source="thumb.url", read_only=True)

    class Meta:
        model = ProductImage
        fields = ["id", "image", "thumb", "position"]


class VariantSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)

    class Meta:
        model = Variant
        fields = ["id", "size", "color", "price", "old_price", "stock"]
        extra_kwargs = {
            "price": {"min_value": 1, "max_value": 10**12},
            "old_price": {"max_value": 10**12},
            "stock": {"max_value": 1_000_000},
        }

    def validate(self, data):
        # PATCH da DRF majburiy maydonlarni tekshirmaydi, shuning uchun o'zimiz tekshiramiz.
        if "price" not in data:
            raise serializers.ValidationError({"price": "Narx kerak"})
        if data.get("old_price") and data["old_price"] <= data["price"]:
            raise serializers.ValidationError({"old_price": "Eski narx yangisidan katta bo'lsin"})
        data.setdefault("size", "")
        data.setdefault("color", "")
        return data


class ProductListSerializer(serializers.ModelSerializer):
    thumb = serializers.SerializerMethodField()
    old_price = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "title", "category", "status", "min_price", "old_price", "in_stock", "thumb"]

    def get_thumb(self, obj) -> str | None:
        images = obj.images.all()
        return images[0].thumb.url if images else None

    def get_old_price(self, obj) -> int | None:
        """Eng arzon variantning eski narxi (ro'yxatda chegirma ko'rsatish uchun)."""
        return next((v.old_price for v in obj.variants.all() if v.price == obj.min_price and v.old_price), None)


class SellerProductListSerializer(ProductListSerializer):
    stock = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = [*ProductListSerializer.Meta.fields, "stock"]

    def get_stock(self, obj) -> int:
        return sum(v.stock for v in obj.variants.all())


class ProductDetailSerializer(serializers.ModelSerializer):
    images = ImageSerializer(many=True, read_only=True)
    variants = VariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "title",
            "description",
            "category",
            "status",
            "min_price",
            "in_stock",
            "images",
            "variants",
            "created_at",
        ]


class ProductWriteSerializer(serializers.ModelSerializer):
    variants = VariantSerializer(many=True, min_length=1, max_length=100)

    class Meta:
        model = Product
        fields = ["title", "description", "category", "variants"]

    def validate_variants(self, items):
        pairs = [(v["size"].lower(), v["color"].lower()) for v in items]
        if len(set(pairs)) != len(pairs):
            raise serializers.ValidationError("Bir xil o'lcham va rang ikki marta yozilgan")
        ids = [v["id"] for v in items if v.get("id")]
        if len(set(ids)) != len(ids):
            raise serializers.ValidationError("Bitta variant ikki marta yuborilgan")
        return items


class StatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Product.Status)


class ImagesUploadSerializer(serializers.Serializer):
    images = serializers.ListField(
        child=serializers.FileField(), max_length=settings.MAX_IMAGES_PER_PRODUCT, help_text="Bir nechta rasm"
    )


class CartVariantSerializer(serializers.ModelSerializer):
    """Savat uchun: variant + tovar nomi va rasmi, hozirgi narx va qoldiq bilan."""

    product_id = serializers.IntegerField(read_only=True)
    title = serializers.CharField(source="product.title", read_only=True)
    available = serializers.SerializerMethodField()
    thumb = serializers.SerializerMethodField()

    class Meta:
        model = Variant
        fields = ["id", "product_id", "title", "size", "color", "price", "old_price", "stock", "available", "thumb"]

    def get_available(self, obj) -> bool:
        return obj.product.status == Product.Status.ACTIVE and obj.stock > 0

    def get_thumb(self, obj) -> str | None:
        images = obj.product.images.all()
        return images[0].thumb.url if images else None
