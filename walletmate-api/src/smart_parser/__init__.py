"""Smart transaction parsing: AI first, with fallbacks so it always answers.

Main entry point: :class:`SmartTransactionParser` (get the app's instance with
:func:`get_smart_parser`).
"""

from src.smart_parser.dates import DateResolver
from src.smart_parser.errors import (
    AIUnavailableError,
    InvalidFileError,
    NotATransactionError,
    SmartParserError,
)
from src.smart_parser.llm import (
    BATCH_BUDGET,
    IMAGE_BUDGET,
    TEXT_BUDGET,
    Budget,
    LLMExtractor,
    ModelClient,
)
from src.smart_parser.parser import ParserLimits, SmartTransactionParser, get_smart_parser
from src.smart_parser.rules import RuleBasedParser, RuleResult

__all__ = [
    "BATCH_BUDGET",
    "IMAGE_BUDGET",
    "TEXT_BUDGET",
    "AIUnavailableError",
    "Budget",
    "DateResolver",
    "InvalidFileError",
    "LLMExtractor",
    "ModelClient",
    "NotATransactionError",
    "ParserLimits",
    "RuleBasedParser",
    "RuleResult",
    "SmartParserError",
    "SmartTransactionParser",
    "get_smart_parser",
]
