from django.test import TestCase


class PhaseTwoSetupTests(TestCase):
    def test_homepage_loads_in_bangla_and_confirms_database(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "custom-jersey")
        self.assertContains(response, "বাংলা")
        self.assertContains(response, "Database is connected")
        self.assertTrue(response.context["database_ok"])
