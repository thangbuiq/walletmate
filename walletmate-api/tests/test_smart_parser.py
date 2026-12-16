"""Unit tests for the smart_parser classes."""

from __future__ import annotations

import asyncio
import time
from datetime import UTC, date, datetime, timedelta
from typing import Any

import httpx
import openai
import pytest
from langchain_core.runnables import RunnableLambda

from src.schemas import LLMResult, Transaction, normalize_category
from src.smart_parser import (
    Budget,
    DateResolver,
    LLMExtractor,
    ModelClient,
    RuleBasedParser,
)
from src.smart_parser.cache import ParseCache
from src.smart_parser.text import clean_note, fold
from src.smart_parser.validation import TransactionValidator, amount_in_source
from tests.cases import CASES, Case
from tests.fakes import NOT_A_TRANSACTION, FakeModelClient, item, result

TODAY = date(2026, 12, 16)  # a Wednesday
validator = TransactionValidator()


# --- text helpers -------------------------------------------------------------


def test_clean_note_removes_invisible_characters() -> None:
    assert clean_note("  cafe​   35k \x00\n\n grab 45k ") == "cafe 35k\ngrab 45k"


def test_fold_keeps_length() -> None:
    text = "Đổ xăng hôm qua"
    assert fold(text) == "do xang hom qua"
    assert len(fold(text)) == len(text)


# --- validation ---------------------------------------------------------------


def test_category_is_normalized_and_fits_type() -> None:
    assert normalize_category("Ăn uống ") == "Ăn uống"  # NFD with a space
    assert normalize_category("food & drink") == "Khác"
    parsed = Transaction(
        type="expense", amount=1, category="ĂN UỐNG", description="x", transactionDate="2026-12-13"
    )
    assert parsed.category == "Ăn uống"
    [expense] = validator.validate(result(item(category="Lương")), today=TODAY, limit=5)
    assert expense.category == "Khác"
    [income] = validator.validate(
        result(item(type="income", category="Ăn uống")), today=TODAY, limit=5
    )
    assert income.category == "Khác"


def test_validator_drops_bad_amounts_and_fixes_dates() -> None:
    items = validator.validate(
        result(
            item(amount=0),
            item(amount=-5),
            item(amount=float("nan")),
            item(amount=10**15),
            item(amount=50000, transactionDate="yesterday", description="  "),
        ),
        today=TODAY,
        limit=5,
    )
    assert len(items) == 1
    assert items[0].transactionDate == "2026-12-16"
    assert items[0].description == "Ăn uống"


def test_validator_limits_and_trims() -> None:
    items = validator.validate(
        result(*[item(description="x" * 500) for _ in range(5)]), today=TODAY, limit=2
    )
    assert len(items) == 2
    assert len(items[0].description) == 120


def test_validator_returns_nothing_for_non_transactions() -> None:
    assert validator.validate(NOT_A_TRANSACTION, today=TODAY, limit=5) == []


@pytest.mark.parametrize(
    ("amount", "source", "expected"),
    [
        (150000, '{"amount": "150.000"}', True),
        (150000, '{"amount": "150,000.00"}', True),
        (1500000.5, '{"amount": "1.500.000,50"}', True),
        (45000, '{"note": "grab 45k"}', True),
        (45000, '{"a": "45 000"}', True),
        (45000, '{"a": "45000 2026-12-01"}', True),
        (999999, '{"amount": "150.000"}', False),
    ],
)
def test_amount_in_source(amount: float, source: str, expected: bool) -> None:
    assert amount_in_source(amount, source) is expected


# --- dates --------------------------------------------------------------------


def test_today_prefers_a_plausible_client_date() -> None:
    resolver = DateResolver("Asia/Ho_Chi_Minh")
    now = datetime(2026, 12, 16, 20, 0, tzinfo=UTC)  # 03:00 on the 17th in Vietnam
    assert resolver.today(None, now) == date(2026, 12, 17)
    assert resolver.today(date(2026, 12, 16), now) == date(2026, 12, 16)
    assert resolver.today(date(2020, 1, 1), now) == date(2026, 12, 17)


def test_calendar_lists_weekdays() -> None:
    calendar = DateResolver.calendar(TODAY)
    assert "Today (hôm nay): 2026-12-16 (Wednesday / Thứ 4)" in calendar
    assert "2026-12-11 (Friday / Thứ 6)" in calendar
    assert "One month ago (tháng trước): 2026-11-16" in calendar
    assert "2026-02-28" in DateResolver.calendar(date(2026, 3, 31))


# --- cache --------------------------------------------------------------------


def test_cache_matches_case_and_spacing_and_evicts() -> None:
    from src.schemas import ParseResult

    cache = ParseCache(max_entries=2)
    value = ParseResult(transactions=validator.validate(result(item()), today=TODAY, limit=1))
    cache.put("Cafe 35k", "vi", TODAY, value)
    assert cache.get("  cafe   35K", "vi", TODAY) == value
    assert cache.get("cafe 35k", "en", TODAY) is None
    assert cache.get("cafe 35k", "vi", TODAY + timedelta(days=1)) is None
    cache.put("a 1k", "vi", TODAY, value)
    cache.put("b 2k", "vi", TODAY, value)
    assert len(cache) == 2
    assert cache.get("cafe 35k", "vi", TODAY) is None


# --- model fallbacks -----------------------------------------------------------

BUDGET = Budget(attempt=5, total=8)


def _run(extractor: LLMExtractor) -> LLMResult:
    return asyncio.run(extractor.extract([], BUDGET))


def test_backup_model_answers_when_primary_fails() -> None:
    primary = FakeModelClient(
        "primary", openai.APIConnectionError(request=httpx.Request("POST", "http://x"))
    )
    backup = FakeModelClient("backup", result(item()))
    extractor = LLMExtractor(primary, backup)  # type: ignore[arg-type]
    assert _run(extractor).transactions[0].amount == 35000
    assert backup.timeouts and backup.timeouts[0] <= BUDGET.attempt


def test_non_transient_errors_are_not_retried() -> None:
    primary = FakeModelClient("primary", KeyError("bug"))
    backup = FakeModelClient("backup", result(item()))
    with pytest.raises(KeyError):
        _run(LLMExtractor(primary, backup))  # type: ignore[arg-type]
    assert backup.timeouts == []


def test_all_models_failing_raises_the_last_error() -> None:
    primary = FakeModelClient("primary", TimeoutError())
    with pytest.raises(TimeoutError):
        _run(LLMExtractor(primary))  # type: ignore[arg-type]


def test_strict_schema_rejection_switches_to_compatible_mode() -> None:
    client = ModelClient(model="m", api_key="sk-test", base_url="http://127.0.0.1:1")
    calls: list[str] = []
    response = httpx.Response(400, request=httpx.Request("POST", "http://x"))

    async def strict(_: Any) -> LLMResult:
        calls.append("strict")
        raise openai.BadRequestError(
            "response_format json_schema not supported", response=response, body=None
        )

    async def compatible(_: Any) -> LLMResult:
        calls.append("compatible")
        return result(item())

    client._strict = RunnableLambda(strict)
    client._compatible = RunnableLambda(compatible)
    asyncio.run(client.extract([], deadline=time.monotonic() + 5))
    asyncio.run(client.extract([], deadline=time.monotonic() + 5))
    assert calls == ["strict", "compatible", "compatible"]  # strict is not tried again


# --- rules ----------------------------------------------------------------------

rules = RuleBasedParser()


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.text)
def test_rules_are_right_whenever_confident(case: Case) -> None:
    found = rules.parse(case.text, TODAY, limit=10)
    if not found.confident:
        return
    got = [
        (t.type, t.amount, t.category, (date.fromisoformat(t.transactionDate) - TODAY).days)
        for t in found.transactions
    ]
    assert got == case.expected


def test_rules_flag_guesses_for_review() -> None:
    found = rules.parse("trả nợ An 50k", TODAY, limit=10)
    assert not found.confident
    assert found.transactions[0].needsReview is True
    assert found.transactions[0].category == "Khác"


def test_rules_read_amounts_from_slang() -> None:
    amounts = {
        "1tr5 tiền nhà": 1_500_000,
        "5 củ": 5_000_000,
        "2 lít rưỡi": 250_000,
        "nửa củ": 500_000,
        "3 xị": 30_000,
        "120.000đ": 120_000,
        "2 tỏi": 2_000_000_000,
    }
    for text, expected in amounts.items():
        assert rules.parse(text, TODAY, limit=1).transactions[0].amount == expected, text


def test_rules_find_nothing_without_an_amount() -> None:
    assert rules.parse("ăn trưa", TODAY, limit=10).transactions == []
    assert rules.parse("cafe 35", TODAY, limit=10).transactions == []


def test_strict_and_compatible_share_one_deadline() -> None:
    """A slow strict attempt leaves the compatible attempt only the time that is left."""
    client = ModelClient(model="m", api_key="sk-test", base_url="http://127.0.0.1:1")
    response = httpx.Response(400, request=httpx.Request("POST", "http://x"))

    async def slow_rejection(_: Any) -> LLMResult:
        await asyncio.sleep(0.3)
        raise openai.BadRequestError("json_schema not supported", response=response, body=None)

    async def hangs(_: Any) -> LLMResult:
        await asyncio.sleep(10)
        return result(item())

    client._strict = RunnableLambda(slow_rejection)
    client._compatible = RunnableLambda(hangs)
    started = time.monotonic()
    with pytest.raises(TimeoutError):
        asyncio.run(client.extract([], deadline=started + 0.5))
    assert time.monotonic() - started < 1


def test_backup_only_gets_the_time_that_is_left() -> None:
    primary = FakeModelClient("primary", TimeoutError())
    backup = FakeModelClient("backup", result(item()))
    asyncio.run(LLMExtractor(primary, backup).extract([], Budget(attempt=8, total=12)))  # type: ignore[arg-type]
    assert primary.timeouts[0] <= 8
    assert backup.timeouts[0] <= 12
