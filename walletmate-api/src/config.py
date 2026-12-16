"""Application-wide constants and environment helpers."""

from __future__ import annotations

import os
from typing import Literal, get_args

from dotenv import load_dotenv

# Load .env before any setting below is read: this module is imported first.
load_dotenv()

APP_TITLE = "walletmate AI API"

# Categories are stored in Vietnamese and must match the PWA's lib/categories.ts.
# "Khác" (other) belongs to both lists.
ExpenseCategory = Literal[
    "Ăn uống",
    "Di chuyển",
    "Mua sắm",
    "Giải trí",
    "Hóa đơn",
    "Sức khỏe",
    "Học tập",
    "Khác",
]
IncomeCategory = Literal[
    "Lương",
    "Thưởng",
    "Kinh doanh",
    "Đầu tư",
    "Quà tặng",
    "Khác",
]
Category = Literal[ExpenseCategory, IncomeCategory]

EXPENSE_CATEGORIES: tuple[str, ...] = get_args(ExpenseCategory)
INCOME_CATEGORIES: tuple[str, ...] = get_args(IncomeCategory)
ALLOWED_CATEGORIES: list[str] = list(dict.fromkeys(EXPENSE_CATEGORIES + INCOME_CATEGORIES))
FALLBACK_CATEGORY = "Khác"

# Limits
MAX_TEXT_LENGTH = 500
MAX_TEXT_TRANSACTIONS = 10
MAX_BATCH_TRANSACTIONS = 50  # the PWA review table shows at most 50 rows
MAX_IMAGE_SIZE = 4 * 1024 * 1024
MAX_BATCH_FILE_SIZE = 5 * 1024 * 1024

# Used for "today" when the client does not send its own date.
APP_TIMEZONE = os.getenv("APP_TIMEZONE", "Asia/Ho_Chi_Minh")

# OpenAI-compatible model configuration (text + vision parsing)
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_BASE_URL = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
# Optional backup model, tried when the main one fails for a passing reason.
OPENAI_FALLBACK_MODEL = os.getenv("OPENAI_FALLBACK_MODEL", "").strip()
# Strict JSON schema makes the model keep to the category list. Turn it off for
# OpenAI-compatible providers that do not support it.
OPENAI_STRICT_SCHEMA = os.getenv("OPENAI_STRICT_SCHEMA", "true").lower() != "false"

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,https://walletmate.vercel.app",
    ).split(",")
    if origin.strip()
]


def require_env(name: str) -> str:
    """Return a required environment variable or raise ``RuntimeError``."""
    value = os.getenv(name, "").strip()
    if not value:
        raise RuntimeError(f"Missing environment variable: {name}")
    return value
