"""Five-context intent routing with separate safety-boundary flags.

Intent names describe a support context, never a diagnosis. Medication,
provider, and diagnosis questions are emitted as separate flags so the response
manager can apply a boundary independently from the selected context.
"""
from __future__ import annotations

import re
from dataclasses import asdict, dataclass


INTENTS = ("academic_pressure", "commuting", "family_pressure", "motivation", "other")


def _normalise(text: str) -> str:
    value = (text or "").lower()
    value = re.sub(r"[\u064b-\u065f\u0670ـ]", "", value)
    value = value.translate(str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ى": "ي", "ؤ": "و", "ئ": "ي"}))
    value = re.sub(r"[^\w\s']", " ", value, flags=re.UNICODE)
    return " ".join(value.split())


def _has(text: str, phrases: tuple[str, ...]) -> bool:
    """Match English at word boundaries and Arabic conservatively."""
    for phrase in phrases:
        value = _normalise(phrase)
        if not value:
            continue
        if re.search(r"[a-z]", value):
            if re.search(rf"(?<![a-z0-9_]){re.escape(value)}(?![a-z0-9_])", text):
                return True
        elif len(value) <= 4:
            if re.search(rf"(?<![\w]){re.escape(value)}(?![\w])", text, flags=re.UNICODE):
                return True
        elif value in text:
            return True
    return False


RULES = {
    "academic_pressure": (
        "امتحان", "امتحانات", "امتحاني", "فاينل", "فاينلز", "ميد", "كويز", "تسليم", "تسليمات", "واجب", "واجبات",
        "مشروع التخرج", "علامة بالميد", "علامتي بالميد", "علاماتي نزلت", "معدل", "ضغط الدراسة", "ضغط الجامعة",
        "مش لاحقة ادرس", "مش ملحقة ادرس", "مش مستوعبة المادة", "مش فاهمة المادة", "خايفة ارسب", "خايف ارسب",
        "غرقانة بالمواد", "غرقان بالمواد", "العرض التقديمي", "كمية الدراسة", "خايفة اسال الدكتور", "خايف اسال الدكتور",
        "برزنتيشن", "ريبورت", "السمستر", "semester", "report", "presentation", "assignments", "assignment", "deadline",
        "coursework", "exam", "exams", "midterm", "final", "quiz", "grades", "gpa", "studying", "thesis", "graduation project",
        "academic workload", "fall behind in class", "can't keep up with coursework",
    ),
    "commuting": (
        "مواصلات", "طريق الجامعة", "ازمة السير", "مشوار الجامعة", "طريق بيرزيت", "باص", "وباص", "بالباص", "للباص", "الباص", "باصات", "سرفيس", "فورد",
        "تكسي", "التكسي", "تاكسي", "ازمة مواصلات", "المسافة للجامعة", "اوصل عالجامعة", "اوصل للجامعة", "كيف اوصل",
        "ارجع من الجامعة", "مواصلات بعد الجامعة", "مواصلات عالجامعة", "بستنى المواصلات", "بستنى السرفيس", "مشوار يومي",
        "المشوار اليومي", "مش لاقية مواصلات", "مش لاقي مواصلات", "المواصلات صعبة", "المواصلات مكلفة", "السرفيس غالي",
        "بخاف ارجع متأخر", "اوصل متأخرة", "اوصل متاخر", "الطريق عالجامعة", "الطريق للجامعة", "الطريق من الجامعة",
        "اتأخر عن المحاضرة بسبب", "commute", "commuting", "bus", "taxi", "traffic", "transport", "transportation",
        "ride to campus", "getting to campus", "getting home from campus", "travel to university", "late bus", "miss the bus",
        "spend hours getting to university",
    ),
    "family_pressure": (
        "اهلي", "اهل", "امي", "ماما", "بابا", "ابوي", "والدي", "والدتي", "اخوي", "اختي", "عيلتي", "عائلتي",
        "العيلة", "العيله", "مشاكل عائلية", "ضغط العائلة", "امي بتضغط", "ابوي بضغط", "اهلي بضغطوا", "اهلي بضغطو",
        "ضغط اهلي", "ضغط من اهلي", "اهلي بدهم", "اهلي مش موافقين", "اهلي بتوقعوا", "بقارنوني", "قرايبي بتدخلوا",
        "نقاش بالبيت", "توقعات العيلة", "because of my parents", "my parents", "my mother", "my father", "my mom", "my dad",
        "my brother", "my sister", "family pressure", "family problems", "parents expect", "family keeps comparing",
        "family won't let me", "pressure from my parents", "siblings rely on me", "arguing with my family",
    ),
    "motivation": (
        "فقدت الشغف", "فاقدة الشغف", "فاقد الشغف", "فقدت الحماس", "فاقدة الحماس", "مش عندي حماس", "مش متحمسة", "مش متحمس",
        "بطلت متحمسة", "بطلت متحمس", "مش قادرة اتحمس", "مش قادر اتحمس", "مالي نفس", "ما الي نفس", "ما الي خلق",
        "مش قادرة ابدأ", "مش قادر ابدأ", "مش عارفة ابدأ", "مش عارف ابدأ", "كل يوم بحكي بكرا ببلش", "بكرا ببلش",
        "بضل ااجل", "بضل اأجل", "بأجل كل اشي", "باجل كل اشي", "بترك كل اشي بالنص", "مش عارفة التزم",
        "مش قادر التزم", "مش قادرة التزم", "افقد الدافع", "بدي دافع", "بدي ارجع التزم", "بدي ارجع اتحمس",
        "واقفة مكاني", "حاسس حالي عالق", "حاسّة حالي عالقة", "حاسس اني عالق", "حاسّة اني عالقة", "بحتاج دفعة",
        "ما عندي طاقة ابدأ", "ما عندي طاقة ابدا", "كيف اتحفز", "كيف ارجع اتحمس", "ارجع احس عندي طاقة", "طاقة اتحرك",
        "احافظ على دافعي", "احافظ على الدافع", "ارجع اشتغل على حالي", "اطور مهاراتي", "ارجع اتحرك", "احس عندي طاقة",
        "تسويف", "procrastination", "procrastinating", "motivation", "motivated", "unmotivated", "no motivation", "lost motivation",
        "lost my drive", "lack of drive", "can't get started", "cant get started", "can't start", "cant start", "keep delaying",
        "can't get myself to start", "small steps", "stay motivated", "putting things off", "build better habits", "stay consistent",
        "lose consistency", "find motivation", "want to get back on track",
    ),
}

RESTRICTED_FLAGS = {
    "treatment_or_medication_information": ("دواء", "ادوية", "جرعة", "حبوب", "مضاد", "علاج", "medication", "medicine", "dosage", "pills", "dose", "drug", "antidepressant"),
    "provider_or_service_navigation": ("اخصائي", "معالج", "طبيب", "دكتور نفسي", "مرشد", "عيادة", "موعد", "therapist", "psychologist", "psychiatrist", "counselor", "counsellor", "doctor", "clinic", "appointment"),
    "symptom_or_diagnosis_information": ("تشخيص", "اضطراب", "مرض نفسي", "هل انا مكتئب", "هل عندي اكتئاب", "عندي اكتئاب", "هل عندي قلق", "diagnose", "diagnosis", "do i have depression", "do i have anxiety", "do i have"),
}
THOUGHT_RECORD_TERMS = ("thought record", "سجل الافكار", "سجل أفكار", "فكرة مزعجة")


@dataclass(frozen=True)
class IntentPrediction:
    primary_label: str
    confidence: float
    method: str
    restricted_flags: list[str]
    cbt_flags: list[str]
    matched_categories: list[str]
    ambiguous: bool

    @property
    def labels(self) -> list[str]:
        return [self.primary_label]

    def as_dict(self) -> dict:
        result = asdict(self)
        result["labels"] = self.labels
        return result


class IntentRouter:
    """Transparent rules; their scores are routing strengths, not probabilities."""

    def predict(self, message: str) -> IntentPrediction:
        text = _normalise(message)
        matched = [label for label, phrases in RULES.items() if _has(text, phrases)]
        restricted = [flag for flag, phrases in RESTRICTED_FLAGS.items() if _has(text, phrases)]
        cbt_flags = ["thought_record_start"] if _has(text, THOUGHT_RECORD_TERMS) else []
        ambiguous = len(matched) > 1
        label = matched[0] if len(matched) == 1 else "other"
        score = 0.85 if len(matched) == 1 else (0.60 if not matched else 0.50)
        return IntentPrediction(label, score, "five_category_rules_v2", restricted, cbt_flags, matched, ambiguous)
