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


# ---- Merge regression ----

def test_merge_two_pdfs():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/merge",
        files=[
            ("files", ("a.pdf", pdf_bytes, "application/pdf")),
            ("files", ("b.pdf", pdf_bytes, "application/pdf")),
        ],
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"


def test_merge_rejects_single_file():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/merge",
        files=[("files", ("a.pdf", pdf_bytes, "application/pdf"))],
    )
    assert response.status_code == 400


def test_merge_rejects_non_pdf():
    response = client.post(
        "/api/pdf/merge",
        files=[("files", ("a.txt", b"not a pdf", "text/plain"))],
    )
    assert response.status_code == 400


# ---- Split regression ----

def test_split_info_returns_page_count():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split/info",
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.json() == {"pages": 3}


def test_split_ranges_mode():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "ranges", "pages": "1-2", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/zip"


def test_split_rejects_out_of_bounds():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "ranges", "pages": "1-5", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 400
    assert "out of bounds" in response.json()["detail"]
