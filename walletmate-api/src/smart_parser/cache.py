"""A small in-memory cache of text parses.

A warm serverless instance answers a repeated note ("cafe 35k" every morning,
or a client retry) without calling the model again. The day and language are
part of the key, so relative dates never go stale.
"""

from __future__ import annotations

from collections import OrderedDict
from datetime import date

from src.schemas import ParseResult
from src.smart_parser.text import clean_note


class ParseCache:
    """Least-recently-used cache, bounded by ``max_entries``."""

    def __init__(self, max_entries: int = 512) -> None:
        self.max_entries = max_entries
        self._entries: OrderedDict[tuple[str, str, str], ParseResult] = OrderedDict()

    @staticmethod
    def key(note: str, language: str, today: date) -> tuple[str, str, str]:
        return (language, today.isoformat(), clean_note(note).casefold())

    def get(self, note: str, language: str, today: date) -> ParseResult | None:
        key = self.key(note, language, today)
        result = self._entries.get(key)
        if result is not None:
            self._entries.move_to_end(key)
            return result.model_copy(deep=True)
        return None

    def put(self, note: str, language: str, today: date, result: ParseResult) -> None:
        key = self.key(note, language, today)
        self._entries[key] = result.model_copy(deep=True)
        self._entries.move_to_end(key)
        while len(self._entries) > self.max_entries:
            self._entries.popitem(last=False)

    def clear(self) -> None:
        self._entries.clear()

    def __len__(self) -> int:
        return len(self._entries)
