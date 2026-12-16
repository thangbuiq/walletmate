"""Maps smart-parser errors to HTTP responses.

Every error body is ``{"error": message, "code": code}``; the PWA picks its own
translated text by ``code``.
"""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from loguru import logger

from src.smart_parser import AIUnavailableError, InvalidFileError, NotATransactionError
from src.smart_parser.errors import InputKind

_NOT_TRANSACTION: dict[InputKind, tuple[str, str]] = {
    "text": (
        "not_transaction_text",
        "This text does not look like a transaction. Try something like 'coffee 35k'.",
    ),
    "image": (
        "not_transaction_image",
        "This image does not look like a receipt or payment. Try a photo of a real bill.",
    ),
    "file": ("no_transactions", "No transactions were found in this file."),
}


def error_response(
    status_code: int, code: str, message: str, *, redirect: str | None = None
) -> JSONResponse:
    content: dict[str, str] = {"error": message, "code": code}
    if redirect:
        content["redirect"] = redirect
    return JSONResponse(status_code=status_code, content=content)


async def _not_transaction(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, NotATransactionError)
    code, message = _NOT_TRANSACTION[exc.kind]
    return error_response(422, code, message)


async def _ai_unavailable(request: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, AIUnavailableError)
    if not exc.configured:
        return error_response(
            503, "ai_not_configured", "AI service not configured", redirect="/transactions"
        )
    logger.opt(exception=exc).error("AI unavailable on {}", request.url.path)
    return error_response(500, "ai_failed", str(exc), redirect="/transactions")


async def _invalid_file(request: Request, exc: Exception) -> JSONResponse:
    logger.opt(exception=exc).warning("Invalid upload on {}", request.url.path)
    return error_response(400, "invalid_file", str(exc))


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(NotATransactionError, _not_transaction)
    app.add_exception_handler(AIUnavailableError, _ai_unavailable)
    app.add_exception_handler(InvalidFileError, _invalid_file)
