"""Auditable local hybrid retrieval for the Rafiq knowledge base.

Only versioned Markdown is indexed. User messages are never added to this
corpus. Sparse word and character TF-IDF keeps the RAG layer reproducible and
offline while accommodating minor spelling variations.
"""
from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Iterable

from sklearn.feature_extraction.text import TfidfVectorizer


ROOT = Path(__file__).resolve().parent.parent
DEFAULT_KB_DIR = ROOT / "knowledge_base"
_STOP = {"في", "من", "على", "الى", "إلى", "عن", "انا", "أنا", "شو", "ايش", "اذا", "and", "the", "a", "to", "of", "is", "how", "do", "i", "my", "me", "you", "need", "have"}

# Prospectively linked references for reviewer comparison, not claims that
# earlier project-authored text was copied or endorsed by these organizations.
RELATED_REFERENCES = {
    "02_thought_record": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/",
    "03_exam_anxiety_and_grounding": "https://www.nhs.uk/mental-health/children-and-young-adults/help-for-teenagers-young-adults-and-students/student-stress-self-help-tips/",
    "04_cognitive_distortions": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/reframing-unhelpful-thoughts/",
    "05_behavioral_activation": "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/low-mood-sadness-depression/",
    "07_english_cbt_core": "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/thought-record/",
}


@dataclass(frozen=True)
class KnowledgeChunk:
    chunk_id: str
    source_file: str
    title: str
    text: str
    tags: tuple[str, ...]
    review_status: str
    source: str

    def as_dict(self) -> dict:
        return asdict(self)


@dataclass(frozen=True)
class RetrievalResult:
    chunk_id: str
    source_file: str
    title: str
    excerpt: str
    score: float
    source_id: str = "rafiq_curated_kb_v14"
    review_status: str = "unknown"
    source: str = "missing"
    related_reference_url: str | None = None

    def as_dict(self) -> dict:
        return asdict(self)


def _normalise(text: str) -> str:
    text = re.sub(r"[\u064b-\u065f\u0670]", "", (text or "").lower())
    return text.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ى", "ي")


def _tokens(text: str) -> set[str]:
    words = re.findall(r"[A-Za-z0-9_\u0621-\u063a\u0641-\u064a]+", _normalise(text))
    return {word for word in words if len(word) > 1 and word not in _STOP}


def _metadata(source: str) -> tuple[str, tuple[str, ...], str, str, str]:
    title, tags, status, provenance = "", (), "missing", "missing"
    body: list[str] = []
    for line in source.splitlines():
        if line.startswith("# ") and not title:
            title = line[2:].strip()
        elif line.lower().startswith("tags:"):
            tags = tuple(v.strip() for v in line.split(":", 1)[1].split(",") if v.strip())
        elif line.lower().startswith("review-status:"):
            status = line.split(":", 1)[1].strip()
        elif line.lower().startswith("source:"):
            provenance = line.split(":", 1)[1].strip()
        else:
            body.append(line)
    return title, tags, status, provenance, "\n".join(body).strip()


class KnowledgeBase:
    """Versioned sparse-hybrid retrieval with source and review provenance."""

    def __init__(self, kb_dir: Path = DEFAULT_KB_DIR) -> None:
        self.version = "rafiq_kb_v14"
        self.kb_dir = Path(kb_dir)
        self.chunks = tuple(self._load())
        if not self.chunks:
            raise RuntimeError(f"No knowledge-base chunks found in {self.kb_dir}")
        corpus = [" ".join((chunk.title, " ".join(chunk.tags), chunk.text)) for chunk in self.chunks]
        self.word_vectorizer = TfidfVectorizer(ngram_range=(1, 2), preprocessor=_normalise, lowercase=False)
        self.char_vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), preprocessor=_normalise, lowercase=False)
        self.word_matrix = self.word_vectorizer.fit_transform(corpus)
        self.char_matrix = self.char_vectorizer.fit_transform(corpus)

    def _load(self) -> Iterable[KnowledgeChunk]:
        for path in sorted(self.kb_dir.glob("*.md")):
            title, tags, review_status, source, text = _metadata(path.read_text(encoding="utf-8"))
            if text:
                yield KnowledgeChunk(path.stem, path.name, title or path.stem.replace("_", " "), text, tags, review_status, source)

    def search(self, query: str, top_k: int = 3, min_score: float = 0.055) -> list[RetrievalResult]:
        query_tokens = _tokens(query)
        if not query_tokens:
            return []
        word_scores = (self.word_matrix @ self.word_vectorizer.transform([query]).T).toarray().ravel()
        char_scores = (self.char_matrix @ self.char_vectorizer.transform([query]).T).toarray().ravel()
        scores = 0.65 * word_scores + 0.35 * char_scores
        results: list[RetrievalResult] = []
        for chunk, score in zip(self.chunks, scores, strict=True):
            # Prevent false positives from short shared character fragments.
            if not (query_tokens & _tokens(" ".join((chunk.title, " ".join(chunk.tags), chunk.text)))):
                continue
            if float(score) >= min_score:
                excerpt = re.sub(r"\s+", " ", chunk.text)[:420]
                results.append(RetrievalResult(chunk.chunk_id, chunk.source_file, chunk.title, excerpt, round(float(score), 4), review_status=chunk.review_status, source=chunk.source, related_reference_url=RELATED_REFERENCES.get(chunk.chunk_id)))
        return sorted(results, key=lambda item: (-item.score, item.chunk_id))[:max(1, min(top_k, 5))]

    def status(self) -> dict:
        approved = sum(chunk.review_status.lower().startswith("approved") for chunk in self.chunks)
        return {
            "backend": "hybrid_sparse_retrieval_v14",
            "version": self.version,
            "chunk_count": len(self.chunks),
            "approved_chunk_count": approved,
            "knowledge_base_dir": self.kb_dir.name,
            "clinical_review_required": approved != len(self.chunks),
        }
