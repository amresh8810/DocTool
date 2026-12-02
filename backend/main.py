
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
