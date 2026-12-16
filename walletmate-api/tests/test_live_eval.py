"""Accuracy check against the real model.

Skipped unless you opt in, since it costs API calls:

    WALLETMATE_LIVE_EVAL=1 uv run pytest tests/test_live_eval.py -s
"""

from __future__ import annotations

import asyncio
import os
from datetime import date

import pytest

from src.smart_parser import NotATransactionError, SmartTransactionParser
from src.smart_parser.cache import ParseCache
from src.smart_parser.parser import build_extractor
from tests.cases import CASES, Case

pytestmark = pytest.mark.skipif(
    os.getenv("WALLETMATE_LIVE_EVAL") != "1" or not os.getenv("OPENAI_API_KEY"),
    reason="set WALLETMATE_LIVE_EVAL=1 and OPENAI_API_KEY to run the live eval",
)

MIN_ACCURACY = 0.9
TODAY = date(2026, 12, 16)


async def _check(parser: SmartTransactionParser, case: Case) -> tuple[Case, bool, str]:
    try:
        parsed = await parser.parse_text(case.text, "en" if case.language == "en" else "vi", TODAY)
    except NotATransactionError:
        return case, case.expected == [], "not a transaction"
    got = [
        (t.type, t.amount, t.category, (date.fromisoformat(t.transactionDate) - TODAY).days)
        for t in parsed.transactions
    ]
    return case, parsed.source == "ai" and got == case.expected, str(got)


def test_model_accuracy() -> None:
    parser = SmartTransactionParser(build_extractor(), cache=ParseCache())

    async def run_all() -> list[tuple[Case, bool, str]]:
        return await asyncio.gather(*(_check(parser, case) for case in CASES))

    outcomes = asyncio.run(run_all())
    misses = [(case.text, got) for case, ok, got in outcomes if not ok]
    accuracy = 1 - len(misses) / len(outcomes)
    for text, got in misses:
        print(f"MISS {text!r}: {got}")
    print(f"accuracy {accuracy:.0%} ({len(outcomes) - len(misses)}/{len(outcomes)})")
    assert accuracy >= MIN_ACCURACY
