"""Pydantic schemas for request/response validation."""

from __future__ import annotations

import unicodedata
from typing import Literal

from pydantic import BaseModel, Field, field_validator

from .config import ALLOWED_CATEGORIES

FALLBACK_CATEGORY = "Khác"
_CATEGORY_LOOKUP = {unicodedata.normalize("NFC", c).casefold(): c for c in ALLOWED_CATEGORIES}


def normalize_category(value: str) -> str:
    """Map an LLM category onto an allowed one; unknown values become "Khác"."""
    key = unicodedata.normalize("NFC", value).strip().casefold()
    return _CATEGORY_LOOKUP.get(key, FALLBACK_CATEGORY)


class ParseTextRequest(BaseModel):
    """Incoming payload for the text-parsing endpoint."""

    text: str = Field(..., min_length=1, max_length=500)
    language: Literal["vi", "en"] = "vi"


class ParseResponse(BaseModel):
    """Structured transaction returned by the AI parser (text and image)."""

    type: Literal["expense", "income"]
    amount: float = Field(..., gt=0)
    category: str
    description: str
    transactionDate: str  # noqa: N815

    @field_validator("category")
    @classmethod
    def _known_category(cls, value: str) -> str:
        return normalize_category(value)


# Alias for backward-compatibility with text-specific naming
ParseTextResponse = ParseResponse


class ParseBatchResponse(BaseModel):
    """Structured transactions returned by the batch file parser."""

    transactions: list[ParseResponse] = Field(default_factory=list, max_length=100)
