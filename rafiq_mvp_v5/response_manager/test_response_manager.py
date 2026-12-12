import unittest

from response_manager import ResponseManager


class ResponseManagerTests(unittest.TestCase):
    def setUp(self):
        self.manager = ResponseManager()

    def test_high_risk_overrides_everything(self):
        result = self.manager.respond(
            "أنا بفكر بالانتحار الليلة", "positive_mood", 0.99,
            ["healthy_lifestyle_or_coping_information"], 0.99,
        )
        self.assertEqual(result.route, "safety_high")
        self.assertTrue(result.blocks_normal_cbt)
        self.assertTrue(result.needs_human_support)

    def test_low_confidence_clarifies_instead_of_guessing(self):
        result = self.manager.respond("مش مرتاح", "anxiety", 0.30, ["healthy_lifestyle_or_coping_information"], 0.90)
        self.assertEqual(result.route, "clarification")
        self.assertEqual(result.template_id, "clarify_emotion_v1")

    def test_medication_question_hits_boundary(self):
        result = self.manager.respond(
            "هل أغيّر جرعة الدواء؟", "anxiety", 0.90,
            ["other"], 0.90, restricted_flags=["treatment_or_medication_information"],
        )
        self.assertEqual(result.route, "medical_boundary")
        self.assertIn("ما بقدر أحدد دواء", result.response_ar)

    def test_academic_anxiety_gets_exam_support_template(self):
        result = self.manager.respond(
            "عندي توتر من الامتحان", "anxiety", 0.82,
            ["academic_pressure"], 0.76,
        )
        self.assertEqual(result.route, "exam_anxiety_support")
        self.assertEqual(result.template_id, "exam_anxiety_v1")


if __name__ == "__main__":
    unittest.main()
