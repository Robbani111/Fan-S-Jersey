from django.core.management.base import BaseCommand

from apps.accounts.models import RegistrationField


class Command(BaseCommand):
    help = "Add a starter 'phone number' registration field if none exist yet."

    def handle(self, *args, **options):
        if RegistrationField.objects.exists():
            self.stdout.write("Registration fields already exist. Nothing changed.")
            return
        RegistrationField.objects.create(
            label="ফোন নম্বর",
            field_type=RegistrationField.PHONE,
            is_required=False,
            is_enabled=True,
            sort_order=1,
        )
        self.stdout.write(self.style.SUCCESS("Added the starter phone number field."))
