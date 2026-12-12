"""Regression checks for human-readable English integration files."""

import csv
import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ENGLISH = ROOT / "data" / "english"


class EnglishIntegrationTests(unittest.TestCase):
    def test_report_has_expected_nonzero_counts(self):
        report = json.loads((ENGLISH / "english_integration_report_v1.json").read_text(encoding="utf-8"))
        self.assertGreater(report["esconv_usable_support_pairs"], 10_000)
        self.assertGreater(report["counselchat_review_rows"], 1_000)
        self.assertGreater(report["safety_queue_rows"], 0)

    def test_esconv_text_is_plain_and_reviewable(self):
        with (ENGLISH / "esconv_support_pairs_v1.csv").open(encoding="utf-8-sig", newline="") as handle:
            first = next(csv.DictReader(handle))
        self.assertTrue(first["record_id"].startswith("ESCONV_"))
        self.assertNotIn("<", first["input_text"] + first["response_text"])
        self.assertIn(first["split_candidate"], {"train_candidate", "dev_candidate", "test_candidate"})

    def test_counselchat_does_not_export_therapist_identity_fields(self):
        with (ENGLISH / "counselchat_qa_review_v1.csv").open(encoding="utf-8-sig", newline="") as handle:
            reader = csv.DictReader(handle)
            self.assertNotIn("therapistName", reader.fieldnames)
            self.assertNotIn("therapistUrl", reader.fieldnames)
            first = next(reader)
        self.assertEqual(first["use_class"], "review_only_not_direct_response_training")


if __name__ == "__main__":
    unittest.main()
