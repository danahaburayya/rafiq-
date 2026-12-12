"""Inference adapter for the Rafiq five-class emotion baseline.

The saved LinearSVC exposes decision scores, not calibrated probabilities. This
module therefore exposes a conservative routing score based on the gap between
the best and second-best decision scores. It is not a clinical probability.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np


@dataclass(frozen=True)
class EmotionPrediction:
    label: str
    routing_confidence: float
    decision_margin: float
    is_calibrated_probability: bool = False

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)


class EmotionPredictor:
    """Load the fixed baseline and predict one of its five documented labels."""

    def __init__(self, model_path: Path) -> None:
        self.model = joblib.load(Path(model_path))
        self.labels = tuple(str(label) for label in self.model.classes_)

    def predict(self, message: str) -> EmotionPrediction:
        if not isinstance(message, str) or not message.strip():
            raise ValueError("message must be a non-empty string")

        scores = np.asarray(self.model.decision_function([message]), dtype=float)
        if scores.ndim != 2 or scores.shape != (1, len(self.labels)):
            raise RuntimeError("emotion model did not return a valid score vector")
        row = scores[0]
        order = np.argsort(row)[::-1]
        best_index, second_index = int(order[0]), int(order[1])
        margin = float(row[best_index] - row[second_index])

        # Bounded routing heuristic; small gaps stay near 0.50 so the response
        # manager can ask rather than confidently choose a CBT template.
        confidence = 0.50 + 0.45 * (1.0 - np.exp(-max(margin, 0.0)))
        confidence = round(min(max(float(confidence), 0.50), 0.95), 4)
        return EmotionPrediction(
            label=self.labels[best_index],
            routing_confidence=confidence,
            decision_margin=round(margin, 4),
        )
