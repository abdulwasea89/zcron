from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi import HTTPException, UploadFile

from app.api.v1.routes import assistant


@pytest.fixture
def extraction(monkeypatch):
    monkeypatch.setattr(assistant, "rate_limiter", SimpleNamespace(hit=AsyncMock(return_value=(True, 19))))

    async def call(name, data):
        return await assistant.extract_attachment(
            file=UploadFile(BytesIO(data), filename=name),
            ctx=SimpleNamespace(org_id="gym-a", user_id="owner"),
            _idempotency_key="test-key",
        )
    return call


@pytest.mark.asyncio
async def test_text_attachment_preserves_content(extraction):
    assert await extraction("members.csv", b"name,plan\nSarah,Monthly") == {"text": "name,plan\nSarah,Monthly"}
    assert await extraction("note.txt", b"\xef\xbb\xbfhello") == {"text": "hello"}


@pytest.mark.asyncio
@pytest.mark.parametrize("name,data", [
    ("binary.txt", b"\x00binary"), ("fake.png", b"not an image"),
    ("empty.txt", b""), ("large.txt", b"x" * (5 * 1024 * 1024 + 1)),
    ("long.txt", b"x" * 6001), ("document.pdf", b"%PDF"),
])
async def test_unsupported_or_oversized_attachment_is_rejected(extraction, name, data):
    with pytest.raises(HTTPException) as caught:
        await extraction(name, data)
    assert caught.value.status_code == 422


@pytest.mark.asyncio
async def test_image_text_and_unavailable_ocr(extraction, monkeypatch):
    monkeypatch.setattr(assistant.ocr, "extract_receipt", AsyncMock(return_value=SimpleNamespace(raw_text="Visible text", flags=[])))
    assert await extraction("photo.png", b"png") == {"text": "Visible text"}
    monkeypatch.setattr(assistant.ocr, "extract_receipt", AsyncMock(return_value=SimpleNamespace(raw_text="", flags=["image_processing_unavailable"])))
    with pytest.raises(HTTPException) as caught:
        await extraction("photo.png", b"png")
    assert caught.value.status_code == 503


@pytest.mark.asyncio
async def test_attachment_rate_limit(extraction):
    assistant.rate_limiter.hit.return_value = (False, 0)
    with pytest.raises(HTTPException) as caught:
        await extraction("note.txt", b"hello")
    assert caught.value.status_code == 429
