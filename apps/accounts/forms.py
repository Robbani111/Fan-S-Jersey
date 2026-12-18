import re

from django import forms
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password

from .models import RegistrationField

User = get_user_model()

PHONE_PATTERN = re.compile(r"^\+?[0-9][0-9\s\-]{6,19}$")


class RegistrationForm(forms.Form):
    """Fixed fields (name, email, password) plus the fields the admin enabled."""

    full_name = forms.CharField(label="পূর্ণ নাম", max_length=150)
    email = forms.EmailField(label="ইমেইল", max_length=150)
    password1 = forms.CharField(
        label="পাসওয়ার্ড", widget=forms.PasswordInput(attrs={"autocomplete": "new-password"})
    )
    password2 = forms.CharField(
        label="পাসওয়ার্ড আবার দিন",
        widget=forms.PasswordInput(attrs={"autocomplete": "new-password"}),
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.dynamic_fields = list(RegistrationField.objects.filter(is_enabled=True))
        for item in self.dynamic_fields:
            self.fields[self.field_name(item)] = self.build_field(item)

    @staticmethod
    def field_name(item):
        return f"field_{item.pk}"

    @staticmethod
    def build_field(item):
        common = {
            "label": item.label,
            "help_text": item.help_text,
            "required": item.is_required,
        }
        kind = item.field_type
        if kind == RegistrationField.EMAIL:
            return forms.EmailField(max_length=254, **common)
        if kind == RegistrationField.PHONE:
            return forms.RegexField(
                PHONE_PATTERN,
                max_length=20,
                error_messages={"invalid": "সঠিক ফোন নম্বর দিন।"},
                **common,
            )
        if kind == RegistrationField.NUMBER:
            return forms.DecimalField(max_digits=18, decimal_places=4, **common)
        if kind in RegistrationField.CHOICE_TYPES:
            choices = [(value, value) for value in item.choice_list()]
            if kind == RegistrationField.DROPDOWN:
                if not item.is_required:
                    choices = [("", "---------")] + choices
                return forms.ChoiceField(choices=choices, **common)
            return forms.ChoiceField(
                choices=choices, widget=forms.RadioSelect, **common
            )
        if kind == RegistrationField.CHECKBOX:
            return forms.BooleanField(**common)
        if kind == RegistrationField.DATE:
            return forms.DateField(
                widget=forms.DateInput(attrs={"type": "date"}), **common
            )
        return forms.CharField(max_length=255, **common)

    def clean_email(self):
        email = self.cleaned_data["email"].strip().lower()
        self.existing_user = User.objects.filter(username=email).first()
        if self.existing_user is not None:
            profile = getattr(self.existing_user, "customer_profile", None)
            if profile is not None and not profile.email_verified and not self.existing_user.is_active:
                raise forms.ValidationError(
                    "এই ইমেইল দিয়ে আগে নিবন্ধন শুরু হয়েছিল কিন্তু যাচাই হয়নি। "
                    "লগইন পেজে পাসওয়ার্ড দিয়ে ঢুকলে নতুন কোড পাঠানো হবে।"
                )
            raise forms.ValidationError("এই ইমেইল দিয়ে আগেই নিবন্ধন করা হয়েছে।")
        return email

    def clean(self):
        cleaned = super().clean()
        password1 = cleaned.get("password1")
        password2 = cleaned.get("password2")
        if password1 and password2:
            if password1 != password2:
                self.add_error("password2", "দুটি পাসওয়ার্ড মিলছে না।")
            else:
                try:
                    validate_password(password1)
                except forms.ValidationError as exc:
                    self.add_error("password1", exc)
        return cleaned

    def dynamic_values(self):
        """Yield (RegistrationField, text) for every enabled admin field."""
        for item in self.dynamic_fields:
            raw = self.cleaned_data.get(self.field_name(item))
            if item.field_type == RegistrationField.CHECKBOX:
                text = "yes" if raw else "no"
            elif raw is None:
                text = ""
            else:
                text = str(raw)
            yield item, text


class LoginForm(forms.Form):
    email = forms.EmailField(label="ইমেইল", max_length=150)
    password = forms.CharField(
        label="পাসওয়ার্ড", widget=forms.PasswordInput(attrs={"autocomplete": "current-password"})
    )


class OTPForm(forms.Form):
    code = forms.CharField(
        label="যাচাইকরণ কোড",
        max_length=10,
        widget=forms.TextInput(
            attrs={"inputmode": "numeric", "autocomplete": "one-time-code"}
        ),
    )
