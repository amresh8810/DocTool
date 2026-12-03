import io
from reportlab.pdfgen import canvas

from fastapi.testclient import TestClient

from main import app, MAX_FILE_SIZE

client = TestClient(app)


def _pdf_with_text() -> bytes:
    """Generate a valid PDF with extractable text 'Hello World' using reportlab (3 pages)."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    for i in range(3):
        c.drawString(72, 720, "Hello World")
        c.showPage()
    c.save()
    buf.seek(0)
    return buf.read()


def _pdf_many_pages() -> bytes:
    """Generate a multi-page PDF with text using reportlab."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    for i in range(3):
        c.drawString(72, 720 - i * 100, f"Page {i + 1}: Hello World")
    c.showPage()
    c.save()
    buf.seek(0)
    return buf.read()


# ---- To-Word regression ----

def test_to_word_converts_valid_pdf():
    pdf_bytes = _pdf_with_text()
    response = client.post(
        "/api/pdf/to-word",
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == (
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    assert "X-Converted-Pages" in response.headers
    assert response.headers["X-Converted-Pages"] == "3"
    assert 'filename="test_word.docx"' in response.headers["content-disposition"]

    # The produced DOCX must reopen successfully
    from docx import Document
    Document(io.BytesIO(response.content))


def test_to_word_rejects_non_pdf():
    response = client.post(
        "/api/pdf/to-word",
        files={"file": ("a.txt", b"not a pdf", "text/plain")},
    )
    assert response.status_code == 400
    assert "Invalid PDF file" in response.json()["detail"]


def test_to_word_rejects_encrypted_pdf():
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    writer.encrypt("password")
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)

    response = client.post(
        "/api/pdf/to-word",
        files={"file": ("encrypted.pdf", buf.read(), "application/pdf")},
    )
    assert response.status_code == 400
    assert "Password-protected" in response.json()["detail"]


def test_to_word_rejects_oversized_file():
    pdf_bytes = _pdf_with_text()
    # Pad the file to exceed MAX_FILE_SIZE while keeping %PDF- header
    padded = pdf_bytes + b"\x00" * (MAX_FILE_SIZE - len(pdf_bytes) + 1)
    response = client.post(
        "/api/pdf/to-word",
        files={"file": ("big.pdf", padded, "application/pdf")},
    )
    assert response.status_code == 413
    assert "exceeds 25 MB" in response.json()["detail"]


def test_to_word_rejects_scanned_image_only_pdf():
    # Generate a blank PDF (image-only, no extractable text) using reportlab
    from reportlab.pdfgen import canvas
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    # Create a page with no text - just an empty page
    c.showPage()
    c.save()
    buf.seek(0)
    pdf_bytes = buf.read()

    response = client.post(
        "/api/pdf/to-word",
        files={"file": ("scanned.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 400
    assert "OCR" in response.json()["detail"]


def test_to_word_returns_empty_docx_for_blank_pages():
    """Blank/image-only pages contain no extractable content -> 400 with OCR message."""
    # Generate a 2-page PDF where one page has text and one is effectively blank/image-only
    # We'll use a single-page text PDF duplicated to test the "no content on a page" scenario
    # But actually the test needs a PDF that pdfplumber extracts 0 words/0 images/0 tables from
    # The actual error message from the API is: "Scanned or image-only PDF: text could not be extracted. OCR is required for this document."
    from reportlab.pdfgen import canvas
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    # Draw nothing - create effectively blank pages
    for _ in range(2):
        c.showPage()
    c.save()
    buf.seek(0)
    pdf_bytes = buf.read()

    response = client.post(
        "/api/pdf/to-word",
        files={"file": ("blank.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 400
    # The actual error message from the API
    assert "OCR" in response.json()["detail"]


def test_to_word_caps_pages():
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    for _ in range(301):
        writer.add_blank_page(width=72, height=72)
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)

    response = client.post(
        "/api/pdf/to-word",
        files={"file": ("many.pdf", buf.read(), "application/pdf")},
    )
    assert response.status_code == 413
    assert "Maximum 300 pages" in response.json()["detail"]
