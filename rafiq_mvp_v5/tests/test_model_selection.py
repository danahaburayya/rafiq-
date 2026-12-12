from __future__ import annotations

import os
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "response_manager"))
from model_selection import select_arabic_model


class ModelSelectionTests(unittest.TestCase):
    def setUp(self):
        self.previous = os.environ.get("RAFIQ_ARABIC_EMOTION_BACKEND")
    def tearDown(self):
        if self.previous is None: os.environ.pop("RAFIQ_ARABIC_EMOTION_BACKEND", None)
        else: os.environ["RAFIQ_ARABIC_EMOTION_BACKEND"] = self.previous
    def test_auto_uses_baseline_without_checkpoint(self):
        with tempfile.TemporaryDirectory() as tmp:
            os.environ["RAFIQ_ARABIC_EMOTION_BACKEND"] = "auto"
            selection = select_arabic_model(Path(tmp))
            self.assertEqual(selection.backend, "baseline")
    def test_auto_does_not_promote_unreviewed_checkpoint(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "model" / "marbert_v15" / "best_model"; target.mkdir(parents=True)
            (target / "config.json").write_text("{}", encoding="utf-8")
            os.environ["RAFIQ_ARABIC_EMOTION_BACKEND"] = "auto"
            self.assertEqual(select_arabic_model(Path(tmp)).backend, "baseline")
            os.environ["RAFIQ_ARABIC_EMOTION_BACKEND"] = "marbert"
            self.assertEqual(select_arabic_model(Path(tmp)).backend, "marbert")
    def test_explicit_marbert_fails_closed_without_checkpoint(self):
        with tempfile.TemporaryDirectory() as tmp:
            os.environ["RAFIQ_ARABIC_EMOTION_BACKEND"] = "marbert"
            with self.assertRaises(RuntimeError): select_arabic_model(Path(tmp))

if __name__ == "__main__": unittest.main()
