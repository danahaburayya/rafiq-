"""Optional inference adapter for a locally fine-tuned MARBERT checkpoint.

MARBERT is never downloaded during an API request.  A deployment has to place
the reviewed `best_model/` checkpoint under `model/marbert_v15/` first.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np

from emotion_predictor import EmotionPrediction


class MarbertPredictor:
    def __init__(self, model_dir: Path) -> None:
        model_dir = Path(model_dir)
        if not (model_dir / "config.json").is_file():
            raise FileNotFoundError(f"No MARBERT checkpoint at {model_dir}")
        try:
            import torch
            from transformers import AutoModelForSequenceClassification, AutoTokenizer
        except ImportError as exc:
            raise RuntimeError("MARBERT dependencies are not installed") from exc
        self._torch = torch
        self.tokenizer = AutoTokenizer.from_pretrained(str(model_dir), local_files_only=True)
        self.model = AutoModelForSequenceClassification.from_pretrained(str(model_dir), local_files_only=True)
        self.model.eval()
        self.labels = tuple(self.model.config.id2label[str(i)] if isinstance(self.model.config.id2label, dict) and str(i) in self.model.config.id2label else self.model.config.id2label[i]
                            for i in range(self.model.config.num_labels))

    def predict(self, message: str) -> EmotionPrediction:
        if not isinstance(message, str) or not message.strip():
            raise ValueError("message must be a non-empty string")
        batch = self.tokenizer(message, return_tensors="pt", truncation=True, max_length=128)
        with self._torch.no_grad():
            logits = self.model(**batch).logits[0].detach().cpu().numpy()
        probabilities = np.exp(logits - logits.max()); probabilities /= probabilities.sum()
        order = np.argsort(probabilities)[::-1]
        best, second = int(order[0]), int(order[1])
        return EmotionPrediction(label=str(self.labels[best]), routing_confidence=round(float(probabilities[best]), 4),
                                 decision_margin=round(float(probabilities[best] - probabilities[second]), 4),
                                 is_calibrated_probability=False)
