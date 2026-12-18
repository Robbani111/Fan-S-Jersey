import re
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from . import otp
from .models import (
    CustomerProfile,
    OTPVerification,
    RegistrationField,
    RegistrationFieldValue,
)

User = get_user_model()
PASSWORD = "Strong-pass-2026"


def register_payload(email="rahim@example.com", **extra):
    data = {
        "full_name": "Rahim Uddin",
        "email": email,
        "password1": PASSWORD,
        "password2": PASSWORD,
    }
    data.update(extra)
    return data


def last_code():
    match = re.search(r"\b(\d{6})\b", mail.outbox[-1].body)
    return match.group(1)


@override_settings(ACCOUNTS_REQUIRE_OTP=True, OTP_RESEND_COOLDOWN_SECONDS=60)
class RegistrationAndOTPTests(TestCase):
    def setUp(self):
        cache.clear()

    def register(self, email="rahim@example.com", **extra):
        return self.client.post(
            reverse("accounts:register"), register_payload(email, **extra)
        )

    def test_register_creates_inactive_user_and_emails_a_code(self):
        response = self.register()
        self.assertRedirects(response, reverse("accounts:verify_otp"))
        user = User.objects.get(username="rahim@example.com")
        self.assertFalse(user.is_active)
        self.assertFalse(user.customer_profile.email_verified)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["rahim@example.com"])

    def test_password_is_hashed_and_code_is_not_stored_in_plain_text(self):
        self.register()
        user = User.objects.get(username="rahim@example.com")
        self.assertNotEqual(user.password, PASSWORD)
        self.assertTrue(user.check_password(PASSWORD))
        stored = OTPVerification.objects.get(user=user)
        self.assertNotEqual(stored.code_hash, last_code())
        self.assertEqual(len(stored.code_hash), 64)

    def test_correct_code_activates_and_logs_in(self):
        self.register()
        response = self.client.post(
            reverse("accounts:verify_otp"), {"code": last_code()}
        )
        self.assertRedirects(response, reverse("accounts:profile"))
        user = User.objects.get(username="rahim@example.com")
        self.assertTrue(user.is_active)
        self.assertTrue(user.customer_profile.email_verified)
        self.assertEqual(int(self.client.session["_auth_user_id"]), user.pk)

    def test_wrong_code_is_rejected(self):
        self.register()
        response = self.client.post(reverse("accounts:verify_otp"), {"code": "000000"})
        self.assertEqual(response.status_code, 200)
        self.assertFalse(User.objects.get(username="rahim@example.com").is_active)

    @override_settings(OTP_MAX_ATTEMPTS=3)
    def test_code_locks_after_too_many_wrong_attempts(self):
        self.register()
        real_code = last_code()
        wrong = "000000" if real_code != "000000" else "111111"
        for _ in range(3):
            self.client.post(reverse("accounts:verify_otp"), {"code": wrong})
        # Even the correct code no longer works once the limit is reached.
        self.client.post(reverse("accounts:verify_otp"), {"code": real_code})
        self.assertFalse(User.objects.get(username="rahim@example.com").is_active)

    def test_expired_code_is_rejected(self):
        self.register()
        user = User.objects.get(username="rahim@example.com")
        OTPVerification.objects.filter(user=user).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )
        self.assertEqual(otp.verify_otp(user, last_code()), otp.EXPIRED)
        self.assertFalse(User.objects.get(pk=user.pk).is_active)

    def test_resend_respects_cooldown(self):
        self.register()
        self.client.post(reverse("accounts:resend_otp"))
        self.assertEqual(len(mail.outbox), 1)  # blocked by the 60 second cooldown

    @override_settings(OTP_RESEND_COOLDOWN_SECONDS=0)
    def test_resend_sends_new_code_and_old_code_stops_working(self):
        self.register()
        old_code = last_code()
        self.client.post(reverse("accounts:resend_otp"))
        self.assertEqual(len(mail.outbox), 2)
        user = User.objects.get(username="rahim@example.com")
        if old_code != last_code():
            self.assertEqual(otp.verify_otp(user, old_code), otp.INVALID)
        self.assertEqual(otp.verify_otp(user, last_code()), otp.OK)

    @override_settings(OTP_RESEND_COOLDOWN_SECONDS=0, OTP_MAX_SENDS_PER_HOUR=2)
    def test_hourly_send_limit(self):
        self.register()
        self.client.post(reverse("accounts:resend_otp"))
        self.client.post(reverse("accounts:resend_otp"))
        self.assertEqual(len(mail.outbox), 2)

    def test_duplicate_email_is_rejected(self):
        User.objects.create_user("rahim@example.com", "rahim@example.com", PASSWORD)
        response = self.register()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(User.objects.filter(username="rahim@example.com").count(), 1)

    def test_weak_or_mismatched_password_is_rejected(self):
        response = self.client.post(
            reverse("accounts:register"),
            register_payload(password1="12345678", password2="12345678"),
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(User.objects.filter(username="rahim@example.com").exists())
        response = self.client.post(
            reverse("accounts:register"), register_payload(password2="different-pass-1")
        )
        self.assertFalse(User.objects.filter(username="rahim@example.com").exists())

    def test_unverified_user_cannot_log_in_but_gets_a_new_code(self):
        self.register()
        self.client.logout()
        OTPVerification.objects.all().update(
            created_at=timezone.now() - timedelta(minutes=10)
        )
        response = self.client.post(
            reverse("accounts:login"),
            {"email": "rahim@example.com", "password": PASSWORD},
        )
        self.assertRedirects(response, reverse("accounts:verify_otp"))
        self.assertEqual(len(mail.outbox), 2)
        self.assertNotIn("_auth_user_id", self.client.session)

    @override_settings(ACCOUNTS_REQUIRE_OTP=False)
    def test_otp_can_be_switched_off(self):
        response = self.register()
        self.assertRedirects(response, reverse("accounts:profile"))
        self.assertEqual(len(mail.outbox), 0)
        self.assertTrue(User.objects.get(username="rahim@example.com").is_active)


@override_settings(ACCOUNTS_REQUIRE_OTP=False)
class DynamicRegistrationFieldTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_enabled_fields_appear_and_disabled_fields_do_not(self):
        RegistrationField.objects.create(label="ফোন নম্বর", field_type="phone", sort_order=1)
        RegistrationField.objects.create(
            label="গোপন ফিল্ড", field_type="text", is_enabled=False, sort_order=2
        )
        response = self.client.get(reverse("accounts:register"))
        self.assertContains(response, "ফোন নম্বর")
        self.assertNotContains(response, "গোপন ফিল্ড")

    def test_fields_follow_sort_order(self):
        RegistrationField.objects.create(label="Second", sort_order=2)
        RegistrationField.objects.create(label="First", sort_order=1)
        html = self.client.get(reverse("accounts:register")).content.decode()
        self.assertLess(html.index("First"), html.index("Second"))

    def test_required_field_must_be_filled(self):
        field = RegistrationField.objects.create(label="Team", is_required=True)
        response = self.client.post(reverse("accounts:register"), register_payload())
        self.assertEqual(response.status_code, 200)
        self.assertFalse(User.objects.filter(username="rahim@example.com").exists())
        response = self.client.post(
            reverse("accounts:register"),
            register_payload(**{f"field_{field.pk}": "Blue Tigers"}),
        )
        self.assertRedirects(response, reverse("accounts:profile"))

    def test_values_are_saved_for_every_field_type(self):
        text = RegistrationField.objects.create(label="Team", field_type="text")
        phone = RegistrationField.objects.create(label="Phone", field_type="phone")
        number = RegistrationField.objects.create(label="Players", field_type="number")
        drop = RegistrationField.objects.create(
            label="Sport", field_type="dropdown", choices_text="Cricket\nFootball"
        )
        radio = RegistrationField.objects.create(
            label="Kind", field_type="radio", choices_text="Club\nSchool"
        )
        check = RegistrationField.objects.create(label="Agree", field_type="checkbox")
        date = RegistrationField.objects.create(label="Founded", field_type="date")
        data = {
            f"field_{text.pk}": "Blue Tigers",
            f"field_{phone.pk}": "+8801712345678",
            f"field_{number.pk}": "15",
            f"field_{drop.pk}": "Football",
            f"field_{radio.pk}": "Club",
            f"field_{check.pk}": "on",
            f"field_{date.pk}": "2020-05-01",
        }
        response = self.client.post(reverse("accounts:register"), register_payload(**data))
        self.assertRedirects(response, reverse("accounts:profile"))
        profile = CustomerProfile.objects.get(user__username="rahim@example.com")
        saved = {v.field_id: v.value for v in RegistrationFieldValue.objects.filter(profile=profile)}
        self.assertEqual(saved[text.pk], "Blue Tigers")
        self.assertEqual(saved[phone.pk], "+8801712345678")
        self.assertEqual(saved[drop.pk], "Football")
        self.assertEqual(saved[check.pk], "yes")
        self.assertEqual(saved[date.pk], "2020-05-01")

    def test_invalid_phone_and_choice_are_rejected(self):
        phone = RegistrationField.objects.create(label="Phone", field_type="phone", is_required=True)
        drop = RegistrationField.objects.create(
            label="Sport", field_type="dropdown", is_required=True, choices_text="Cricket\nFootball"
        )
        response = self.client.post(
            reverse("accounts:register"),
            register_payload(**{f"field_{phone.pk}": "abc", f"field_{drop.pk}": "Chess"}),
        )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(User.objects.filter(username="rahim@example.com").exists())


@override_settings(ACCOUNTS_REQUIRE_OTP=False, LOGIN_MAX_FAILURES=3)
class LoginAndPermissionTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(
            "rahim@example.com", "rahim@example.com", PASSWORD
        )
        CustomerProfile.objects.create(user=self.user, email_verified=True)

    def login(self, password=PASSWORD):
        return self.client.post(
            reverse("accounts:login"), {"email": "rahim@example.com", "password": password}
        )

    def test_login_and_logout(self):
        self.assertRedirects(self.login(), reverse("accounts:profile"))
        self.client.post(reverse("accounts:logout"))
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_logout_requires_post(self):
        self.login()
        self.client.get(reverse("accounts:logout"))
        self.assertIn("_auth_user_id", self.client.session)

    def test_profile_requires_login(self):
        response = self.client.get(reverse("accounts:profile"))
        self.assertEqual(response.status_code, 302)
        self.assertIn("/accounts/login/", response["Location"])

    def test_wrong_password_is_rejected(self):
        response = self.login("wrong-password")
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_login_is_blocked_after_repeated_failures(self):
        for _ in range(3):
            self.login("wrong-password")
        self.login()  # correct password, but the email is now locked out
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_next_redirect_only_to_own_site(self):
        url = reverse("accounts:login")
        response = self.client.post(
            url + "?next=https://evil.example/",
            {"email": "rahim@example.com", "password": PASSWORD},
        )
        self.assertRedirects(response, reverse("accounts:profile"))

    def test_password_reset_email_is_sent_to_registered_address(self):
        response = self.client.post(
            reverse("accounts:password_reset"), {"email": "rahim@example.com"}
        )
        self.assertRedirects(response, reverse("accounts:password_reset_done"))
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/accounts/reset/", mail.outbox[0].body)

    def test_public_pages_need_no_login(self):
        for name in ("accounts:register", "accounts:login", "core:home"):
            self.assertEqual(self.client.get(reverse(name)).status_code, 200)
