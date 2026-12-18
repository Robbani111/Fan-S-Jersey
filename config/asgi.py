"""ASGI entry point. HTTP pages use WSGI today; this file is ready if we add async later."""

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.prod")

application = get_asgi_application()
