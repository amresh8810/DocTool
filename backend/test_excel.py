import io
from reportlab.pdfgen import canvas

from fastapi.testclient import TestClient

from main import app, MAX_FILE_SIZE

client = TestClient(app)


def _pdf_with_text() -> bytes:
    """Generate a valid PDF with extractable text using reportlab (3 pages)."""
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


# ---- Excel conversion tests ----

def test_excel_converts_valid_pdf():
    """Test basic PDF to Excel conversion with text content."""
    pdf_bytes = _pdf_with_text()
    response = client.post(
        "/api/pdf/excel",
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == (
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
    assert "X-Converted-Pages" in response.headers
    assert response.headers["X-Converted-Pages"] == "3"
    assert 'filename="test_excel.xlsx"' in response.headers["content-disposition"]

    # The produced XLSX must reopen successfully
    from openpyxl import load_workbook
    wb = io.BytesIO(response.content)
    wb.seek(0)
    load_workbook(wb)
    print("✓ test_excel_converts_valid_pdf PASSED")


def test_excel_rejects_non_pdf():
    response = client.post(
        "/api/pdf/excel",
        files={"file": ("a.txt", b"not a pdf", "text/plain")},
    )
    assert response.status_code == 400
    assert "Invalid PDF file" in response.json()["detail"]
    print("✓ test_excel_rejects_non_pdf PASSED")


def test_excel_rejects_encrypted_pdf():
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    writer.encrypt("password")
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)

    response = client.post(
        "/api/pdf/excel",
        files={"file": ("encrypted.pdf", buf.read(), "application/pdf")},
    )
    assert response.status_code == 400
    assert "Password-protected" in response.json()["detail"]
    print("✓ test_excel_rejects_encrypted_pdf PASSED")


def test_excel_rejects_oversized_file():
    pdf_bytes = _pdf_with_text()
    # Pad the file to exceed MAX_FILE_SIZE while keeping %PDF- header
    padded = pdf_bytes + b"\x00" * (MAX_FILE_SIZE - len(pdf_bytes) + 1)
    response = client.post(
        "/api/pdf/excel",
        files={"file": ("big.pdf", padded, "application/pdf")},
    )
    assert response.status_code == 413
    assert "exceeds 25 MB" in response.json()["detail"]
    print("✓ test_excel_rejects_oversized_file PASSED")


def test_excel_rejects_too_many_pages():
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    for _ in range(301):
        writer.add_blank_page(width=72, height=72)
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)

    response = client.post(
        "/api/pdf/excel",
        files={"file": ("many.pdf", buf.read(), "application/pdf")},
    )
    assert response.status_code == 413
    assert "Maximum 300 pages" in response.json()["detail"]
    print("✓ test_excel_rejects_too_many_pages PASSED")


def test_excel_returns_valid_xlsx():
    """Verify the downloaded xlsx can be opened with openpyxl."""
    pdf_bytes = _pdf_with_text()
    response = client.post(
        "/api/pdf/excel",
        files={"file": ("valid.xlsx.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    from openpyxl import load_workbook
    wb = io.BytesIO(response.content)
    wb.seek(0)
    load_workbook(wb)
    print("✓ test_excel_returns_valid_xlsx PASSED")


def test_excel_success_headers():
    """Verify success response has all expected headers."""
    pdf_bytes = _pdf_with_text()
    response = client.post(
        "/api/pdf/excel",
        files={"file": ("headers_test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert "X-Original-Size" in response.headers
    assert "X-Output-Size" in response.headers
    assert "X-Converted-Pages" in response.headers
    print("✓ test_excel_success_headers PASSED")


if __name__ == "__main__":
    test_excel_converts_valid_pdf()
    test_excel_rejects_non_pdf()
    test_excel_rejects_encrypted_pdf()
    test_excel_rejects_oversized_file()
    test_excel_rejects_too_many_pages()
    test_excel_returns_valid_xlsx()
    test_excel_success_headers()
    print("\nAll Excel tests completed!")