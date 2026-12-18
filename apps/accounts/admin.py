from django.contrib import admin

from .models import (
    CustomerProfile,
    OTPVerification,
    RegistrationField,
    RegistrationFieldValue,
)


@admin.register(RegistrationField)
class RegistrationFieldAdmin(admin.ModelAdmin):
    list_display = ("label", "field_type", "is_required", "is_enabled", "sort_order")
    list_editable = ("is_required", "is_enabled", "sort_order")
    list_filter = ("field_type", "is_enabled", "is_required")
    search_fields = ("label",)


class RegistrationFieldValueInline(admin.TabularInline):
    model = RegistrationFieldValue
    extra = 0


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "email_verified", "created_at")
    list_filter = ("email_verified",)
    search_fields = ("user__username", "user__email", "user__first_name")
    inlines = [RegistrationFieldValueInline]


@admin.register(OTPVerification)
class OTPVerificationAdmin(admin.ModelAdmin):
    list_display = ("user", "purpose", "created_at", "expires_at", "attempts", "is_used")
    list_filter = ("purpose", "is_used")
    exclude = ("code_hash",)
    readonly_fields = ("user", "purpose", "created_at", "expires_at", "attempts", "is_used")

    def has_add_permission(self, request):
        return False
