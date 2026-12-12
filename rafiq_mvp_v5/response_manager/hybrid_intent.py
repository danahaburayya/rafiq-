"""Hybrid five-context router used by the live Rafiq API.

Transparent rules are the high-precision first stage.  A supplied TF-IDF plus
logistic-regression model is used only as a conservative backoff. Its values
are model scores, not clinical or calibrated confidence values.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib

from intent_router import IntentPrediction, IntentRouter, _normalise


DEFAULT_MODEL_PATH = Path(__file__).resolve().parent / "models" / "intent_hybrid.joblib"


class HybridIntentRouter:
    def __init__(self, model_path: str | Path = DEFAULT_MODEL_PATH,
                 min_probability: float = 0.38, min_margin: float = 0.07) -> None:
        self.rule_router = IntentRouter()
        self.model_path = Path(model_path)
        self.min_probability = min_probability
        self.min_margin = min_margin
        self.model: Any | None = joblib.load(self.model_path) if self.model_path.exists() else None

    def predict(self, message: str) -> IntentPrediction:
        rule = self.rule_router.predict(message)
        if len(rule.matched_categories) == 1:
            return IntentPrediction(rule.primary_label, rule.confidence, "hybrid_rule", rule.restricted_flags,
                                    rule.cbt_flags, rule.matched_categories, False)
        if self.model is None:
            return IntentPrediction(rule.primary_label, rule.confidence, "rules_fallback_no_model", rule.restricted_flags,
                                    rule.cbt_flags, rule.matched_categories, rule.ambiguous)

        probabilities = self.model.predict_proba([_normalise(message)])[0]
        ranked = sorted(zip(self.model.classes_, probabilities), key=lambda item: item[1], reverse=True)
        best_label, best_probability = ranked[0]
        second_probability = ranked[1][1] if len(ranked) > 1 else 0.0
        required_margin = max(self.min_margin, 0.12 if rule.ambiguous else self.min_margin)
        if best_probability < self.min_probability or best_probability - second_probability < required_margin:
            return IntentPrediction("other", float(best_probability), "hybrid_abstain_to_other", rule.restricted_flags,
                                    rule.cbt_flags, rule.matched_categories, rule.ambiguous)
        return IntentPrediction(str(best_label), float(best_probability), "hybrid_ml_backoff", rule.restricted_flags,
                                rule.cbt_flags, rule.matched_categories, rule.ambiguous)
