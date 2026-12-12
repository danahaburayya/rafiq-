"""Integration tests for the supplied trained hybrid intent backoff."""
import unittest

from hybrid_intent import HybridIntentRouter


class HybridIntentRouterTests(unittest.TestCase):
    def setUp(self):
        self.router = HybridIntentRouter()

    def test_packaged_model_is_available(self):
        self.assertIsNotNone(self.router.model)

    def test_clear_palestinian_rule_is_preferred(self):
        prediction = self.router.predict("المواصلات والباص والزحمة مخليني متوتر")
        self.assertEqual(prediction.primary_label, "commuting")
        self.assertEqual(prediction.method, "hybrid_rule")

    def test_restricted_boundary_survives_ml_backoff(self):
        prediction = self.router.predict("Should I change my medication dose?")
        self.assertIn("treatment_or_medication_information", prediction.restricted_flags)
        self.assertIn(prediction.method, {"hybrid_ml_backoff", "hybrid_abstain_to_other"})

    def test_ambiguous_context_is_marked(self):
        prediction = self.router.predict("عندي امتحان وباص الجامعة متأخر")
        self.assertTrue(prediction.ambiguous)
        self.assertIn(prediction.method, {"hybrid_ml_backoff", "hybrid_abstain_to_other"})


if __name__ == "__main__":
    unittest.main()
