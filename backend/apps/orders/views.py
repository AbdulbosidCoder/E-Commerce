from django.db.models import Count, Sum
from django.utils import timezone
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.auth import IsSeller
from apps.catalog.models import Product, Variant

from . import services
from .models import Order
from .serializers import CheckoutSerializer, OrderSerializer, OrderStatusSerializer, SummarySerializer

BUYER = ["Xaridor: buyurtmalar"]
SELLER = ["Sotuvchi: buyurtmalar"]
LOW_STOCK = 3
ORDERS = Order.objects.prefetch_related("items__product__images")

IDEMPOTENCY_KEY = OpenApiParameter(
    "Idempotency-Key",
    str,
    OpenApiParameter.HEADER,
    required=True,
    description="Har yangi buyurtma uchun yangi qiymat (8-64 belgi)",
)


def order_response(order_id, status=200):
    return Response(OrderSerializer(ORDERS.get(id=order_id)).data, status=status)


class BuyerView(generics.GenericAPIView):
    """Xaridor faqat o'z buyurtmalarini ko'radi."""

    serializer_class = OrderSerializer
    queryset = ORDERS

    def get_queryset(self):
        return ORDERS.filter(buyer=self.request.user)


class OrderListView(BuyerView):
    @extend_schema(tags=BUYER, summary="Buyurtmalarim", responses=OrderSerializer(many=True))
    def get(self, request):
        page = self.paginate_queryset(self.get_queryset())
        return self.get_paginated_response(OrderSerializer(page, many=True).data)

    @extend_schema(
        tags=BUYER,
        summary="Buyurtma berish",
        parameters=[IDEMPOTENCY_KEY],
        request=CheckoutSerializer,
        responses={201: OrderSerializer, 200: OrderSerializer},
    )
    def post(self, request):
        key = request.headers.get("Idempotency-Key", "")
        if not 8 <= len(key) <= 64:
            raise ValidationError({"Idempotency-Key": ["8-64 belgi bo'lishi kerak"]})
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order, created = services.place_order(request.user, key, serializer.validated_data)
        return order_response(order.id, 201 if created else 200)


class OrderDetailView(BuyerView):
    @extend_schema(tags=BUYER, summary="Bitta buyurtma")
    def get(self, request, pk):
        return Response(OrderSerializer(self.get_object()).data)


class OrderCancelView(BuyerView):
    @extend_schema(tags=BUYER, summary="Yangi buyurtmani bekor qilish", request=None)
    def post(self, request, pk):
        order = services.change_status(self.get_object().id, Order.Status.CANCELLED, by_buyer=True)
        return order_response(order.id)


class SellerOrderListView(generics.GenericAPIView):
    permission_classes = [IsSeller]
    serializer_class = OrderSerializer
    queryset = ORDERS

    @extend_schema(
        tags=SELLER,
        summary="Kelgan buyurtmalar",
        parameters=[OpenApiParameter("status", str, enum=Order.Status.values)],
        responses=OrderSerializer(many=True),
    )
    def get(self, request):
        rows = self.get_queryset()
        if status := request.query_params.get("status"):
            if status not in Order.Status.values:
                raise ValidationError({"status": ["Noma'lum holat"]})
            rows = rows.filter(status=status)
        return self.get_paginated_response(OrderSerializer(self.paginate_queryset(rows), many=True).data)


class SellerOrderDetailView(generics.GenericAPIView):
    permission_classes = [IsSeller]
    serializer_class = OrderSerializer
    queryset = ORDERS

    @extend_schema(tags=SELLER, summary="Bitta buyurtma")
    def get(self, request, pk):
        return Response(OrderSerializer(self.get_object()).data)


class SellerOrderStatusView(generics.GenericAPIView):
    permission_classes = [IsSeller]
    serializer_class = OrderSerializer
    queryset = ORDERS

    @extend_schema(
        tags=SELLER,
        summary="Buyurtma holatini o'zgartirish",
        description="new -> confirmed -> shipped -> delivered. Yuborilgunicha cancelled qilish mumkin.",
        request=OrderStatusSerializer,
    )
    def post(self, request, pk):
        serializer = OrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = services.change_status(self.get_object().id, serializer.validated_data["status"])
        return order_response(order.id)


class SellerSummaryView(APIView):
    permission_classes = [IsSeller]

    @extend_schema(tags=SELLER, summary="Bosh sahifa raqamlari", responses=SummarySerializer)
    def get(self, request):
        midnight = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
        today = Order.objects.filter(created_at__gte=midnight).exclude(status=Order.Status.CANCELLED)
        active = Product.Status.ACTIVE
        return Response(
            {
                "new_orders": Order.objects.filter(status=Order.Status.NEW).count(),
                **today.aggregate(today_orders=Count("id"), today_revenue=Sum("total", default=0)),
                "active_products": Product.objects.filter(status=active).count(),
                "low_stock": Variant.objects.filter(product__status=active, stock__lte=LOW_STOCK).count(),
            }
        )
