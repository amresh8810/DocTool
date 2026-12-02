import io
import zipfile

from fastapi.testclient import TestClient

from main import app, MAX_FILE_SIZE

client = TestClient(app)


def _make_pdf(path: str, pages: int = 3):
    """Create a simple multi-page PDF using pypdf."""
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=72, height=72)
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)
    with open(path, "wb") as f:
        f.write(buf.read())
    return buf.getvalue()


def _pdf_bytes(pages: int = 3) -> bytes:
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=72, height=72)
    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)
    return buf.read()


def test_split_info_returns_page_count():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split/info",
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.json() == {"pages": 3}


def test_split_info_rejects_non_pdf():
    response = client.post(
        "/api/pdf/split/info",
        files={"file": ("test.txt", b"not a pdf", "text/plain")},
    )
    assert response.status_code == 400
    assert "Invalid PDF" in response.json()["detail"]


def test_split_info_rejects_oversized():
    big = b"%PDF-" + b"x" * (MAX_FILE_SIZE + 1)
    response = client.post(
        "/api/pdf/split/info",
        files={"file": ("big.pdf", big, "application/pdf")},
    )
    assert response.status_code == 413


def test_split_ranges_mode():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "ranges", "pages": "1-2", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/zip"

    zip_buf = io.BytesIO(response.content)
    with zipfile.ZipFile(zip_buf) as zf:
        names = zf.namelist()
        assert len(names) == 1
        with zf.open(names[0]) as f:
            data = f.read()
        assert data.startswith(b"%PDF-")


def test_split_ranges_multiple():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "ranges", "pages": "1-1,3-3", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200

    zip_buf = io.BytesIO(response.content)
    with zipfile.ZipFile(zip_buf) as zf:
        names = zf.namelist()
        assert len(names) == 2


def test_split_extract_separate():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "extract", "pages": "1-2", "separate": "true"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200

    zip_buf = io.BytesIO(response.content)
    with zipfile.ZipFile(zip_buf) as zf:
        names = zf.namelist()
        assert len(names) == 2


def test_split_extract_combined():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "extract", "pages": "1-2", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200

    zip_buf = io.BytesIO(response.content)
    with zipfile.ZipFile(zip_buf) as zf:
        names = zf.namelist()
        assert len(names) == 1


def test_split_rejects_duplicate_pages():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "ranges", "pages": "1-2,2-3", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 400
    assert "Duplicate" in response.json()["detail"]


def test_split_rejects_out_of_bounds():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "ranges", "pages": "1-5", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 400
    assert "out of bounds" in response.json()["detail"]


def test_split_rejects_invalid_mode():
    pdf_bytes = _pdf_bytes(3)
    response = client.post(
        "/api/pdf/split",
        data={"mode": "bogus", "pages": "1-2", "separate": "false"},
        files={"file": ("test.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 400


def test_split_rejects_encrypted_pdf():
    from pypdf import PdfReader, PdfWriter

    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    enc_out = io.BytesIO()
    writer.encrypt("password")
    writer.write(enc_out)
    enc_out.seek(0)

    response = client.post(
        "/api/pdf/split",
        data={"mode": "ranges", "pages": "1-1", "separate": "false"},
        files={"file": ("enc.pdf", enc_out.read(), "application/pdf")},
    )
    assert response.status_code == 400
    assert "Password-protected" in response.json()["detail"]
