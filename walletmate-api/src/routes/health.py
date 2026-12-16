"""Health-check endpoint."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends

from src.smart_parser import SmartTransactionParser, get_smart_parser

router = APIRouter()


@router.get("/api/health")
def health(
    parser: Annotated[SmartTransactionParser, Depends(get_smart_parser)],
) -> dict[str, str | bool]:
    """Liveness check; ``ai`` says whether a model is configured."""
    return {
        "status": "ok",
        "ai": parser.ai_available,
        "timestamp": datetime.now(UTC).isoformat(),
    }
