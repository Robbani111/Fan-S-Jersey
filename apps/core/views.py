from django.conf import settings
from django.db import connection
from django.shortcuts import render


def home(request):
    """Show that the project and database connection are ready."""
    database_ok = True
    database_version = ""
    database_error = ""
    try:
        with connection.cursor() as cursor:
            if connection.vendor == "sqlite":
                cursor.execute("SELECT sqlite_version()")
            else:
                cursor.execute("SELECT VERSION()")
            database_version = cursor.fetchone()[0]
    except Exception as exc:
        database_ok = False
        if settings.DEBUG:
            database_error = str(exc)

    return render(
        request,
        "core/home.html",
        {
            "database_ok": database_ok,
            "database_version": database_version,
            "database_error": database_error,
        },
    )
