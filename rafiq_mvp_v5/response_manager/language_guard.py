"""Conservative script-based routing guard for Rafiq language-specific models.

The project has separately evaluated Arabic and English source datasets. Mixed
Arabic-English input remains withheld from emotion classification because it
does not yet have an approved labelled evaluation set.
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class LanguageRoute:
    mode: str
    arabic_letters: int
    latin_letters: int
    classifier_allowed: bool
    emotion_model: str | None

    def as_dict(self) -> dict:
        return asdict(self)


def detect_language_route(message: str) -> LanguageRoute:
    arabic = len(re.findall(r"[\u0600-\u06ff]", message))
    latin = len(re.findall(r"[A-Za-z]", message))
    if arabic and latin:
        return LanguageRoute("arabic_english_mixed", arabic, latin, False, None)
    if latin and not arabic:
        return LanguageRoute("english", arabic, latin, True, "english")
    if arabic:
        return LanguageRoute("arabic", arabic, latin, True, "arabic")
    return LanguageRoute("unknown_or_other", arabic, latin, False, None)
