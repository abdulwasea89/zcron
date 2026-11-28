from app.api.v1.routes.cash import _evidence_media_type


def test_evidence_type_comes_from_file_signature():
    assert _evidence_media_type(b"\x89PNG\r\n\x1a\nrest") == "image/png"
    assert _evidence_media_type(b"\xff\xd8\xff\xe0rest") == "image/jpeg"
    assert _evidence_media_type(b"RIFF\x00\x00\x00\x00WEBPVP8 ") == "image/webp"
    assert _evidence_media_type(b"%PDF-1.7\n") == "application/pdf"
    assert _evidence_media_type(b"<html><script>") is None
    assert _evidence_media_type(b"") is None
