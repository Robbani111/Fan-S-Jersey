from django.core.management.base import BaseCommand
from django.db import connection


class Command(BaseCommand):
    help = "Confirm the database is reachable and print the server version."

    def handle(self, *args, **options):
        with connection.cursor() as cursor:
            if connection.vendor == "sqlite":
                cursor.execute("SELECT sqlite_version()")
            else:
                cursor.execute("SELECT VERSION()")
            version = cursor.fetchone()[0]
        self.stdout.write(
            self.style.SUCCESS(f"Database connection ok. Server version: {version}")
        )
