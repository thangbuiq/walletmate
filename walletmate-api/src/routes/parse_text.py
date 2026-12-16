"""Parse text endpoint - one or more transactions from a typed note."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from src.schemas import ErrorResponse, ParseResult, ParseTextRequest
from src.smart_parser import SmartTransactionParser, get_smart_parser

router = APIRouter()

Parser = Annotated[SmartTransactionParser, Depends(get_smart_parser)]


@router.post(
    "/api/parse-text",
    response_model=ParseResult,
    responses={422: {"model": ErrorResponse}, 500: {"model": ErrorResponse}},
)
async def parse_text(body: ParseTextRequest, parser: Parser) -> ParseResult:
    """Parse a note like "cafe 30k, grab 45k" into transactions to review."""
    today = parser.dates.today(body.today)
    return await parser.parse_text(body.text, body.language, today)
