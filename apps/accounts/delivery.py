"""How a one-time code reaches the customer.

Email works as soon as SMTP settings are present. SMS is an interface only:
no SMS provider is connected, and send_otp_sms says so instead of pretending.
"""

from django.conf import settings
from django.core.mail import send_mail


class OTPDeliveryError(Exception):
    """The code could not be delivered."""


def send_otp_email(user, code):
    minutes = max(1, settings.OTP_EXPIRY_SECONDS // 60)
    try:
        send_mail(
            subject="আপনার যাচাইকরণ কোড",
            message=(
                f"আপনার যাচাইকরণ কোড: {code}\n\n"
                f"কোডটি {minutes} মিনিট পর্যন্ত কার্যকর থাকবে। "
                "এই কোড কাউকে বলবেন না।"
            ),
            from_email=None,
            recipient_list=[user.email],
            fail_silently=False,
        )
    except Exception as exc:
        raise OTPDeliveryError(str(exc)) from exc


def send_otp_sms(phone_number, code):
    raise OTPDeliveryError(
        "No SMS provider is connected. Add one in apps/accounts/delivery.py."
    )
