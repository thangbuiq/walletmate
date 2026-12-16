"""Errors raised by the smart parser; routes turn them into HTTP responses."""

from __future__ import annotations

from typing import Literal

InputKind = Literal["text", "image", "file"]


class SmartParserError(Exception):
    """Base class for every error the parser raises on purpose."""


class NotATransactionError(SmartParserError):
    """The input does not describe any transaction (a greeting, a selfie, ...)."""

    def __init__(self, kind: InputKind) -> None:
        super().__init__(f"No transaction found in {kind}")
        self.kind = kind


class AIUnavailableError(SmartParserError):
    """The model could not answer and no fallback could either."""

    def __init__(self, message: str = "AI service unavailable", *, configured: bool = True) -> None:
        super().__init__(message)
        self.configured = configured


class InvalidFileError(SmartParserError):
    """The upload cannot be read (wrong type, corrupt, empty)."""
