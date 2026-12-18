"""Customer accounts, admin-defined registration fields, and OTP codes.

Customers use Django's built-in User model (the email address is the login
name). Extra information lives in CustomerProfile and in RegistrationFieldValue
rows, so the administrator can change the registration form without any code
change and without touching the User table.
"""

from django.conf import settings
from django.db import models


class CustomerProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_profile",
    )
    email_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Profile of {self.user.get_username()}"


class RegistrationField(models.Model):
    """One extra question on the registration form, managed from the admin."""

    TEXT = "text"
    EMAIL = "email"
    PHONE = "phone"
    NUMBER = "number"
    DROPDOWN = "dropdown"
    RADIO = "radio"
    CHECKBOX = "checkbox"
    DATE = "date"
    FIELD_TYPE_CHOICES = [
        (TEXT, "Text"),
        (EMAIL, "Email"),
        (PHONE, "Phone"),
        (NUMBER, "Number"),
        (DROPDOWN, "Dropdown"),
        (RADIO, "Radio"),
        (CHECKBOX, "Checkbox"),
        (DATE, "Date"),
    ]
    CHOICE_TYPES = (DROPDOWN, RADIO)

    label = models.CharField(max_length=100)
    help_text = models.CharField(max_length=200, blank=True)
    field_type = models.CharField(
        max_length=20, choices=FIELD_TYPE_CHOICES, default=TEXT
    )
    choices_text = models.TextField(
        blank=True,
        help_text="For Dropdown and Radio only. Write one choice per line.",
    )
    is_required = models.BooleanField(default=False)
    is_enabled = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.label

    def choice_list(self):
        return [line.strip() for line in self.choices_text.splitlines() if line.strip()]


class RegistrationFieldValue(models.Model):
    profile = models.ForeignKey(
        CustomerProfile, on_delete=models.CASCADE, related_name="field_values"
    )
    field = models.ForeignKey(
        RegistrationField, on_delete=models.CASCADE, related_name="values"
    )
    value = models.TextField(blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["profile", "field"], name="unique_value_per_profile_field"
            )
        ]

    def __str__(self):
        return f"{self.field.label}: {self.value}"


class OTPVerification(models.Model):
    """A one-time code. Only a keyed hash of the code is stored."""

    SIGNUP = "signup"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="otp_codes"
    )
    purpose = models.CharField(max_length=20, default=SIGNUP)
    code_hash = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    is_used = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"OTP for {self.user_id} ({self.purpose})"
