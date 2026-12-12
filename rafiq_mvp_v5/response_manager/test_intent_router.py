"""Contract tests for the official five-context intent taxonomy."""

import unittest

from intent_router import IntentRouter


class IntentRouterTests(unittest.TestCase):
    def setUp(self):
        self.router = IntentRouter()

    def test_all_five_context_labels(self):
        cases = {
            "خايف من امتحان الجامعة والدرجات": "academic_pressure",
            "المواصلات والباص والزحمة مخليني متوتر": "commuting",
            "ضغط أهلي وعيلتي علي كثير": "family_pressure",
            "ما إلي نفس أدرس وعندي تسويف": "motivation",
            "مش مرتاح اليوم": "other",
        }
        for message, expected in cases.items():
            with self.subTest(message=message):
                prediction = self.router.predict(message)
                self.assertEqual(prediction.primary_label, expected)
                self.assertEqual(prediction.labels, [expected])
                self.assertEqual(prediction.method, "five_category_rules_v2")
                self.assertFalse(prediction.ambiguous)

    def test_restricted_flags_are_not_main_intents(self):
        prediction = self.router.predict("توتر الامتحان، هل أغيّر جرعة الدواء؟")
        self.assertEqual(prediction.primary_label, "academic_pressure")
        self.assertIn("treatment_or_medication_information", prediction.restricted_flags)

    def test_english_boundary_is_detected(self):
        prediction = self.router.predict("Should I change my medication dose?")
        self.assertIn("treatment_or_medication_information", prediction.restricted_flags)


if __name__ == "__main__":
    unittest.main()
