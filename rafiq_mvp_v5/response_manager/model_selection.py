"""Deterministic model selection without hidden downloads or unsafe fallback."""
from __future__ import annotations

import os
from dataclasses import asdict, dataclass
from pathlib import Path


@dataclass(frozen=True)
class ArabicModelSelection:
    backend: str
    version: str
    checkpoint_available: bool
    reason: str
    def as_dict(self) -> dict:
        return asdict(self)


def select_arabic_model(project_root: Path) -> ArabicModelSelection:
    requested = os.environ.get("RAFIQ_ARABIC_EMOTION_BACKEND", "auto").lower()
    checkpoint = Path(project_root) / "model" / "marbert_v15" / "best_model" / "config.json"
    available = checkpoint.is_file()
    if requested not in {"auto", "baseline", "marbert"}:
        raise ValueError("RAFIQ_ARABIC_EMOTION_BACKEND must be auto, baseline, or marbert")
    if requested == "marbert" and not available:
        raise RuntimeError("MARBERT was requested but its reviewed local checkpoint is unavailable")
    if available and requested == "marbert":
        marker = checkpoint.parent / "rafiq_v24_verified_checkpoint.txt"
        version = "rafiq_marbert_v24_review_experiment" if marker.is_file() else "rafiq_marbert_v15_unverified"
        return ArabicModelSelection("marbert", version, True, "explicit research opt-in; checkpoint presence does not establish review or suitability")
    return ArabicModelSelection("baseline", "rafiq_arabic_emotion_v14", available,
                                "baseline retained by default; a checkpoint alone does not establish model approval")
