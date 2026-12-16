"""Parse batch endpoint - transactions from a CSV/XLSX/PDF file or an image of a list."""

from __future__ import annotations

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, File, Query, UploadFile
from fastapi.responses import JSONResponse

from src.config import MAX_BATCH_FILE_SIZE
from src.responses import error_response
from src.schemas import ErrorResponse, Language, ParseResult
from src.smart_parser import SmartTransactionParser, get_smart_parser

router = APIRouter()

Parser = Annotated[SmartTransactionParser, Depends(get_smart_parser)]


@router.post(
    "/api/parse-batch",
    response_model=ParseResult,
    responses={422: {"model": ErrorResponse}, 500: {"model": ErrorResponse}},
)
async def parse_batch(
    parser: Parser,
    file: Annotated[UploadFile, File()],
    language: Annotated[Language, Query()] = "vi",
    today: Annotated[date | None, Query()] = None,
) -> ParseResult | JSONResponse:
    """Parse a file into transactions to review."""
    raw = await file.read(MAX_BATCH_FILE_SIZE + 1)
    if len(raw) > MAX_BATCH_FILE_SIZE:
        return error_response(400, "file_too_large", "File too large. Maximum size is 5 MB")

    day = parser.dates.today(today)
    return await parser.parse_file(raw, file.filename or "", file.content_type or "", language, day)
