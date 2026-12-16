"""Pydantic schemas for request/response validation and for the model's output."""

from __future__ import annotations

import unicodedata
from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from src.config import (
    ALLOWED_CATEGORIES,
    EXPENSE_CATEGORIES,
    FALLBACK_CATEGORY,
    INCOME_CATEGORIES,
    MAX_TEXT_LENGTH,
    Category,
)

TransactionType = Literal["expense", "income"]
Language = Literal["vi", "en"]

_CATEGORY_LOOKUP = {unicodedata.normalize("NFC", c).casefold(): c for c in ALLOWED_CATEGORIES}


def normalize_category(value: str) -> str:
    """Map an LLM category onto an allowed one; unknown values become "Khác"."""
    key = unicodedata.normalize("NFC", value).strip().casefold()
    return _CATEGORY_LOOKUP.get(key, FALLBACK_CATEGORY)


def category_for_type(category: str, type_: TransactionType) -> str:
    """Keep a category that fits the type; otherwise fall back to "Khác"."""
    allowed = INCOME_CATEGORIES if type_ == "income" else EXPENSE_CATEGORIES
    return category if category in allowed else FALLBACK_CATEGORY


# --- API ---------------------------------------------------------------------


class ParseTextRequest(BaseModel):
    """Incoming payload for the text-parsing endpoint."""

    text: str = Field(..., min_length=1, max_length=MAX_TEXT_LENGTH)
    language: Language = "vi"
    # The user's local date, so "hôm nay" follows their clock, not the server's.
    today: date | None = None


class Transaction(BaseModel):
    """One structured transaction returned to the client."""

    type: TransactionType
    amount: float = Field(..., gt=0)
    category: str
    description: str
    transactionDate: str  # noqa: N815 - YYYY-MM-DD
    # Set when the amount could not be found in the uploaded file: check it.
    needsReview: bool = False  # noqa: N815

    @field_validator("category")
    @classmethod
    def _known_category(cls, value: str) -> str:
        return normalize_category(value)

    @field_validator("transactionDate")
    @classmethod
    def _iso_date(cls, value: str) -> str:
        return date.fromisoformat(value).isoformat()

    @model_validator(mode="after")
    def _category_fits_type(self) -> Transaction:
        self.category = category_for_type(self.category, self.type)
        return self


# Kept for older imports: one parsed transaction.
ParseResponse = Transaction


class ParseResult(BaseModel):
    """Transactions parsed from text, an image or a file."""

    transactions: list[Transaction] = Field(default_factory=list)
    # True when the input held more than could be read; only part was parsed.
    truncated: bool = False
    # "rules" when the model was unavailable and the rule-based fallback answered.
    source: Literal["ai", "rules"] = "ai"


ParseBatchResponse = ParseResult


class ErrorResponse(BaseModel):
    """Error body shared by all endpoints."""

    error: str
    code: str
    redirect: str | None = None


# --- Model output -------------------------------------------------------------
# Kept free of numeric/length constraints so it works as a strict JSON schema;
# the values are checked in Python afterwards (services/parser.py).


class LLMTransaction(BaseModel):
    """A transaction as the model extracts it."""

    type: TransactionType = Field(description="expense or income")
    amount: float = Field(description="Amount in VND as a plain number, e.g. 1500000")
    category: Category = Field(description="Exactly one allowed category")
    description: str = Field(description="Short summary in the requested language")
    transactionDate: str = Field(description="YYYY-MM-DD")  # noqa: N815


class LLMResult(BaseModel):
    """The model's answer: whether the input is a transaction, and the items."""

    is_transaction: bool = Field(
        description=(
            "false when the input does not describe any money spent or received "
            "with an amount (greetings, questions, random photos, empty pages)"
        )
    )
    transactions: list[LLMTransaction] = Field(description="Empty when is_transaction is false")
