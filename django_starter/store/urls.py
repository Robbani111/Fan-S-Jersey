from django.urls import path
from . import views

urlpatterns = [
    path("", views.storefront, name="storefront"),
    path("api/send-otp/", views.send_otp, name="send_otp"),
    path("orders/<str:order_code>/invoice/", views.order_invoice, name="order_invoice"),
]
