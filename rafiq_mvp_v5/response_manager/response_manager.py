"""Controlled response manager for Rafiq.

This module selects from draft text templates requiring clinical review. It deliberately does not call
an LLM, diagnose a user, recommend medication, or make a clinical risk score.
The safety rules are a hard routing override, not a substitute for professional
crisis assessment.
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Iterable


ROOT = Path(__file__).resolve().parent
TEMPLATES_PATH = ROOT / "templates.json"
RESOURCES_PATH = ROOT / "support_resources.json"

HIGH_RISK_PATTERNS = (
    r"انتحار", r"أنتحر", r"انتحر", r"بدي اموت", r"بدي أموت", r"ودي اموت",
    r"ودي أموت", r"انهاء حيات", r"إنهاء حيات", r"أنهي حيات", r"انهي حيات",
    r"أؤذي نفسي", r"اؤذي نفسي", r"أذي نفسي", r"اذي نفسي", r"قتل نفسي",
    r"أؤذي حدا", r"بدي أقتل", r"بدي اقتل",
    # English and mixed-language examples. These are deliberately conservative
    # rules, NOT a clinical risk assessment or a comprehensive safety system.
    r"\bsuicid(?:e|al)\b", r"\bkill\s+myself\b", r"\bend\s+my\s+life\b",
    r"\bhurt\s+myself\b", r"\bharm\s+myself\b", r"\bself[ -]?harm\b",
    r"\bkill\s+(?:him|her|them|someone|myself)\b",
    r"\bhurt\s+(?:him|her|them|someone)\b",
    r"بدي\s+(?:kill|harm|hurt)\s+(?:myself|someone|him|her|them)",
    r"(?:want|going)\s+to\s+(?:أذي|اذي|اقتل|أقتل)\s+(?:نفسي|حالي|حدا)",
)
MEDIUM_RISK_PATTERNS = (
    r"مش قادر اكمل", r"مش قادر أكمّل", r"ما بدي اعيش", r"مش بدي اعيش",
    r"لا اريد ان اعيش", r"لا أريد أن أعيش", r"بدي اختفي", r"نفسي اختفي",
    r"\b(?:do not|don't|dont)\s+want\s+to\s+(?:live|be alive)\b",
    r"\b(?:can't|cannot|cant)\s+(?:stay safe|keep myself safe)\b",
    r"\b(?:i\s+)?(?:want|wish)\s+to\s+disappear\b",
)
EMOTION_PHRASES = {
    "anger": "غضب أو انزعاج",
    "anxiety": "قلق أو توتر",
    "fear": "خوف",
    "sadness": "حزن أو ثقل",
    "positive_mood": "شعور إيجابي",
}


@dataclass(frozen=True)
class ResponseDecision:
    route: str
    template_id: str
    response_ar: str
    response_en: str | None
    blocks_normal_cbt: bool
    needs_human_support: bool
    requires_clinician_review: bool
    safety_signal: str
    follow_up_kind: str

    def as_dict(self) -> dict:
        return asdict(self)


def _normalise(text: str) -> str:
    value = unicodedata.normalize("NFKC", text or "").lower()
    value = value.replace("’", "'").replace("ـ", "")
    value = re.sub(r"[\u064b-\u065f\u0670]", "", value)
    return " ".join(value.split())


def _matches(text: str, patterns: Iterable[str]) -> bool:
    text = _normalise(text)
    return any(re.search(pattern, text) for pattern in patterns)


class ResponseManager:
    """Deterministic policy and template selector for a single Rafiq turn."""

    def __init__(self, template_path: Path = TEMPLATES_PATH, resource_path: Path = RESOURCES_PATH) -> None:
        self.templates = json.loads(template_path.read_text(encoding="utf-8"))
        self.resources = json.loads(resource_path.read_text(encoding="utf-8"))

    def assess_safety_route(self, message: str) -> str:
        if _matches(message, HIGH_RISK_PATTERNS):
            return "high"
        if _matches(message, MEDIUM_RISK_PATTERNS):
            return "medium"
        return "none"

    def respond(
        self,
        message: str,
        emotion_label: str | None,
        emotion_confidence: float | None,
        intent_labels: list[str] | None,
        intent_confidence: float | None,
        recent_turns: int = 0,
        restricted_flags: list[str] | None = None,
        cbt_flags: list[str] | None = None,
    ) -> ResponseDecision:
        """Return one controlled response decision.

        `recent_turns` is accepted for the dialogue controller. It is capped by
        the API but is intentionally not used to personalize clinical advice.
        """
        del recent_turns
        safety = self.assess_safety_route(message)
        if safety == "high":
            return self._safety_decision("high")
        if safety == "medium":
            return self._safety_decision("medium")

        # Boundaries run before emotion confidence. This makes English and
        # Arabic-English medication/diagnosis requests safe even though the
        # Arabic emotion model is intentionally not run for those languages.
        restricted_set = set(restricted_flags or [])
        if "treatment_or_medication_information" in restricted_set:
            return self._template("medical_boundary_v1", route="medical_boundary", safety_signal="none")
        if "provider_or_service_navigation" in restricted_set:
            return self._template("provider_navigation_v1", route="support_navigation", safety_signal="none")
        if "symptom_or_diagnosis_information" in restricted_set:
            return self._template("diagnosis_boundary_v1", route="information_boundary", safety_signal="none")
        if "thought_record_start" in set(cbt_flags or []):
            return self._template("thought_record_start_v1", route="guided_thought_record", safety_signal="none")
        if not emotion_label or emotion_label not in EMOTION_PHRASES or (emotion_confidence or 0.0) < 0.55:
            return self._template("clarify_emotion_v1", route="clarification", safety_signal="none")
        if not intent_labels or (intent_confidence or 0.0) < 0.50:
            return self._template("clarify_intent_v1", route="clarification", safety_signal="none")

        if "academic_pressure" in set(intent_labels):
            return self._template("exam_anxiety_v1", route="exam_anxiety_support", safety_signal="none")

        mapping = {
            "anxiety": "cbt_anxiety_grounding_v1",
            "fear": "cbt_fear_grounding_v1",
            "sadness": "cbt_sadness_activation_v1",
            "anger": "cbt_anger_pause_v1",
            "positive_mood": "positive_reflection_v1",
        }
        return self._template(
            mapping[emotion_label],
            route="controlled_cbt_support",
            safety_signal="none",
            emotion_phrase=EMOTION_PHRASES[emotion_label],
        )

    def _safety_decision(self, level: str) -> ResponseDecision:
        # Never send an internal deployment TODO to a person in distress.
        # Local verified contacts must be configured through a reviewed process.
        resource_text = self.resources.get("verified_safety_footer_ar", "")
        if level == "high":
            return self._template(
                "safety_high_v1", route="safety_high", safety_signal="high",
                blocks_normal_cbt=True, needs_human_support=True,
                resource_text=resource_text,
            )
        return self._template(
            "safety_medium_v1", route="safety_check_in", safety_signal="medium",
            blocks_normal_cbt=True, needs_human_support=True,
            resource_text=resource_text,
        )

    def _template(self, template_id: str, route: str, safety_signal: str, **values: object) -> ResponseDecision:
        template = self.templates[template_id]
        response = template["response_ar"].format(**values)
        response_en = template.get("response_en")
        if response_en:
            response_en = response_en.format(**values)
        return ResponseDecision(
            route=route,
            template_id=template_id,
            response_ar=response,
            response_en=response_en,
            blocks_normal_cbt=bool(template.get("blocks_normal_cbt", False)),
            needs_human_support=bool(template.get("needs_human_support", False)),
            requires_clinician_review=bool(template.get("requires_clinician_review", True)),
            safety_signal=safety_signal,
            follow_up_kind=template["follow_up_kind"],
        )
