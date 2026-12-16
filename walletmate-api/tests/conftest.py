from __future__ import annotations

from collections.abc import Callable, Iterator

import pytest
from fastapi.testclient import TestClient

from src.main import app
from src.smart_parser import SmartTransactionParser, get_smart_parser
from src.smart_parser.cache import ParseCache
from src.smart_parser.llm import LLMExtractor


@pytest.fixture
def client_with() -> Iterator[Callable[[LLMExtractor | None], TestClient]]:
    """A test client whose parser uses the given (fake) extractor."""

    def make(extractor: LLMExtractor | None) -> TestClient:
        parser = SmartTransactionParser(extractor, cache=ParseCache())
        app.dependency_overrides[get_smart_parser] = lambda: parser
        return TestClient(app)

    yield make
    app.dependency_overrides.clear()
