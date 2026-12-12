"""Tests for leakage guards; no model is trained or dataset modified."""
import csv
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "reproducibility"))
from train_marbert_v15 import load_rows
from train_marbert_controlled import load_csv


class DataGuardTests(unittest.TestCase):
    def make_file(self, folder, rows):
        path = Path(folder) / "data.csv"
        with path.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
            writer.writeheader(); writer.writerows(rows)
        return path

    def test_shipped_v14_fails_new_overlap_guard(self):
        with self.assertRaisesRegex(ValueError, "multiple splits"):
            load_rows(ROOT / "data/processed_v14/arabic_emotion_v14.csv")

    def test_group_leakage_is_rejected(self):
        rows = [
            {"record_id": "1", "input_text": "أهلا", "emotion_label": "anger", "split": "train", "source_id": "s", "group_id": "one"},
            {"record_id": "2", "input_text": "سلام", "emotion_label": "fear", "split": "dev", "source_id": "s", "group_id": "two"},
            {"record_id": "3", "input_text": "صباح الخير", "emotion_label": "sadness", "split": "test", "source_id": "s", "group_id": "one"},
        ]
        with tempfile.TemporaryDirectory() as folder:
            with self.assertRaisesRegex(ValueError, "Group leakage"):
                load_csv(self.make_file(folder, rows))

    def test_clean_synthetic_split_passes(self):
        rows = [
            {"record_id": "1", "input_text": "أهلا", "emotion_label": "anger", "split": "train", "source_id": "s", "group_id": "one"},
            {"record_id": "2", "input_text": "سلام", "emotion_label": "fear", "split": "dev", "source_id": "s", "group_id": "two"},
            {"record_id": "3", "input_text": "صباح الخير", "emotion_label": "sadness", "split": "test", "source_id": "s", "group_id": "three"},
        ]
        with tempfile.TemporaryDirectory() as folder:
            self.assertEqual(len(load_csv(self.make_file(folder, rows))), 3)

if __name__ == "__main__":
    unittest.main()
