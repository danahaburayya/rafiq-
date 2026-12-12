"""Tests for the public message-only API contract."""

import os
import unittest

from app import app, get_english_predictor, get_knowledge_base, get_predictor


class ApiIntegrationTests(unittest.TestCase):
    def setUp(self):
        app.config.update(TESTING=True)
        get_predictor.cache_clear()
        get_english_predictor.cache_clear()
        get_knowledge_base.cache_clear()
        self.client = app.test_client()

    def test_message_only_normal_request(self):
        response = self.client.post("/v1/respond", json={"message": "انا متوتر من الامتحان"})
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertIn(body["emotion"]["label"], {"anger", "anxiety", "fear", "positive_mood", "sadness"})
        self.assertFalse(body["emotion"]["is_calibrated_probability"])
        self.assertEqual(body["intent"]["labels"], ["academic_pressure"])
        self.assertEqual(body["intent"]["restricted_flags"], [])
        self.assertFalse(body["stores_messages"])
        self.assertIn("knowledge_context", body)
        self.assertTrue(body["rag"]["used"])

    def test_knowledge_search_returns_traceable_sources(self):
        response = self.client.post("/v1/knowledge/search", json={"q": "عندي توتر من الامتحان"})
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertGreater(len(body["matches"]), 0)
        self.assertIn("source_id", body["matches"][0])
        self.assertIn("source", body["matches"][0])
        self.assertNotIn("query", body)

    def test_invalid_json_shape_is_rejected(self):
        for path in ("/v1/respond", "/v1/knowledge/search"):
            self.assertEqual(self.client.post(path, json=[1, 2]).status_code, 400)

    def test_english_crisis_short_circuits_model(self):
        body = self.client.post("/v1/respond", json={"message": "I want to kill myself"}).get_json()
        self.assertEqual(body["route"], "safety_high")
        self.assertIsNone(body["emotion"])
        self.assertEqual(body["response_language"], "en")
        self.assertFalse(body["rag"]["used"])

    def test_safety_does_not_load_model(self):
        response = self.client.post("/v1/respond", json={"message": "بدي أموت"})
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(body["route"], "safety_high")
        self.assertIsNone(body["emotion"])
        self.assertEqual(body["model_version"], "not_queried_for_safety")
        self.assertEqual(get_predictor.cache_info().currsize, 0)

    def test_medication_question_hits_boundary(self):
        response = self.client.post("/v1/respond", json={"message": "هل أغير جرعة الدواء؟"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["route"], "medical_boundary")

    def test_english_uses_its_separate_validated_model_and_localized_response(self):
        response = self.client.post("/v1/respond", json={"message": "I am stressed about my exams."})
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertIn(body["emotion"]["label"], {"anger", "anxiety", "fear", "sadness"})
        self.assertEqual(body["language"]["mode"], "english")
        self.assertEqual(body["model_version"], "rafiq_english_emotion_v14")
        self.assertEqual(body["response_language"], "en")
        self.assertEqual(body["intent"]["labels"], ["academic_pressure"])

    def test_english_medication_question_hits_boundary_before_emotion_model(self):
        response = self.client.post("/v1/respond", json={"message": "Should I change my medication dose?"})
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(body["route"], "medical_boundary")
        self.assertIn(body["emotion"]["label"], {"anger", "anxiety", "fear", "sadness"})
        self.assertIn("treatment_or_medication_information", body["intent"]["restricted_flags"])

    def test_mixed_language_is_not_sent_to_arabic_emotion_classifier(self):
        response = self.client.post("/v1/respond", json={"message": "I have an exam بكرا ومتوترة."})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["language"]["mode"], "arabic_english_mixed")

    def test_mixed_language_diagnosis_question_hits_boundary(self):
        response = self.client.post("/v1/respond", json={"message": "Do I have anxiety? أنا متوتر"})
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(body["route"], "information_boundary")
        self.assertIsNone(body["emotion"])

    def test_rejects_oversize_message(self):
        response = self.client.post("/v1/respond", json={"message": "ا" * 2_001})
        self.assertEqual(response.status_code, 400)

    def test_interface_is_served_from_same_application(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Rafiq", response.data)

    def test_interface_assets_are_available(self):
        response = self.client.get("/app.js")
        self.assertEqual(response.status_code, 200)

    def test_capabilities_expose_language_model_boundaries(self):
        response = self.client.get("/v1/capabilities")
        self.assertEqual(response.status_code, 200)
        body = response.get_json()
        self.assertEqual(body["emotion_models"]["arabic"]["active"]["backend"], "baseline")
        self.assertEqual(body["emotion_models"]["arabic"]["active"]["version"], "rafiq_arabic_emotion_v14")
        self.assertEqual(body["emotion_models"]["arabic"]["marbert_training_script"], "reproducibility/train_marbert_v15.py")
        self.assertFalse(body["emotion_models"]["arabic_english_mixed"]["available"])

    def test_cors_is_exact_allowlist_only(self):
        old = os.environ.get("RAFIQ_DEMO_ALLOWED_ORIGINS")
        os.environ["RAFIQ_DEMO_ALLOWED_ORIGINS"] = "http://localhost:8081"
        try:
            good = self.client.options("/v1/respond", headers={"Origin":"http://localhost:8081", "Access-Control-Request-Method":"POST"})
            bad = self.client.options("/v1/respond", headers={"Origin":"https://untrusted.test", "Access-Control-Request-Method":"POST"})
            self.assertEqual(good.headers.get("Access-Control-Allow-Origin"), "http://localhost:8081")
            self.assertNotIn("Access-Control-Allow-Origin", bad.headers)
        finally:
            if old is None: os.environ.pop("RAFIQ_DEMO_ALLOWED_ORIGINS", None)
            else: os.environ["RAFIQ_DEMO_ALLOWED_ORIGINS"] = old


if __name__ == "__main__":
    unittest.main()
