"""Test doubles: a scripted model so no test calls a real provider."""

from __future__ import annotations

import time
from typing import Any

from langchain_core.messages import BaseMessage

from src.schemas import LLMResult, LLMTransaction
from src.smart_parser import Budget, LLMExtractor


def item(**overrides: Any) -> LLMTransaction:
    values: dict[str, Any] = {
        "type": "expense",
        "amount": 35000,
        "category": "Ăn uống",
        "description": "Cà phê",
        "transactionDate": "2026-12-13",
    }
    values.update(overrides)
    return LLMTransaction(**values)


def result(*items: LLMTransaction) -> LLMResult:
    return LLMResult(is_transaction=True, transactions=list(items))


NOT_A_TRANSACTION = LLMResult(is_transaction=False, transactions=[])


class FakeExtractor(LLMExtractor):
    """Answers each call with the next scripted result (or raises it)."""

    def __init__(self, *answers: LLMResult | BaseException) -> None:
        self.answers = list(answers)
        self.calls: list[list[BaseMessage]] = []

    async def extract(self, messages: list[BaseMessage], budget: Budget) -> LLMResult:
        self.calls.append(messages)
        answer = self.answers[min(len(self.calls), len(self.answers)) - 1]
        if isinstance(answer, BaseException):
            raise answer
        return answer


class FakeModelClient:
    """Stands in for ModelClient inside LLMExtractor."""

    def __init__(self, model: str, *answers: LLMResult | BaseException) -> None:
        self.model = model
        self.answers = list(answers)
        self.timeouts: list[float] = []

    async def extract(self, messages: list[BaseMessage], deadline: float) -> LLMResult:
        self.timeouts.append(deadline - time.monotonic())
        answer = self.answers.pop(0)
        if isinstance(answer, BaseException):
            raise answer
        return answer
