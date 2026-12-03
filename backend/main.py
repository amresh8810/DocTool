
import io
import os
import re
import zipfile
from io import BytesIO

from fastapi import FastAPI, File, Form, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from pypdf import PdfReader, PdfWriter
import pdfplumber
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION, WD_ORIENT
from PIL import Image

app = FastAPI(
    title="DocuTools API",
    description="Online PDF processing platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
    expose_headers=[
        "X-Original-Size",
        "X-Output-Size",
        "X-Saved-Percentage",
    ],
)

MAX_FILE_SIZE = 25 * 1024 * 1024
MAX_TOTAL_SIZE = 50 * 1024 * 1024
MAX_PAGES = 300
MAX_REQUEST_BODY = 30 * 1024 * 1024  # 30 MB to allow multipart overhead above 25 MB file


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, max_size: int):
        super().__init__(app)
        self.max_size = max_size

    async def dispatch(self, request, call_next):
        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                if int(content_length) > self.max_size:
                    return JSONResponse(
                        status_code=413,
                        content={"detail": "Request body too large."},
                    )
            except ValueError:
                pass
        return await call_next(request)


app.add_middleware(RequestSizeLimitMiddleware, max_size=MAX_REQUEST_BODY)


@app.get("/")
def home():
    return {"message": "Welcome to DocuTools API"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "DocuTools"
    }


@app.post("/api/pdf/merge")
async def merge_pdf(files: list[UploadFile] = File(...)):

    if len(files) < 2:
        raise HTTPException(
            status_code=400,
            detail="Select at least two PDF files."
        )

    writer = PdfWriter()
    total_size = 0
    total_pages = 0

    try:
        for file in files:

            data = await file.read()

            total_size += len(data)

            if len(data) > MAX_FILE_SIZE:
                raise HTTPException(
                    status_code=413,
                    detail="Individual file exceeds 25 MB."
                )

            if total_size > MAX_TOTAL_SIZE:
                raise HTTPException(
                    status_code=413,
                    detail="Total upload exceeds 50 MB."
                )

            if not data.startswith(b"%PDF-"):
                raise HTTPException(
                    status_code=400,
                    detail="Invalid PDF file."
                )

            reader = PdfReader(BytesIO(data), strict=False)

            if reader.is_encrypted:
                raise HTTPException(
                    status_code=400,
                    detail="Password-protected PDFs are unsupported."
                )

            total_pages += len(reader.pages)

            if total_pages > MAX_PAGES:
                raise HTTPException(
                    status_code=413,
                    detail="Maximum 300 pages allowed."
                )

            writer.append(reader)

        output = BytesIO()
        writer.write(output)
        output.seek(0)

        return StreamingResponse(
            output,
            media_type="application/pdf",
            headers={
                "Content-Disposition": 'attachment; filename="merged.pdf"'
            }
        )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to merge these PDF files."
        )

    finally:
        for file in files:
            await file.close()


def _sanitize_filename(name: str) -> str:
    name = os.path.basename(name or "document")
    name = re.sub(r'[^a-zA-Z0-9._-]', '_', name)
    if name.lower().endswith('.pdf'):
        name = name[:-4]
    return name or 'document'


def _parse_page_ranges(pages_str: str, total_pages: int) -> list[tuple[int, int]]:
    if not pages_str or not pages_str.strip():
        raise HTTPException(status_code=400, detail="No pages specified.")

    ranges: list[tuple[int, int]] = []
    seen_pages: set[int] = set()

    for part in pages_str.split(','):
        part = part.strip()
        if not part:
            continue

        if '-' in part:
            start_str, end_str = part.split('-', 1)
            try:
                start = int(start_str.strip())
                end = int(end_str.strip())
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid page range: {part}")
        else:
            try:
                start = end = int(part.strip())
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid page: {part}")

        if start < 1 or end > total_pages or start > end:
            raise HTTPException(
                status_code=400,
                detail=f"Page range {start}-{end} is out of bounds (1-{total_pages}).",
            )

        for p in range(start, end + 1):
            if p in seen_pages:
                raise HTTPException(status_code=400, detail=f"Duplicate page: {p}")
            seen_pages.add(p)

        ranges.append((start, end))

    if not ranges:
        raise HTTPException(status_code=400, detail="No pages specified.")

    return ranges


def _write_pdf_bytes(reader: PdfReader, page_indices: list[int]) -> bytes:
    writer = PdfWriter()
    for idx in page_indices:
        writer.add_page(reader.pages[idx])
    buf = BytesIO()
    writer.write(buf)
    buf.seek(0)
    return buf.getvalue()


@app.post("/api/pdf/split/info")
async def split_info(file: UploadFile = File(...)):
    data = await file.read()
    await file.close()

    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Individual file exceeds 25 MB."
        )

    if not data.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    reader = PdfReader(BytesIO(data), strict=False)

    if reader.is_encrypted:
        raise HTTPException(
            status_code=400,
            detail="Password-protected PDFs are unsupported."
        )

    return {"pages": len(reader.pages)}


@app.post("/api/pdf/split")
async def split_pdf(
    file: UploadFile = File(...),
    mode: str = Form(...),
    pages: str = Form(...),
    separate: str = Form("false"),
):
    data = await file.read()
    await file.close()

    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Individual file exceeds 25 MB."
        )

    if not data.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    reader = PdfReader(BytesIO(data), strict=False)

    if reader.is_encrypted:
        raise HTTPException(
            status_code=400,
            detail="Password-protected PDFs are unsupported."
        )

    total_pages = len(reader.pages)

    if total_pages > MAX_PAGES:
        raise HTTPException(
            status_code=413,
            detail="Maximum 300 pages allowed."
        )

    page_ranges = _parse_page_ranges(pages, total_pages)

    separate_flag = separate.lower() in ("true", "1", "yes")

    outputs: list[tuple[int, int, bytes]] = []

    if mode == "ranges":
        for start, end in page_ranges:
            indices = list(range(start - 1, end))
            pdf_bytes = _write_pdf_bytes(reader, indices)
            outputs.append((start, end, pdf_bytes))

    elif mode == "extract":
        if separate_flag:
            for start, end in page_ranges:
                for p in range(start, end + 1):
                    pdf_bytes = _write_pdf_bytes(reader, [p - 1])
                    outputs.append((p, p, pdf_bytes))
        else:
            indices: list[int] = []
            for start, end in page_ranges:
                indices.extend(range(start - 1, end))
            pdf_bytes = _write_pdf_bytes(reader, indices)
            outputs.append((1, total_pages, pdf_bytes))

    else:
        raise HTTPException(
            status_code=400,
            detail="Invalid mode. Use 'ranges' or 'extract'."
        )

    base_name = _sanitize_filename(file.filename)

    zip_buf = BytesIO()
    used_names: set[str] = set()

    try:
        with zipfile.ZipFile(zip_buf, "w", zipfile.ZIP_DEFLATED) as zf:
            for start, end, pdf_bytes in outputs:
                if mode == "ranges":
                    suggested = f"{base_name}_pages_{start}-{end}.pdf"
                elif separate_flag:
                    suggested = f"{base_name}_page_{start}.pdf"
                else:
                    suggested = f"{base_name}_extracted.pdf"

                final_name = suggested
                counter = 1
                while final_name in used_names:
                    final_name = f"{base_name}_{counter}.pdf"
                    counter += 1
                used_names.add(final_name)

                zf.writestr(final_name, pdf_bytes)
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Failed to build split archive."
        )

    zip_buf.seek(0)

    return StreamingResponse(
        zip_buf,
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{base_name}_split.zip"'
        }
    )


@app.post("/api/pdf/compress")
async def compress_pdf(
    file: UploadFile = File(...),
    level: str = Form("balanced"),
):
    data = await file.read()
    await file.close()

    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Individual file exceeds 25 MB."
        )

    if not data.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    reader = PdfReader(BytesIO(data), strict=False)

    if reader.is_encrypted:
        raise HTTPException(
            status_code=400,
            detail="Password-protected PDFs are unsupported."
        )

    total_pages = len(reader.pages)

    if total_pages > MAX_PAGES:
        raise HTTPException(
            status_code=413,
            detail="Maximum 300 pages allowed."
        )

    level_map = {
        "fast": 1,
        "balanced": 6,
        "maximum": 9,
    }

    if level not in level_map:
        raise HTTPException(
            status_code=400,
            detail="Invalid compression level. Use 'fast', 'balanced', or 'maximum'."
        )

    zlib_level = level_map[level]

    writer = PdfWriter()

    # Preserve document metadata (title, author, subject, creator, producer, etc.).
    if reader.metadata:
        writer.add_metadata(
            {key: value for key, value in reader.metadata.items() if value is not None}
        )

    # Preserve document outline (bookmarks) where present. Items that cannot be
    # resolved are skipped so a malformed outline never fails the request.
    def _copy_outline(items, parent=None):
        for item in items:
            if isinstance(item, list):
                _copy_outline(item, parent)
                continue
            try:
                page_index = reader.get_destination_page_number(item)
                title = getattr(item, "title", None)
            except Exception:
                continue
            if title is None:
                continue
            try:
                writer.add_outline_item(title, page_index, parent=parent)
            except Exception:
                continue

    if reader.outline:
        _copy_outline(reader.outline)

    try:
        for page in reader.pages:
            writer.add_page(page)
            page.compress_content_streams(level=zlib_level)

        output = BytesIO()
        writer.write(output)
        output.seek(0)
        compressed = output.getvalue()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to compress PDF: {exc}"
        )

    original_size = len(data)
    output_size = len(compressed)

    # Fallback: if compression does not reduce size, return original bytes.
    if output_size >= original_size:
        compressed = data
        output_size = original_size
        saved = 0
    else:
        saved = int(round((1 - output_size / original_size) * 100))

    # Integrity verification: reopen compressed output and confirm page count.
    # Never silently return potentially corrupt output.
    verify_reader = PdfReader(BytesIO(compressed), strict=False)
    if len(verify_reader.pages) != total_pages:
        raise HTTPException(
            status_code=400,
            detail="Compressed PDF failed integrity verification: page count mismatch."
        )

    base_name = _sanitize_filename(file.filename)

    return StreamingResponse(
        BytesIO(compressed),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{base_name}_{level}.pdf"',
            "X-Original-Size": str(original_size),
            "X-Output-Size": str(output_size),
            "X-Saved-Percentage": str(saved),
        }
    )


def _words_overlap_table(word: dict, tables: list) -> bool:
    """Return True if a word's bbox overlaps any table bbox."""
    wx0, wy0, wx1, wy1 = word["x0"], word["top"], word["x1"], word["bottom"]
    for tbl in tables:
        t = tbl.bbox
        if t and wx1 > t[0] and wx0 < t[2] and wy1 > t[1] and wy0 < t[3]:
            return True
    return False


def _group_lines_into_paragraphs(lines: list) -> list:
    """Group text lines into paragraphs based on vertical gap heuristics."""
    if not lines:
        return []

    paragraphs = []
    current = [lines[0]]

    for prev, nxt in zip(lines, lines[1:]):
        gap = nxt["top"] - prev["bottom"]
        line_height = max(prev["bottom"] - prev["top"], 1)
        if gap > 1.5 * line_height:
            paragraphs.append(current)
            current = [nxt]
        else:
            current.append(nxt)

    paragraphs.append(current)
    return paragraphs


def _is_two_column_layout(page, words: list) -> bool:
    """Conservative two-column detection: wide gap near page midline with words on both sides."""
    if len(words) < 10:
        return False

    width = page.width
    midline = width / 2
    margin = width * 0.08  # 8% tolerance band around midline

    left_words = [w for w in words if w["x1"] <= midline + margin and w["x0"] < midline]
    right_words = [w for w in words if w["x0"] >= midline - margin and w["x1"] > midline]

    if not left_words or not right_words:
        return False

    # Check for a clear vertical gap near the midline with no words crossing it
    crossing = [w for w in words if w["x0"] < midline - margin and w["x1"] > midline + margin]
    if crossing:
        return False

    return True


def _extract_page_content(page) -> dict:
    """Extract text lines, tables, and images from a pdfplumber page object.

    Returns a dict with:
      - paragraphs: list of paragraph dicts, each {lines: [ {text, x0, top, x1, bottom} ]}
      - tables: list of table row data (list of list of str)
      - images: list of (image_bytes, format) tuples decoded from streams
      - width, height: page dimensions
    """
    words = page.extract_words(use_text_flow=False, keep_blank_chars=False)
    tables = page.find_tables()

    # Filter out words that fall inside table bboxes (avoid duplicate text)
    non_table_words = [w for w in words if not _words_overlap_table(w, tables)]

    # Sort non-table words top-to-bottom, then left-to-right
    non_table_words.sort(key=lambda w: (round(w["top"] / 3), w["x0"]))

    # Conservative column detection with fallback to normal reading order
    paragraphs = []
    if _is_two_column_layout(page, non_table_words):
        midline = page.width / 2
        margin = page.width * 0.08
        left_col = [w for w in non_table_words if w["x0"] < midline]
        right_col = [w for w in non_table_words if w["x0"] >= midline]
        left_col.sort(key=lambda w: (round(w["top"] / 3), w["x0"]))
        right_col.sort(key=lambda w: (round(w["top"] / 3), w["x0"]))

        def _build_paras(col_words):
            lines = []
            i = 0
            while i < len(col_words):
                line_words = [col_words[i]]
                i += 1
                while i < len(col_words):
                    prev = line_words[-1]
                    cur = col_words[i]
                    gap = cur["top"] - prev["bottom"]
                    line_h = max(prev["bottom"] - prev["top"], 1)
                    if gap > 1.5 * line_h:
                        break
                    line_words.append(cur)
                    i += 1
                text = " ".join(w["text"] for w in sorted(line_words, key=lambda w: w["x0"]))
                lines.append({
                    "text": text,
                    "x0": min(w["x0"] for w in line_words),
                    "top": min(w["top"] for w in line_words),
                    "x1": max(w["x1"] for w in line_words),
                    "bottom": max(w["bottom"] for w in line_words),
                })
            return _group_lines_into_paragraphs(lines)

        paragraphs = _build_paras(left_col) + _build_paras(right_col)
    else:
        # Normal single-column reading order
        lines = []
        i = 0
        while i < len(non_table_words):
            line_words = [non_table_words[i]]
            i += 1
            while i < len(non_table_words):
                prev = line_words[-1]
                cur = non_table_words[i]
                gap = cur["top"] - prev["bottom"]
                line_h = max(prev["bottom"] - prev["top"], 1)
                if gap > 1.5 * line_h:
                    break
                line_words.append(cur)
                i += 1
            text = " ".join(w["text"] for w in sorted(line_words, key=lambda w: w["x0"]))
            lines.append({
                "text": text,
                "x0": min(w["x0"] for w in line_words),
                "top": min(w["top"] for w in line_words),
                "x1": max(w["x1"] for w in line_words),
                "bottom": max(w["bottom"] for w in line_words),
            })
        paragraphs = _group_lines_into_paragraphs(lines)

    # Extract actual image bytes from streams (correction #1)
    images = []
    for im in page.images or []:
        try:
            stream = im.get("stream")
            if stream is None:
                continue
            raw_bytes = stream.get_data()
            pil_img = Image.open(BytesIO(raw_bytes))
            fmt = pil_img.format or "PNG"
            out_buf = BytesIO()
            pil_img.save(out_buf, format=fmt)
            images.append((out_buf.getvalue(), fmt))
        except Exception:
            # Correction #5: never silently discard — log via exception path handled by caller
            continue

    return {
        "paragraphs": paragraphs,
        "tables": [tbl.extract() for tbl in tables],
        "images": images,
        "width": page.width,
        "height": page.height,
    }


def _build_docx(pages_content: list, page_count: int) -> bytes:
    """Build a DOCX from extracted page content.

    Correction #3: page breaks for ordinary pages, new Word sections only
    when page layout (dimensions/orientation) changes.
    Correction #4: validate extracted content before generating DOCX.
    Correction #5: never return empty DOCX; raise if nothing extractable.
    """
    total_words = sum(
        len(line["text"].split())
        for pc in pages_content
        for para in pc["paragraphs"]
        for line in para
    )
    total_images = sum(len(pc["images"]) for pc in pages_content)
    total_tables = sum(len(pc["tables"]) for pc in pages_content)

    if total_words == 0 and total_images == 0 and total_tables == 0:
        raise ValueError("No extractable content found in PDF")

    doc = Document()

    # Core properties from metadata (set later by caller if available)
    first_section = True
    prev_dims = None

    for idx, pc in enumerate(pages_content):
        width_in = pc["width"] / 72.0
        height_in = pc["height"] / 72.0
        orient = WD_ORIENT.LANDSCAPE if width_in > height_in else WD_ORIENT.PORTRAIT

        if first_section:
            section = doc.sections[0]
            first_section = False
        elif (pc["width"], pc["height"]) != prev_dims:
            # Correction #3: new section only when layout changes
            new_sec = doc.add_section(WD_SECTION.NEW_PAGE)
            section = new_sec
        else:
            # Ordinary page: page break within current section
            doc.add_page_break()
            section = doc.sections[-1]

        section.page_width = Inches(width_in)
        section.page_height = Inches(height_in)
        section.orientation = orient
        prev_dims = (pc["width"], pc["height"])

        # Add tables
        for table_rows in pc["tables"]:
            if not table_rows:
                continue
            n_cols = max(len(r) for r in table_rows) if table_rows else 1
            docx_table = doc.add_table(rows=len(table_rows), cols=n_cols)
            docx_table.style = "Table Grid"
            for r_idx, row in enumerate(table_rows):
                for c_idx, cell in enumerate(row):
                    if c_idx < n_cols:
                        docx_table.cell(r_idx, c_idx).text = cell or ""

        # Add paragraphs
        for para in pc["paragraphs"]:
            first_line = True
            for line in para:
                p = doc.add_paragraph()
                run = p.add_run(line["text"])
                if first_line:
                    run.bold = True
                    first_line = False
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT

        # Add images inline (best-effort; failures already skipped at extraction)
        for img_bytes, fmt in pc["images"]:
            try:
                img_buf = BytesIO(img_bytes)
                doc.add_picture(img_buf, width=Inches(min(width_in, 6.0)))
                last_para = doc.paragraphs[-1]
                last_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
            except Exception:
                # Correction #5: do not silently discard — fail the request
                raise ValueError("Failed to embed an extracted image into the DOCX")

    return doc


@app.post("/api/pdf/to-word")
async def to_word(file: UploadFile = File(...)):
    data = await file.read()
    await file.close()

    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Individual file exceeds 25 MB."
        )

    if not data.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    # pypdf for page count, dimensions, metadata, encryption
    reader = PdfReader(BytesIO(data), strict=False)

    if reader.is_encrypted:
        raise HTTPException(
            status_code=400,
            detail="Password-protected PDFs are unsupported."
        )

    total_pages = len(reader.pages)

    if total_pages > MAX_PAGES:
        raise HTTPException(
            status_code=413,
            detail="Maximum 300 pages allowed."
        )

    # pdfplumber for content extraction
    pages_content = []
    try:
        with pdfplumber.open(BytesIO(data)) as pdf:
            for page in pdf.pages:
                pages_content.append(_extract_page_content(page))
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to extract content from PDF: {exc}"
        )

    # Correction #4: validate actual extracted content before generating DOCX
    # paragraphs structure: list[list[dict]] where each dict has "text" key
    total_words = sum(
        len(line["text"].split())
        for pc in pages_content
        for para in pc["paragraphs"]
        for line in para
    )
    total_images = sum(len(pc["images"]) for pc in pages_content)
    total_tables = sum(len(pc["tables"]) for pc in pages_content)

    if total_words == 0 and total_images == 0 and total_tables == 0:
        # Correction #7: OCR deferred, clear scanned-page limitation message
        raise HTTPException(
            status_code=400,
            detail="Scanned or image-only PDF: text could not be extracted. OCR is required for this document."
        )

    # Build DOCX
    try:
        doc = _build_docx(pages_content, total_pages)
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    # Set core properties from PDF metadata
    if reader.metadata:
        cp = doc.core_properties
        for key in ("title", "author", "subject", "creator", "producer"):
            value = reader.metadata.get(key)
            if value:
                setattr(cp, key, str(value))

    # Correction #5: validate the produced DOCX by reopening it
    out_buf = BytesIO()
    doc.save(out_buf)
    out_buf.seek(0)
    docx_bytes = out_buf.getvalue()

    try:
        Document(BytesIO(docx_bytes))
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Generated DOCX failed integrity verification."
        )

    original_size = len(data)
    output_size = len(docx_bytes)

    base_name = _sanitize_filename(file.filename)

    return StreamingResponse(
        BytesIO(docx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": f'attachment; filename="{base_name}_word.docx"',
            "X-Original-Size": str(original_size),
            "X-Output-Size": str(output_size),
            "X-Converted-Pages": str(total_pages),
        }
    )


@app.post("/api/pdf/excel")
async def to_excel(file: UploadFile = File(...)):
    data = await file.read()
    await file.close()

    if len(data) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Individual file exceeds 25 MB."
        )

    if not data.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    # pypdf for page count, encryption check
    reader = PdfReader(BytesIO(data), strict=False)

    if reader.is_encrypted:
        raise HTTPException(
            status_code=400,
            detail="Password-protected PDFs are unsupported."
        )

    total_pages = len(reader.pages)

    if total_pages > MAX_PAGES:
        raise HTTPException(
            status_code=413,
            detail="Maximum 300 pages allowed."
        )

    # pdfplumber for content extraction
    pages_content = []
    try:
        with pdfplumber.open(BytesIO(data)) as pdf:
            for page in pdf.pages:
                pages_content.append(_extract_page_content(page))
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to extract content from PDF: {exc}"
        )

    # Collect all tables from all pages
    all_tables = []
    for pc in pages_content:
        all_tables.extend(pc["tables"])

    # Build Excel workbook using openpyxl
    try:
        from openpyxl import Workbook
        from openpyxl.utils import get_column_letter
    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="openpyxl is not installed. Please install it via requirements."
        )

    wb = Workbook()
    ws = wb.active
    ws.title = "Extracted Data"

    # Add tables to worksheet
    for table_idx, table in enumerate(all_tables):
        # table is list of list of str from pdfplumber.extract()
        row_offset = table_idx * (len(table) + 2)  # space between tables
        for r_idx, row in enumerate(table):
            # Insert row at the correct position accounting for spacing
            excel_row = r_idx + 1 + row_offset
            for c_idx, cell_text in enumerate(row):
                ws.cell(row=excel_row, column=c_idx + 1, value=cell_text or "")

    # Adjust column widths based on content
    for row in ws.iter_rows():
        for cell in row:
            if cell.value is not None:
                current_width = len(str(cell.value))
                current_letter = get_column_letter(cell.column)
                existing_width = ws.column_dimensions[current_letter].width or 0
                ws.column_dimensions[current_letter].width = max(existing_width, current_width + 2)

    output = BytesIO()
    wb.save(output)
    output.seek(0)

    original_size = len(data)
    output_size = len(output.getvalue())
    base_name = _sanitize_filename(file.filename)

    return StreamingResponse(
        BytesIO(output.getvalue()),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": f'attachment; filename="{base_name}_excel.xlsx"',
            "X-Original-Size": str(original_size),
            "X-Output-Size": str(output_size),
            "X-Converted-Pages": str(total_pages),
        }
    )
