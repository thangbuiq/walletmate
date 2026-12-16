"""Text helpers shared by the parser: cleaning input and folding accents."""

from __future__ import annotations

import re
import unicodedata

# Zero-width and other invisible format characters that phones paste in.
_INVISIBLE = re.compile(r"[​-‏⁠-⁤﻿]")
_SPACES = re.compile(r"[ \t\r\f\v]+")


def clean_note(text: str) -> str:
    """NFC, no control or invisible characters, single spaces, trimmed."""
    text = unicodedata.normalize("NFC", text)
    text = _INVISIBLE.sub("", text)
    text = "".join(c for c in text if c == "\n" or unicodedata.category(c) != "Cc")
    lines = (_SPACES.sub(" ", line).strip() for line in text.split("\n"))
    return "\n".join(line for line in lines if line)


def _strip_char(char: str) -> str:
    if char in "đĐ":
        return "d"
    base = "".join(c for c in unicodedata.normalize("NFD", char) if not unicodedata.combining(c))
    # Exactly one character out per character in, so match spans line up.
    return base[:1] or char


def fold(text: str) -> str:
    """Lowercase without Vietnamese accents; the result has the same length."""
    return "".join(_strip_char(c) for c in text.lower())


def has_accents(text: str) -> bool:
    return fold(text) != text.lower()
