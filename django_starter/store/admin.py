from django.contrib import admin
from .models import CustomerProfile, EmailOTP, Order, Product, RegistrationField, StoreSetting

admin.site.register(StoreSetting)
admin.site.register(RegistrationField)
admin.site.register(Product)
admin.site.register(CustomerProfile)
admin.site.register(EmailOTP)


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_code", "user", "total_quantity", "total_amount", "payment_method", "order_status", "created_at")
    list_filter = ("order_status", "payment_method", "payment_verified")
    search_fields = ("order_code", "user__email", "payment_trx_id", "team_name")
