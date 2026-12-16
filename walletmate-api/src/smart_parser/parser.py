"""SmartTransactionParser: the one entry point the routes use.

Text:  cache -> model -> checked result. If the model fails or is not
       configured, the rule-based parser's draft is returned instead
       (``source="rules"``, items flagged for review), so typing always works.
Image: model -> exactly one checked transaction.
File:  tables and PDFs are split into chunks parsed in parallel; images of a
       list go to the model in one call.
"""

from __future__ import annotations

import asyncio
import json
import time
from dataclasses import dataclass
from datetime import date
from functools import lru_cache

from loguru import logger
from starlette.concurrency import run_in_threadpool

from src import config
from src.schemas import Language, ParseResult, Transaction
from src.smart_parser.cache import ParseCache
from src.smart_parser.dates import DateResolver
from src.smart_parser.errors import AIUnavailableError, InvalidFileError, NotATransactionError
from src.smart_parser.files import FileRowReader, Rows, file_kind
from src.smart_parser.llm import (
    BATCH_BUDGET,
    IMAGE_BUDGET,
    TEXT_BUDGET,
    LLMExtractor,
    ModelClient,
)
from src.smart_parser.messages import MessageBuilder
from src.smart_parser.rules import RuleBasedParser
from src.smart_parser.text import clean_note
from src.smart_parser.validation import TransactionValidator


@dataclass(frozen=True)
class ParserLimits:
    text_transactions: int = config.MAX_TEXT_TRANSACTIONS
    batch_transactions: int = config.MAX_BATCH_TRANSACTIONS
    table_chunk_rows: int = 25
    pdf_chunk_lines: int = 80

    @property
    def max_table_rows(self) -> int:
        # Some rows are balances or notes, so read more rows than we return.
        return self.batch_transactions * 2

    @property
    def max_pdf_lines(self) -> int:
        return self.batch_transactions * 6


class SmartTransactionParser:
    """Turns notes, receipts and files into checked transactions."""

    def __init__(
        self,
        extractor: LLMExtractor | None,
        *,
        rules: RuleBasedParser | None = None,
        validator: TransactionValidator | None = None,
        messages: MessageBuilder | None = None,
        cache: ParseCache | None = None,
        limits: ParserLimits | None = None,
        dates: DateResolver | None = None,
    ) -> None:
        self.extractor = extractor
        self.dates = dates or DateResolver(config.APP_TIMEZONE)
        self.rules = rules or RuleBasedParser()
        self.validator = validator or TransactionValidator()
        self.messages = messages or MessageBuilder()
        self.cache = cache if cache is not None else ParseCache()
        self.limits = limits or ParserLimits()
        self.files = FileRowReader(
            max_table_rows=self.limits.max_table_rows,
            max_pdf_lines=self.limits.max_pdf_lines,
        )

    @property
    def ai_available(self) -> bool:
        return self.extractor is not None

    # --- Text ------------------------------------------------------------------

    async def parse_text(self, text: str, language: Language, today: date) -> ParseResult:
        """One or more transactions from a typed note.

        Raises NotATransactionError when the note is not about money, and
        AIUnavailableError when neither the model nor the rules can read it.
        """
        started = time.monotonic()
        note = clean_note(text)
        if not note:
            raise NotATransactionError("text")

        cached = self.cache.get(note, language, today)
        if cached is not None:
            _log("text", "cache", started, cached)
            return cached

        if self.extractor is None:
            return self._rules_or_raise(note, today, started, configured=False)

        try:
            answer = await self.extractor.extract(
                self.messages.text(note, language, today), TEXT_BUDGET
            )
        except Exception as exc:
            logger.opt(exception=exc).error("Model failed on text; using rules")
            return self._rules_or_raise(note, today, started, configured=True)

        transactions = self.validator.validate(
            answer, today=today, limit=self.limits.text_transactions
        )
        if not transactions:
            raise NotATransactionError("text")
        result = ParseResult(transactions=transactions, source="ai")
        self.cache.put(note, language, today, result)
        _log("text", "ai", started, result)
        return result

    def _rules_or_raise(
        self, note: str, today: date, started: float, *, configured: bool
    ) -> ParseResult:
        found = self.rules.parse(note, today, limit=self.limits.text_transactions)
        if not found.transactions:
            raise AIUnavailableError(configured=configured)
        result = ParseResult(transactions=found.transactions, source="rules")
        _log("text", "rules", started, result)
        return result

    # --- Image -----------------------------------------------------------------

    async def parse_image(
        self, raw: bytes, mime_type: str, language: Language, today: date
    ) -> ParseResult:
        """The single transaction on a receipt, bill or payment screenshot."""
        started = time.monotonic()
        extractor = self._require_ai()
        try:
            answer = await extractor.extract(
                self.messages.image(raw, mime_type, language, today), IMAGE_BUDGET
            )
        except Exception as exc:
            raise AIUnavailableError("Failed to parse image") from exc

        transactions = self.validator.validate(answer, today=today, limit=1)
        if not transactions:
            raise NotATransactionError("image")
        result = ParseResult(transactions=transactions, source="ai")
        _log("image", "ai", started, result)
        return result

    # --- Files -----------------------------------------------------------------

    async def parse_file(
        self, raw: bytes, filename: str, content_type: str, language: Language, today: date
    ) -> ParseResult:
        """Transactions from a CSV / XLSX / PDF file or an image of a list."""
        started = time.monotonic()
        kind = file_kind(filename, content_type)
        if kind is None:
            raise InvalidFileError("Only CSV, XLSX, PDF, and image files are supported")
        extractor = self._require_ai()
        limit = self.limits.batch_transactions

        if kind == "image":
            mime_type = content_type if content_type.startswith("image/") else "image/jpeg"
            messages = self.messages.image(raw, mime_type, language, today, many=True)
            try:
                answer = await extractor.extract(messages, BATCH_BUDGET)
            except Exception as exc:
                raise AIUnavailableError("Failed to parse transactions") from exc
            transactions = self.validator.validate(answer, today=today, limit=limit + 1)
            truncated = False
        else:
            # Reading files is CPU work: keep it off the event loop.
            row_set = await run_in_threadpool(self.files.read, raw, kind)
            if not row_set.rows:
                raise NotATransactionError("file")
            size = self.limits.pdf_chunk_lines if kind == "pdf" else self.limits.table_chunk_rows
            chunks = [row_set.rows[i : i + size] for i in range(0, len(row_set.rows), size)]
            try:
                results = await asyncio.gather(
                    *(self._parse_chunk(extractor, chunk, language, today) for chunk in chunks)
                )
            except Exception as exc:
                raise AIUnavailableError("Failed to parse transactions") from exc
            transactions = [item for chunk_result in results for item in chunk_result]
            truncated = row_set.truncated

        if not transactions:
            raise NotATransactionError("file")
        result = ParseResult(
            transactions=transactions[:limit],
            truncated=truncated or len(transactions) > limit,
            source="ai",
        )
        _log(f"file:{kind}", "ai", started, result)
        return result

    async def _parse_chunk(
        self, extractor: LLMExtractor, rows: Rows, language: Language, today: date
    ) -> list[Transaction]:
        answer = await extractor.extract(self.messages.rows(rows, language, today), BATCH_BUDGET)
        # Amounts are checked against this chunk's own rows.
        source = json.dumps(rows, ensure_ascii=False)
        return self.validator.validate(
            answer, today=today, limit=self.limits.batch_transactions, source=source
        )

    def _require_ai(self) -> LLMExtractor:
        if self.extractor is None:
            raise AIUnavailableError("AI service not configured", configured=False)
        return self.extractor


def _log(kind: str, source: str, started: float, result: ParseResult) -> None:
    logger.info(
        "parse kind={} source={} items={} ms={:.0f}",
        kind,
        source,
        len(result.transactions),
        (time.monotonic() - started) * 1000,
    )


def build_extractor() -> LLMExtractor | None:
    """The configured models, or None when no API key is set."""
    if not config.OPENAI_API_KEY:
        return None

    def client(model: str) -> ModelClient:
        return ModelClient(
            model=model,
            api_key=config.OPENAI_API_KEY,
            base_url=config.OPENAI_BASE_URL,
            strict=config.OPENAI_STRICT_SCHEMA,
        )

    primary = client(config.OPENAI_MODEL)
    fallback_model = config.OPENAI_FALLBACK_MODEL
    backup = client(fallback_model) if fallback_model and fallback_model != primary.model else None
    return LLMExtractor(primary, backup)


@lru_cache(maxsize=1)
def get_smart_parser() -> SmartTransactionParser:
    """The app-wide parser; a FastAPI dependency, overridable in tests."""
    return SmartTransactionParser(build_extractor())
