"""Routes package for the walletmate AI API."""

from src.routes.health import router as health_router
from src.routes.parse_batch import router as parse_batch_router
from src.routes.parse_image import router as parse_image_router
from src.routes.parse_text import router as parse_text_router

__all__ = [
    "health_router",
    "parse_batch_router",
    "parse_text_router",
    "parse_image_router",
]
