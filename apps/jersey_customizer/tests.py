from django.test import SimpleTestCase


class AppLoadedTests(SimpleTestCase):
    def test_app_is_importable(self):
        import importlib

        importlib.import_module("apps.jersey_customizer")
