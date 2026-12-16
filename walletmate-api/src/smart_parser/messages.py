"""Builds the chat messages sent to the model.

The system message is static per input kind (so providers can cache it as a
prefix); the day, language and the user's input go in the user message, which
also keeps the user's text out of the instructions.
"""

from __future__ import annotations

import base64
import json
from datetime import date
from typing import Any

from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage

from src.schemas import Language
from src.smart_parser.dates import DateResolver
from src.smart_parser.prompts import (
    BATCH_IMAGE_SYSTEM_PROMPT,
    BATCH_SYSTEM_PROMPT,
    IMAGE_SYSTEM_PROMPT,
    TEXT_SYSTEM_PROMPT,
)

_LANGUAGE_NAMES: dict[str, str] = {"vi": "Vietnamese", "en": "English"}

Rows = list[dict[str, str]]


class MessageBuilder:
    """One method per kind of input."""

    def text(self, note: str, language: Language, today: date) -> list[BaseMessage]:
        return [
            SystemMessage(TEXT_SYSTEM_PROMPT),
            HumanMessage(f"{self._context(today, language)}\n\n<note>\n{note}\n</note>"),
        ]

    def image(
        self, raw: bytes, mime_type: str, language: Language, today: date, *, many: bool = False
    ) -> list[BaseMessage]:
        """A receipt (one transaction), or with ``many`` a list of them."""
        return [
            SystemMessage(BATCH_IMAGE_SYSTEM_PROMPT if many else IMAGE_SYSTEM_PROMPT),
            HumanMessage(
                content=[
                    {"type": "text", "text": self._context(today, language)},
                    self._image_part(raw, mime_type),
                ]
            ),
        ]

    def rows(self, rows: Rows, language: Language, today: date) -> list[BaseMessage]:
        rows_json = json.dumps(rows, ensure_ascii=False)
        return [
            SystemMessage(BATCH_SYSTEM_PROMPT),
            HumanMessage(
                f"{self._context(today, language)}\n\n<rows_json>\n{rows_json}\n</rows_json>"
            ),
        ]

    @staticmethod
    def _context(today: date, language: Language) -> str:
        return (
            f"<calendar>\n{DateResolver.calendar(today)}\n</calendar>\n"
            f"Write descriptions in {_LANGUAGE_NAMES[language]}."
        )

    @staticmethod
    def _image_part(raw: bytes, mime_type: str) -> dict[str, Any]:
        encoded = base64.b64encode(raw).decode("ascii")
        return {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{encoded}"}}
