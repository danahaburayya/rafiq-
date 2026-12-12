import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "reproducibility"))
from stage_student_survey_v21 import stage

class SurveyStagingTests(unittest.TestCase):
    def test_only_fragments_and_quarantine_without_text(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "input.txt"
            source.write_text("1. سؤال تجريبي\n2 ردًا\nتوتر\nI want to kill myself\n", encoding="utf-8")
            out = Path(folder) / "private"
            summary = stage(source, out)
            self.assertEqual(summary["candidate_fragments"], 1)
            self.assertEqual(summary["quarantined_fragments"], 1)
            candidate = json.loads((out / "private_fragments_pending_review.jsonl").read_text(encoding="utf-8"))
            self.assertIsNone(candidate["participant_id"])
            self.assertFalse(candidate["complete_response_verified"])
            self.assertIsNone(candidate["emotion_label"])
            self.assertNotIn("kill myself", (out / "quarantined_ids_no_text.jsonl").read_text(encoding="utf-8"))
            self.assertTrue((out / "private_reviewer_1.csv").read_bytes().startswith(b"\xef\xbb\xbf"))

    def test_fragment_count_mismatch_is_recorded(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "input.txt"
            source.write_text("1. سؤال\n4 ردًا\nتوتر\n", encoding="utf-8")
            result = stage(source, Path(folder) / "private")
            self.assertEqual(result["questions_with_count_mismatch"], 1)

if __name__ == "__main__": unittest.main()
