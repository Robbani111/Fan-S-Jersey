from django.contrib.auth.models import User
from django.db import models


class StoreSetting(models.Model):
    brand_name = models.CharField(max_length=80, default="JerseyCraft BD")
    min_order_quantity = models.PositiveIntegerField(default=10)
    delivery_charge = models.PositiveIntegerField(default=120)
    bkash_number = models.CharField(max_length=32, default="01711-000000")
    nagad_number = models.CharField(max_length=32, default="01811-000000")
    dbbl_number = models.CharField(max_length=32, default="01911-000000")
    support_phone = models.CharField(max_length=32, default="+880 1711-000000")

    def __str__(self):
        return self.brand_name


class RegistrationField(models.Model):
    FIELD_TYPES = [
        ("text", "Text"),
        ("tel", "Phone"),
        ("textarea", "Textarea"),
        ("select", "Dropdown"),
        ("email", "Email"),
        ("url", "URL"),
    ]
    field_key = models.SlugField(unique=True)
    label_bn = models.CharField(max_length=100)
    field_type = models.CharField(max_length=20, choices=FIELD_TYPES, default="text")
    options = models.TextField(blank=True, help_text="Comma separated options for dropdown")
    required = models.BooleanField(default=False)
    enabled = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "id"]

    def __str__(self):
        return self.label_bn


class CustomerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    email_verified = models.BooleanField(default=False)
    custom_fields = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return self.user.email


class EmailOTP(models.Model):
    email = models.EmailField()
    otp_hash = models.CharField(max_length=128)
    attempts = models.PositiveSmallIntegerField(default=0)
    used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)


class Product(models.Model):
    name_bn = models.CharField(max_length=120)
    category = models.CharField(max_length=40, default="football")
    description_bn = models.TextField(blank=True)
    base_price = models.PositiveIntegerField()
    image = models.ImageField(upload_to="products/", blank=True, null=True)
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name_bn} (৳{self.base_price})"


class Order(models.Model):
    PAYMENT_METHODS = [
        ("bkash", "bKash"),
        ("nagad", "Nagad"),
        ("dbbl", "Dutch-Bangla / Rocket"),
        ("pay_later", "Order Without Payment"),
    ]
    ORDER_STATUSES = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("in_production", "In Production"),
        ("shipped", "Shipped"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
    ]

    order_code = models.CharField(max_length=24, unique=True)
    user = models.ForeignKey(User, on_delete=models.PROTECT)
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    collar_type = models.CharField(max_length=32)
    sleeve_type = models.CharField(max_length=32)
    fabric_type = models.CharField(max_length=32)
    team_name = models.CharField(max_length=80, blank=True)
    logo = models.ImageField(upload_to="logos/", blank=True, null=True)
    custom_design = models.ImageField(upload_to="designs/", blank=True, null=True)
    size_breakdown = models.JSONField(default=dict)
    total_quantity = models.PositiveIntegerField()
    total_amount = models.PositiveIntegerField()
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHODS, default="pay_later")
    payment_sender_number = models.CharField(max_length=32, blank=True)
    payment_trx_id = models.CharField(max_length=64, blank=True)
    payment_verified = models.BooleanField(default=False)
    order_status = models.CharField(max_length=24, choices=ORDER_STATUSES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.order_code
