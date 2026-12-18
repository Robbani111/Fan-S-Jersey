"""Create and check one-time codes."""

import hmac
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.utils import timezone
from django.utils.crypto import salted_hmac

from .delivery import send_otp_email
from .models import OTPVerification


class OTPCooldown(Exception):
    def __init__(self, seconds_left):
        super().__init__(f"Wait {seconds_left} seconds before asking for a new code.")
        self.seconds_left = seconds_left


class OTPRateLimited(Exception):
    """Too many codes were requested in the last hour."""


OK = "ok"
INVALID = "invalid"
EXPIRED = "expired"
LOCKED = "locked"
MISSING = "missing"


def hash_code(user_id, code):
    return salted_hmac("accounts.otp", f"{user_id}:{code}").hexdigest()


def issue_otp(user, purpose=OTPVerification.SIGNUP):
    """Create a fresh code and email it. Raises OTPCooldown / OTPRateLimited.

    OTPDeliveryError is raised if the email cannot be sent; the new code stays
    valid so the customer can press "resend" after the problem is fixed.
    """
    now = timezone.now()
    previous = OTPVerification.objects.filter(user=user, purpose=purpose)

    latest = previous.first()
    if latest is not None:
        elapsed = (now - latest.created_at).total_seconds()
        cooldown = settings.OTP_RESEND_COOLDOWN_SECONDS
        if elapsed < cooldown:
            raise OTPCooldown(int(cooldown - elapsed) + 1)

    recent = previous.filter(created_at__gte=now - timedelta(hours=1)).count()
    if recent >= settings.OTP_MAX_SENDS_PER_HOUR:
        raise OTPRateLimited()

    length = settings.OTP_LENGTH
    code = f"{secrets.randbelow(10 ** length):0{length}d}"

    with transaction.atomic():
        previous.filter(is_used=False).update(is_used=True)
        OTPVerification.objects.create(
            user=user,
            purpose=purpose,
            code_hash=hash_code(user.pk, code),
            expires_at=now + timedelta(seconds=settings.OTP_EXPIRY_SECONDS),
        )

    send_otp_email(user, code)


def seconds_until_resend(user, purpose=OTPVerification.SIGNUP):
    latest = OTPVerification.objects.filter(user=user, purpose=purpose).first()
    if latest is None:
        return 0
    elapsed = (timezone.now() - latest.created_at).total_seconds()
    remaining = settings.OTP_RESEND_COOLDOWN_SECONDS - elapsed
    return int(remaining) + 1 if remaining > 0 else 0


def verify_otp(user, code, purpose=OTPVerification.SIGNUP):
    """Return OK, INVALID, EXPIRED, LOCKED or MISSING."""
    code = (code or "").strip()
    with transaction.atomic():
        otp = (
            OTPVerification.objects.select_for_update()
            .filter(user=user, purpose=purpose, is_used=False)
            .first()
        )
        if otp is None:
            return MISSING
        if otp.expires_at <= timezone.now():
            return EXPIRED
        if otp.attempts >= settings.OTP_MAX_ATTEMPTS:
            return LOCKED

        OTPVerification.objects.filter(pk=otp.pk).update(attempts=F("attempts") + 1)
        if hmac.compare_digest(otp.code_hash, hash_code(user.pk, code)):
            otp.is_used = True
            otp.save(update_fields=["is_used"])
            return OK
        return INVALID
