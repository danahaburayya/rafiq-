"""Stable text-normalization utilities shared by training and inference.

Keeping functions in an importable module prevents joblib models from depending
on a temporary ``__main__`` training process.
"""
from __future__ import annotations

import re


def normalise_arabic(value: str) -> str:
    value = str(value).lower()
    value = re.sub(r"[\u064b-\u065f\u0670]", "", value)
    return value.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ى", "ي")
