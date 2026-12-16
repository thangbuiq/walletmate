"""Talks to the model, with fallbacks so a single failure does not reach the user.

For each call :class:`LLMExtractor` tries, within one time budget:

1. the primary model with a strict JSON schema;
2. the primary model in a compatible mode (function calling) if the provider
   rejects strict schemas - remembered, so later calls skip step 1;
3. the backup model (``OPENAI_FALLBACK_MODEL``) if the primary fails for a
   passing reason (rate limit, server error, timeout, unreadable answer).
"""

from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass
from typing import Any

import openai
from langchain_core.exceptions import OutputParserException
from langchain_core.messages import BaseMessage
from langchain_core.runnables import Runnable
from langchain_openai import ChatOpenAI
from loguru import logger
from pydantic import SecretStr, ValidationError

from src.schemas import LLMResult

# Failures worth trying again with another model.
_TRANSIENT_ERRORS: tuple[type[BaseException], ...] = (
    TimeoutError,
    asyncio.TimeoutError,
    openai.APIConnectionError,
    openai.APITimeoutError,
    openai.RateLimitError,
    openai.InternalServerError,
    OutputParserException,
    ValidationError,
)


@dataclass(frozen=True)
class Budget:
    """Seconds one call may take: per attempt, and in total with fallbacks."""

    attempt: float
    total: float


# Typed notes: the rules answer right after, so the user waits at most ~12 s.
TEXT_BUDGET = Budget(attempt=8, total=12)
# Receipts: vision is slower and there is no rules fallback.
IMAGE_BUDGET = Budget(attempt=14, total=20)
# Per file chunk; chunks run in parallel.
BATCH_BUDGET = Budget(attempt=45, total=55)


class ModelClient:
    """One chat model, with a strict and a compatible structured-output mode."""

    def __init__(self, *, model: str, api_key: str, base_url: str, strict: bool = True) -> None:
        self.model = model
        self._chat = ChatOpenAI(
            model=model,
            api_key=SecretStr(api_key),
            base_url=base_url,
            temperature=0,  # extraction: same input, same answer
            max_retries=0,  # retries and fallbacks are handled by LLMExtractor
            timeout=BATCH_BUDGET.attempt,
        )
        self._strict_supported = strict
        self._strict: Runnable[Any, Any] = self._chat.with_structured_output(
            LLMResult, method="json_schema", strict=True
        )
        self._compatible: Runnable[Any, Any] = self._chat.with_structured_output(
            LLMResult, method="function_calling"
        )

    async def extract(self, messages: list[BaseMessage], deadline: float) -> LLMResult:
        """Answer before ``deadline`` (a ``time.monotonic()`` value), whatever the mode."""
        if self._strict_supported:
            try:
                return await self._call(self._strict, messages, deadline)
            except openai.BadRequestError as exc:
                if not _is_schema_rejection(exc):
                    raise
                logger.warning("{} rejected strict JSON schema; using function calling", self.model)
                self._strict_supported = False
        return await self._call(self._compatible, messages, deadline)

    @staticmethod
    async def _call(
        runnable: Runnable[Any, Any], messages: list[BaseMessage], deadline: float
    ) -> LLMResult:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError("No time left to call the model")
        result = await asyncio.wait_for(runnable.ainvoke(messages), timeout=remaining)
        if isinstance(result, LLMResult):
            return result
        return LLMResult.model_validate(result)


def _is_schema_rejection(exc: openai.BadRequestError) -> bool:
    text = str(exc).lower()
    return any(word in text for word in ("response_format", "json_schema", "strict", "schema"))


class LLMExtractor:
    """Primary model first, backup model on a passing failure, inside one budget."""

    def __init__(self, primary: ModelClient, backup: ModelClient | None = None) -> None:
        self._clients = [primary] + ([backup] if backup else [])

    async def extract(self, messages: list[BaseMessage], budget: Budget) -> LLMResult:
        """Every attempt, fallbacks included, ends by ``budget.total`` seconds from now."""
        deadline = time.monotonic() + budget.total
        last_error: BaseException | None = None
        for client in self._clients:
            now = time.monotonic()
            if deadline - now <= 1:
                break
            try:
                return await client.extract(messages, min(now + budget.attempt, deadline))
            except _TRANSIENT_ERRORS as exc:
                logger.warning(
                    "Model {} failed ({}: {}); trying the next one",
                    client.model,
                    type(exc).__name__,
                    exc,
                )
                last_error = exc
        raise last_error or TimeoutError("No time left to call the model")
