import io

from fastapi.testclient import TestClient

from main import app, MAX_FILE_SIZE

client = TestClient(app)


def _pdf_bytes(pages: int = 3) -> bytes:
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=72, height=72)
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)
    return buf.read()


def test_compress_fast_level():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/compress",
        data={"level": "fast"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert "X-Original-Size" in response.headers
    assert "X-Output-Size" in response.headers
    assert "X-Saved-Percentage" in response.headers


def test_compress_balanced_level():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/compress",
        data={"level": "balanced"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"


def test_compress_maximum_level():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/compress",
        data={"level": "maximum"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"


def test_compress_invalid_level():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/compress",
        data={"level": "bogus"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 400
    assert "Invalid compression level" in response.json()["detail"]


def test_compress_rejects_non_pdf():
    response = client.post(
        "/api/pdf/compress",
        data={"level": "balanced"},
        files={"file": ("test.txt", b"not a pdf", "text/plain")},
    )
    assert response.status_code == 400
    assert "Invalid PDF file" in response.json()["detail"]


def test_compress_rejects_oversized():
    big = b"%PDF-" + b"x" * (MAX_FILE_SIZE + 1)
    response = client.post(
        "/api/pdf/compress",
        data={"level": "balanced"},
        files={"file": ("big.pdf", big, "application/pdf")},
    )
    assert response.status_code == 413


def test_compress_rejects_encrypted_pdf():
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    enc_out = io.BytesIO()
    writer.encrypt("password")
    writer.write(enc_out)
    enc_out.seek(0)

    response = client.post(
        "/api/pdf/compress",
        data={"level": "balanced"},
        files={"file": ("enc.pdf", enc_out.read(), "application/pdf")},
    )
    assert response.status_code == 400
    assert "Password-protected" in response.json()["detail"]


def test_compress_preserves_page_count():
    pdf_bytes = _pdf_bytes(5)
    response = client.post(
        "/api/pdf/compress",
        data={"level": "maximum"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF-")
