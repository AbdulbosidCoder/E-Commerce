from django.db.models import ProtectedError
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import generics, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.auth import IsSeller
from apps.core.errors import AppError
from apps.core.views import PublicView

from . import cache, services
from .models import Category, Product, ProductImage, Variant
from .serializers import (
    CartVariantSerializer,
    CategorySerializer,
    ImagesUploadSerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ProductWriteSerializer,
    SellerProductListSerializer,
    StatusSerializer,
)

BUYER = ["Xaridor: katalog"]
SELLER = ["Sotuvchi: tovarlar"]
SELLER_CATEGORIES = ["Sotuvchi: kategoriyalar"]
ORDERINGS = {"new": ["-id"], "cheap": ["min_price", "-id"], "expensive": ["-min_price", "-id"]}


def query_int(request, name):
    raw = request.query_params.get(name)
    if not raw:
        return None
    if not raw.isascii() or not raw.isdigit() or len(raw) > 18:
        raise ValidationError({name: ["Butun son bo'lishi kerak"]})
    return int(raw)


def search_text(request):
    return request.query_params.get("search", "").replace("\x00", "").strip()[:100]


# ---------- Xaridor


class CategoryListView(PublicView, APIView):
    @extend_schema(tags=BUYER, summary="Kategoriyalar", responses=CategorySerializer(many=True))
    def get(self, request):
        return Response(
            cache.cached("categories", (), lambda: CategorySerializer(Category.objects.all(), many=True).data)
        )


class ProductListView(PublicView, generics.ListAPIView):
    serializer_class = ProductListSerializer
    queryset = Product.objects.filter(status=Product.Status.ACTIVE).prefetch_related("images", "variants")

    @extend_schema(
        tags=BUYER,
        summary="Sotuvdagi tovarlar",
        parameters=[
            OpenApiParameter("search", str, description="Nomi bo'yicha qidirish"),
            OpenApiParameter("category", int),
            OpenApiParameter("ordering", str, enum=list(ORDERINGS)),
        ],
    )
    def get(self, request):
        search = search_text(request)
        category = query_int(request, "category")
        ordering = request.query_params.get("ordering") or "new"
        if ordering not in ORDERINGS:
            raise ValidationError({"ordering": [f"Mumkin: {', '.join(ORDERINGS)}"]})

        def build():
            rows = self.get_queryset().order_by(*ORDERINGS[ordering])
            if search:
                rows = rows.filter(title__icontains=search)
            if category:
                rows = rows.filter(category_id=category)
            page = self.paginate_queryset(rows)
            return self.get_paginated_response(self.get_serializer(page, many=True).data).data

        page_number = request.query_params.get("page", "1")
        return Response(cache.cached("products", (search.lower(), category, ordering, page_number), build))


@extend_schema(tags=BUYER, summary="Bitta tovar")
class ProductDetailView(PublicView, generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    queryset = ProductListView.queryset


class CartVariantsView(PublicView, APIView):
    @extend_schema(
        tags=BUYER,
        summary="Savatdagi variantlarning hozirgi narxi va qoldig'i",
        parameters=[OpenApiParameter("ids", str, required=True, description="Masalan: 1,2,3")],
        responses=CartVariantSerializer(many=True),
    )
    def get(self, request):
        ids = [i for i in request.query_params.get("ids", "").split(",") if i]
        if len(ids) > 50 or not all(i.isascii() and i.isdigit() and len(i) <= 18 for i in ids):
            raise ValidationError({"ids": ["50 tagacha raqam, vergul bilan"]})
        rows = Variant.objects.filter(id__in=ids).select_related("product").prefetch_related("product__images")
        return Response(CartVariantSerializer(rows, many=True).data)


# ---------- Sotuvchi


@extend_schema(tags=SELLER_CATEGORIES)
@extend_schema_view(
    list=extend_schema(summary="Kategoriyalar ro'yxati"),
    create=extend_schema(summary="Kategoriya qo'shish"),
    retrieve=extend_schema(summary="Bitta kategoriya"),
    partial_update=extend_schema(summary="Kategoriyani o'zgartirish"),
    destroy=extend_schema(summary="Bo'sh kategoriyani o'chirish"),
)
class SellerCategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSeller]
    http_method_names = ["get", "post", "patch", "delete"]
    serializer_class = CategorySerializer
    queryset = Category.objects.all()
    pagination_class = None

    def perform_create(self, serializer):
        serializer.save()
        cache.clear()

    perform_update = perform_create

    def perform_destroy(self, instance):
        try:
            instance.delete()
        except ProtectedError as exc:
            raise AppError("CATEGORY_IN_USE", "Bu kategoriyada tovarlar bor") from exc
        cache.clear()


@extend_schema(tags=SELLER)
class SellerProductViewSet(viewsets.GenericViewSet):
    permission_classes = [IsSeller]
    serializer_class = ProductDetailSerializer
    queryset = Product.objects.prefetch_related("images", "variants")
    lookup_value_regex = "[0-9]{1,18}"

    def _detail(self, product_id, status=200):
        return Response(ProductDetailSerializer(self.get_queryset().get(id=product_id)).data, status=status)

    @extend_schema(
        summary="Barcha tovarlarim",
        parameters=[
            OpenApiParameter("status", str, enum=Product.Status.values),
            OpenApiParameter("search", str),
        ],
        responses=SellerProductListSerializer(many=True),
    )
    def list(self, request):
        rows = self.get_queryset()
        status = request.query_params.get("status")
        if status:
            if status not in Product.Status.values:
                raise ValidationError({"status": ["Noma'lum holat"]})
            rows = rows.filter(status=status)
        if search := search_text(request):
            rows = rows.filter(title__icontains=search)
        page = self.paginate_queryset(rows)
        return self.get_paginated_response(SellerProductListSerializer(page, many=True).data)

    @extend_schema(summary="Tovar qo'shish", request=ProductWriteSerializer, responses={201: ProductDetailSerializer})
    def create(self, request):
        serializer = ProductWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = services.save_product(Product(), serializer.validated_data)
        return self._detail(product.id, 201)

    @extend_schema(summary="Bitta tovar")
    def retrieve(self, request, pk=None):
        return Response(ProductDetailSerializer(self.get_object()).data)

    @extend_schema(
        summary="Tovarni o'zgartirish",
        description="`variants` yuborilsa, ro'yxatda yo'q variant o'chadi. `stock` yuborilmasa, qoldiq o'zgarmaydi.",
        request=ProductWriteSerializer,
    )
    def partial_update(self, request, pk=None):
        product = self.get_object()
        serializer = ProductWriteSerializer(product, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        services.save_product(product, serializer.validated_data)
        return self._detail(product.id)

    @extend_schema(summary="Tovarni o'chirish", responses={204: None})
    def destroy(self, request, pk=None):
        services.delete_product(self.get_object())
        return Response(status=204)

    @extend_schema(summary="Sotuvga chiqarish yoki arxivlash", request=StatusSerializer)
    @action(detail=True, methods=["post"], url_path="status")
    def set_status(self, request, pk=None):
        serializer = StatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = services.set_status(self.get_object(), serializer.validated_data["status"])
        return self._detail(product.id)

    @extend_schema(
        summary="Rasmlar qo'shish (bir nechta)",
        request={"multipart/form-data": ImagesUploadSerializer},
        responses={201: ProductDetailSerializer},
    )
    @action(detail=True, methods=["post"], url_path="images", parser_classes=[MultiPartParser])
    def add_images(self, request, pk=None):
        product = self.get_object()
        services.add_images(product, request.FILES.getlist("images"))
        return self._detail(product.id, 201)


class SellerImageView(generics.GenericAPIView):
    permission_classes = [IsSeller]
    queryset = ProductImage.objects.all()

    @extend_schema(tags=SELLER, summary="Rasmni o'chirish", request=None, responses={204: None})
    def delete(self, request, pk):
        services.delete_image(self.get_object())
        return Response(status=204)


class SellerMainImageView(generics.GenericAPIView):
    permission_classes = [IsSeller]
    queryset = ProductImage.objects.all()

    @extend_schema(tags=SELLER, summary="Asosiy rasm qilish", request=None, responses={204: None})
    def post(self, request, pk):
        services.make_main_image(self.get_object())
        return Response(status=204)
