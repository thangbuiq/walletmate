"""HTTP-level tests; the model is always a fake."""

from __future__ import annotations

from collections.abc import Callable

from fastapi.testclient import TestClient

from src import config
from src.smart_parser import LLMExtractor
from tests.fakes import NOT_A_TRANSACTION, FakeExtractor, item, result

MakeClient = Callable[[LLMExtractor | None], TestClient]
PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 32


def _csv(rows: int, amount: str = "150.000") -> bytes:
    lines = "\n".join(f"2026-12-{(i % 28) + 1:02d},Cafe {i},{amount}" for i in range(rows))
    return f"Ngày,Mô tả,Số tiền\n{lines}\n".encode()


def test_health_reports_ai(client_with: MakeClient) -> None:
    body = client_with(None).get("/api/health").json()
    assert body["status"] == "ok"
    assert body["ai"] is False


def test_ai_advice_endpoint_is_removed(client_with: MakeClient) -> None:
    assert client_with(None).post("/api/analyze", json={}).status_code == 404


# --- text --------------------------------------------------------------------


def test_text_returns_several_transactions(client_with: MakeClient) -> None:
    fake = FakeExtractor(result(item(), item(amount=45000, category="Di chuyển")))
    response = client_with(fake).post(
        "/api/parse-text", json={"text": "cafe 35k, grab 45k", "today": "2026-12-13"}
    )
    assert response.status_code == 200
    body = response.json()
    assert [t["amount"] for t in body["transactions"]] == [35000, 45000]
    assert body["source"] == "ai"
    system, user = fake.calls[0]
    assert "cafe 35k, grab 45k" not in str(system.content)
    assert "cafe 35k, grab 45k" in str(user.content)


def test_text_rejects_empty(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor()).post("/api/parse-text", json={"text": ""})
    assert response.status_code == 400


def test_text_not_a_transaction_is_422(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor(NOT_A_TRANSACTION)).post(
        "/api/parse-text", json={"text": "hello bạn"}
    )
    assert response.status_code == 422
    assert response.json()["code"] == "not_transaction_text"


def test_text_falls_back_to_rules_when_model_fails(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor(TimeoutError("slow"))).post(
        "/api/parse-text", json={"text": "cafe 35k", "today": "2026-12-13"}
    )
    assert response.status_code == 200
    body = response.json()
    assert body["source"] == "rules"
    assert body["transactions"][0]["amount"] == 35000
    assert body["transactions"][0]["category"] == "Ăn uống"


def test_text_without_ai_uses_rules(client_with: MakeClient) -> None:
    response = client_with(None).post("/api/parse-text", json={"text": "grab 45k"})
    assert response.status_code == 200
    assert response.json()["source"] == "rules"


def test_text_without_ai_and_no_amount_is_503(client_with: MakeClient) -> None:
    response = client_with(None).post("/api/parse-text", json={"text": "ăn trưa"})
    assert response.status_code == 503
    assert response.json()["code"] == "ai_not_configured"


def test_text_model_failure_and_no_amount_is_500(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor(RuntimeError("down"))).post(
        "/api/parse-text", json={"text": "ăn trưa"}
    )
    assert response.status_code == 500
    assert response.json()["code"] == "ai_failed"


def test_text_is_cached(client_with: MakeClient) -> None:
    fake = FakeExtractor(result(item()))
    client = client_with(fake)
    body = {"text": "cafe 35k", "today": "2026-12-13"}
    client.post("/api/parse-text", json=body)
    second = client.post("/api/parse-text", json={**body, "text": "  CAFE 35k "})
    assert second.status_code == 200
    assert len(fake.calls) == 1


# --- image -------------------------------------------------------------------


def test_image_keeps_one_transaction(client_with: MakeClient) -> None:
    fake = FakeExtractor(result(item(), item(amount=1000)))
    response = client_with(fake).post(
        "/api/parse-image",
        files={"image": ("r.png", PNG, "image/png")},
        data={"language": "en", "today": "2026-12-13"},
    )
    assert response.status_code == 200
    assert len(response.json()["transactions"]) == 1


def test_image_not_a_receipt_is_422(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor(NOT_A_TRANSACTION)).post(
        "/api/parse-image", files={"image": ("cat.png", PNG, "image/png")}
    )
    assert response.status_code == 422
    assert response.json()["code"] == "not_transaction_image"


def test_image_model_failure_is_500(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor(RuntimeError("down"))).post(
        "/api/parse-image", files={"image": ("r.png", PNG, "image/png")}
    )
    assert response.status_code == 500
    assert response.json()["code"] == "ai_failed"


def test_image_too_large(client_with: MakeClient) -> None:
    big = b"0" * (config.MAX_IMAGE_SIZE + 1)
    response = client_with(FakeExtractor()).post(
        "/api/parse-image", files={"image": ("big.png", big, "image/png")}
    )
    assert response.status_code == 400
    assert response.json()["code"] == "file_too_large"


def test_image_without_ai_is_503(client_with: MakeClient) -> None:
    response = client_with(None).post(
        "/api/parse-image", files={"image": ("r.png", PNG, "image/png")}
    )
    assert response.status_code == 503


# --- batch -------------------------------------------------------------------


def test_batch_chunks_rows_and_flags_unknown_amounts(client_with: MakeClient) -> None:
    fake = FakeExtractor(result(item(amount=150000), item(amount=999999)))
    response = client_with(fake).post(
        "/api/parse-batch?language=vi", files={"file": ("s.csv", _csv(30), "text/csv")}
    )
    assert response.status_code == 200
    assert len(fake.calls) == 2  # 30 rows -> chunks of 25 and 5
    flags = {(t["amount"], t["needsReview"]) for t in response.json()["transactions"]}
    assert flags == {(150000, False), (999999, True)}


def test_batch_marks_truncated(client_with: MakeClient) -> None:
    fake = FakeExtractor(result(item(amount=150000)))
    response = client_with(fake).post(
        "/api/parse-batch",
        files={"file": ("s.csv", _csv(config.MAX_BATCH_TRANSACTIONS * 2 + 5), "text/csv")},
    )
    assert response.status_code == 200
    assert response.json()["truncated"] is True


def test_batch_without_transactions_is_422(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor(NOT_A_TRANSACTION)).post(
        "/api/parse-batch", files={"file": ("s.csv", b"a,b\nhello,world\n", "text/csv")}
    )
    assert response.status_code == 422
    assert response.json()["code"] == "no_transactions"


def test_batch_rejects_unknown_type(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor()).post(
        "/api/parse-batch", files={"file": ("a.exe", b"MZ", "application/octet-stream")}
    )
    assert response.status_code == 400
    assert response.json()["code"] == "invalid_file"


def test_batch_rejects_corrupt_xlsx(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor()).post(
        "/api/parse-batch", files={"file": ("a.xlsx", b"not a zip", "application/octet-stream")}
    )
    assert response.status_code == 400
    assert response.json()["code"] == "invalid_file"


def test_batch_rejects_unknown_language(client_with: MakeClient) -> None:
    response = client_with(FakeExtractor()).post(
        "/api/parse-batch?language=fr", files={"file": ("s.csv", b"a,b\n1,2\n", "text/csv")}
    )
    assert response.status_code == 400
