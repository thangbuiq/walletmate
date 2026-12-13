"""Route-level tests that never call the real AI provider."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from src.main import app
from src.routes import parse_text

client = TestClient(app)


def test_health_ok() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_ai_advice_endpoint_is_removed() -> None:
    response = client.post("/api/analyze", json={"transactions": []})
    assert response.status_code == 404


def test_parse_text_without_key_returns_503(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(parse_text, "OPENAI_API_KEY", "")
    response = client.post("/api/parse-text", json={"text": "cafe 50k"})
    assert response.status_code == 503


def test_parse_text_rejects_empty_text() -> None:
    response = client.post("/api/parse-text", json={"text": ""})
    assert response.status_code == 400


def test_category_is_normalized_to_allowed_values() -> None:
    from src.schemas import ParseResponse, normalize_category

    decomposed = "Ăn uống "  # NFD form with a trailing space
    assert normalize_category(decomposed) == "Ăn uống"
    assert normalize_category("food & drink") == "Khác"
    parsed = ParseResponse(
        type="expense",
        amount=1,
        category="ĂN UỐNG",
        description="x",
        transactionDate="2026-12-13",
    )
    assert parsed.category == "Ăn uống"
