from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("seller/categories", views.SellerCategoryViewSet, basename="seller-category")
router.register("seller/products", views.SellerProductViewSet, basename="seller-product")

urlpatterns = [
    path("categories/", views.CategoryListView.as_view()),
    path("products/", views.ProductListView.as_view()),
    path("products/<int:pk>/", views.ProductDetailView.as_view()),
    path("cart-variants/", views.CartVariantsView.as_view()),
    path("seller/images/<int:pk>/", views.SellerImageView.as_view()),
    path("seller/images/<int:pk>/main/", views.SellerMainImageView.as_view()),
    *router.urls,
]
