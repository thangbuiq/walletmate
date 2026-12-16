"""Checks what the model returns before it reaches the user."""

from __future__ import annotations

import math
import re
from datetime import date

from loguru import logger
from pydantic import ValidationError

from src.schemas import LLMResult, Transaction

MAX_AMOUNT = 100_000_000_000  # 100 billion VND: anything above is a misread
MAX_DESCRIPTION = 120

# Thousands may be split by "." / "," or by a space before exactly three digits.
_NUMBER = re.compile(r"\d+(?:[.,]\d+|\s\d{3}(?!\d))*")


def _number_candidates(token: str) -> set[float]:
    """Values a written number can mean: 1.500.000 / 1,500,000 / 50,5 / 12.5."""
    values: set[float] = set()
    digits = re.sub(r"\D", "", token)
    if digits:
        values.add(float(digits))
    match = re.fullmatch(r"(.*\d)[.,](\d{1,2})", token)
    if match:
        whole = re.sub(r"\D", "", match.group(1))
        values.add(float(f"{whole}.{match.group(2)}"))
    return values


def amount_in_source(amount: float, source: str) -> bool:
    """Whether ``amount`` appears in ``source`` as written, or as a k / tr shorthand."""
    for token in _NUMBER.findall(source):
        for value in _number_candidates(token.strip()):
            for scale in (1, 1_000, 1_000_000):
                if math.isclose(value * scale, amount, rel_tol=1e-9, abs_tol=0.5):
                    return True
    return False


class TransactionValidator:
    """Turns the model's answer into checked transactions.

    Drops items without a usable amount, puts an unreadable date on ``today``,
    fits the category to the type (in :class:`Transaction`), trims long
    descriptions and, given the source text, flags amounts not found in it.
    Returns an empty list when nothing usable is left.
    """

    def validate(
        self,
        result: LLMResult,
        *,
        today: date,
        limit: int,
        source: str | None = None,
    ) -> list[Transaction]:
        if not result.is_transaction:
            return []

        transactions: list[Transaction] = []
        for item in result.transactions:
            if not math.isfinite(item.amount) or not 0 < item.amount <= MAX_AMOUNT:
                continue
            try:
                when = date.fromisoformat(item.transactionDate.strip())
            except ValueError:
                when = today
            description = item.description.strip()[:MAX_DESCRIPTION] or item.category
            try:
                transactions.append(
                    Transaction(
                        type=item.type,
                        amount=round(item.amount, 2),
                        category=item.category,
                        description=description,
                        transactionDate=when.isoformat(),
                        needsReview=source is not None
                        and not amount_in_source(item.amount, source),
                    )
                )
            except ValidationError as exc:
                logger.warning("Dropped an invalid transaction from the model: {}", exc)
            if len(transactions) >= limit:
                break
        return transactions
