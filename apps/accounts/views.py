from django.conf import settings
from django.contrib import messages
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.decorators import login_required
from django.db import IntegrityError, transaction
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from . import otp, ratelimit
from .delivery import OTPDeliveryError
from .forms import LoginForm, OTPForm, RegistrationForm
from .models import CustomerProfile, RegistrationFieldValue

User = get_user_model()

PENDING_SESSION_KEY = "pending_verification_user_id"
LOGIN_SCOPE = "login"


def _otp_required():
    return settings.ACCOUNTS_REQUIRE_OTP


def _send_code(request, user):
    """Send a code and tell the customer what happened. Returns True if sent."""
    try:
        otp.issue_otp(user)
    except otp.OTPCooldown as exc:
        messages.info(
            request, f"নতুন কোডের জন্য {exc.seconds_left} সেকেন্ড অপেক্ষা করুন।"
        )
        return False
    except otp.OTPRateLimited:
        messages.error(
            request, "এক ঘণ্টায় অনেকবার কোড চাওয়া হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।"
        )
        return False
    except OTPDeliveryError:
        messages.error(
            request,
            "কোড পাঠানো যায়নি। কিছুক্ষণ পরে 'আবার কোড পাঠান' চাপুন। "
            "সমস্যা থাকলে সাইটের অ্যাডমিনকে জানান।",
        )
        return False
    messages.success(request, "আপনার ইমেইলে একটি যাচাইকরণ কোড পাঠানো হয়েছে।")
    return True


def register(request):
    if request.user.is_authenticated:
        return redirect("accounts:profile")

    form = RegistrationForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    username=form.cleaned_data["email"],
                    email=form.cleaned_data["email"],
                    password=form.cleaned_data["password1"],
                    first_name=form.cleaned_data["full_name"],
                    is_active=not _otp_required(),
                )
                profile = CustomerProfile.objects.create(
                    user=user, email_verified=not _otp_required()
                )
                RegistrationFieldValue.objects.bulk_create(
                    [
                        RegistrationFieldValue(profile=profile, field=item, value=text)
                        for item, text in form.dynamic_values()
                    ]
                )
        except IntegrityError:
            form.add_error("email", "এই ইমেইল দিয়ে আগেই নিবন্ধন করা হয়েছে।")
            return render(request, "accounts/register.html", {"form": form})

        if not _otp_required():
            login(request, user)
            messages.success(request, "নিবন্ধন সম্পন্ন হয়েছে। স্বাগতম!")
            return redirect("accounts:profile")

        request.session[PENDING_SESSION_KEY] = user.pk
        _send_code(request, user)
        return redirect("accounts:verify_otp")

    return render(request, "accounts/register.html", {"form": form})


def _pending_user(request):
    user_id = request.session.get(PENDING_SESSION_KEY)
    if not user_id:
        return None
    return User.objects.filter(pk=user_id, is_active=False).first()


def verify_otp(request):
    user = _pending_user(request)
    if user is None:
        messages.info(request, "যাচাইয়ের জন্য প্রথমে নিবন্ধন করুন বা লগইন করুন।")
        return redirect("accounts:login")

    form = OTPForm(request.POST or None)
    if request.method == "POST" and form.is_valid():
        result = otp.verify_otp(user, form.cleaned_data["code"])
        if result == otp.OK:
            user.is_active = True
            user.save(update_fields=["is_active"])
            CustomerProfile.objects.filter(user=user).update(email_verified=True)
            request.session.pop(PENDING_SESSION_KEY, None)
            login(request, user)
            messages.success(request, "ইমেইল যাচাই হয়েছে। স্বাগতম!")
            return redirect("accounts:profile")
        if result == otp.INVALID:
            form.add_error("code", "কোডটি সঠিক নয়।")
        elif result == otp.EXPIRED:
            form.add_error(None, "কোডের মেয়াদ শেষ। নতুন কোড পাঠান।")
        elif result == otp.LOCKED:
            form.add_error(None, "অনেকবার ভুল কোড দেওয়া হয়েছে। নতুন কোড পাঠান।")
        else:
            form.add_error(None, "কোনো সক্রিয় কোড নেই। নতুন কোড পাঠান।")

    return render(
        request,
        "accounts/verify_otp.html",
        {
            "form": form,
            "email": user.email,
            "resend_wait": otp.seconds_until_resend(user),
        },
    )


@require_POST
def resend_otp(request):
    user = _pending_user(request)
    if user is None:
        return redirect("accounts:login")
    _send_code(request, user)
    return redirect("accounts:verify_otp")


def _safe_next(request):
    target = request.POST.get("next") or request.GET.get("next") or ""
    if target and url_has_allowed_host_and_scheme(
        target, allowed_hosts={request.get_host()}, require_https=request.is_secure()
    ):
        return target
    return ""


def login_view(request):
    if request.user.is_authenticated:
        return redirect("accounts:profile")

    form = LoginForm(request.POST or None)
    next_url = _safe_next(request)
    if request.method == "POST" and form.is_valid():
        email = form.cleaned_data["email"].strip().lower()
        password = form.cleaned_data["password"]
        ip = ratelimit.client_ip(request)
        limit = settings.LOGIN_MAX_FAILURES

        if (
            ratelimit.failure_count(LOGIN_SCOPE, f"email:{email}") >= limit
            or ratelimit.failure_count(LOGIN_SCOPE, f"ip:{ip}") >= limit * 4
        ):
            form.add_error(
                None,
                "অনেকবার ভুল চেষ্টা হয়েছে। কিছুক্ষণ (প্রায় ১৫ মিনিট) পরে আবার চেষ্টা করুন।",
            )
        else:
            user = authenticate(request, username=email, password=password)
            if user is not None:
                ratelimit.clear(LOGIN_SCOPE, f"email:{email}")
                login(request, user)
                return redirect(next_url or "accounts:profile")

            candidate = User.objects.filter(username=email, is_active=False).first()
            profile = getattr(candidate, "customer_profile", None) if candidate else None
            if (
                candidate is not None
                and profile is not None
                and not profile.email_verified
                and candidate.check_password(password)
                and _otp_required()
            ):
                request.session[PENDING_SESSION_KEY] = candidate.pk
                _send_code(request, candidate)
                return redirect("accounts:verify_otp")

            window = settings.LOGIN_LOCKOUT_SECONDS
            ratelimit.record_failure(LOGIN_SCOPE, f"email:{email}", window)
            ratelimit.record_failure(LOGIN_SCOPE, f"ip:{ip}", window)
            form.add_error(None, "ইমেইল বা পাসওয়ার্ড সঠিক নয়।")

    return render(request, "accounts/login.html", {"form": form, "next": next_url})


@require_POST
def logout_view(request):
    logout(request)
    messages.success(request, "আপনি লগআউট করেছেন।")
    return redirect("core:home")


@login_required
def profile(request):
    values = []
    customer = getattr(request.user, "customer_profile", None)
    if customer is not None:
        values = list(
            customer.field_values.select_related("field").order_by(
                "field__sort_order", "field__id"
            )
        )
    return render(request, "accounts/profile.html", {"values": values})
