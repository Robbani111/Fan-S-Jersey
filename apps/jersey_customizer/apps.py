from django.apps import AppConfig


class JerseyCustomizerConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.jersey_customizer"
    label = "jersey_customizer"
    verbose_name = "Jersey Customizer"
