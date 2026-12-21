import hashlib
import random
from datetime import timedelta
from django.contrib.auth.decorators import login_required
from django.core.mail import send_mail
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from .models import EmailOTP, Order, Product, RegistrationField, StoreSetting


def storefront(request):
    settings_obj = StoreSetting.objects.first()
    products = Product.objects.filter(active=True).order_by("-id")
    fields = RegistrationField.objects.filter(enabled=True)
    return render(request, "base.html", {
        "settings": settings_obj,
        "products": products,
        "registration_fields": fields,
    })


def send_otp(request):
    email = request.POST.get("email", "").strip().lower()
    if not email:
        return JsonResponse({"error": "ইমেইল ঠিকানা দিন।"}, status=400)
    code = f"{random.SystemRandom().randint(100000, 999999)}"
    otp_hash = hashlib.sha256(f"{email}:{code}".encode("utf-8")).hexdigest()
    EmailOTP.objects.create(
        email=email,
        otp_hash=otp_hash,
        expires_at=timezone.now() + timedelta(minutes=10),
    )
    send_mail(
        "JerseyCraft BD — Email OTP",
        f"আপনার ভেরিফিকেশন কোড হলো: {code} (১০ মিনিট কার্যকর)।",
        None,
        [email],
        fail_silently=True,
    )
    return JsonResponse({"sent": True, "message": "আপনার ইমেইলে OTP পাঠানো হয়েছে।"})


@login_required
def order_invoice(request, order_code):
    order = get_object_or_404(Order, order_code=order_code)
    if order.user != request.user and not request.user.is_staff:
        return JsonResponse({"error": "অননুমোদিত অ্যাক্সেস"}, status=403)
    return render(request, "invoice.html", {"order": order})
