"""Parse image endpoint - the transaction on a receipt or payment screenshot."""

from __future__ import annotations

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import JSONResponse

from src.config import MAX_IMAGE_SIZE
from src.responses import error_response
from src.schemas import ErrorResponse, Language, ParseResult
from src.smart_parser import SmartTransactionParser, get_smart_parser

router = APIRouter()

ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
Parser = Annotated[SmartTransactionParser, Depends(get_smart_parser)]


@router.post(
    "/api/parse-image",
    response_model=ParseResult,
    responses={422: {"model": ErrorResponse}, 500: {"model": ErrorResponse}},
)
async def parse_image(
    parser: Parser,
    image: Annotated[UploadFile, File()],
    language: Annotated[Language, Form()] = "vi",
    today: Annotated[date | None, Form()] = None,
) -> ParseResult | JSONResponse:
    """Extract the transaction shown on a receipt, bill or payment screenshot."""
    content_type = image.content_type or ""
    if content_type not in ALLOWED_MIME_TYPES:
        return error_response(
            400, "invalid_file", "Invalid image format. Accepted: JPEG, PNG, WebP, GIF"
        )

    # Read one byte past the limit: enough to tell, without reading a huge upload.
    contents = await image.read(MAX_IMAGE_SIZE + 1)
    if len(contents) > MAX_IMAGE_SIZE:
        return error_response(400, "file_too_large", "Image too large (max 4MB)")

    day = parser.dates.today(today)
    return await parser.parse_image(contents, content_type, language, day)
