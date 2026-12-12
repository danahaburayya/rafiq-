"""Dependency-free tests for the Rafiq knowledge base."""

import sys
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from rag.knowledge_base import KnowledgeBase  # noqa: E402


class KnowledgeBaseTests(unittest.TestCase):
    def setUp(self):
        self.kb = KnowledgeBase()

    def test_status_is_auditable(self):
        status = self.kb.status()
        self.assertEqual(status["version"], "rafiq_kb_v14")
        self.assertGreaterEqual(status["chunk_count"], 7)
        self.assertTrue(status["clinical_review_required"])

    def test_arabic_exam_query_retrieves_exam_article(self):
        result_ids = [item.chunk_id for item in self.kb.search("عندي توتر قبل الامتحان")]
        self.assertIn("03_exam_anxiety_and_grounding", result_ids)

    def test_english_query_retrieves_english_article(self):
        result_ids = [item.chunk_id for item in self.kb.search("I need a thought record for exam anxiety")]
        self.assertIn("07_english_cbt_core", result_ids)

    def test_results_include_provenance(self):
        result = self.kb.search("نشاط صغير")[0]
        self.assertEqual(result.source_id, "rafiq_curated_kb_v14")
        self.assertTrue(result.source_file.endswith(".md"))
        self.assertTrue(result.review_status)
        self.assertTrue(result.related_reference_url.startswith("https://"))


if __name__ == "__main__":
    unittest.main()
