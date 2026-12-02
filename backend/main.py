
from io import BytesIO

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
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
)

MAX_FILE_SIZE = 25 * 1024 * 1024
MAX_TOTAL_SIZE = 50 * 1024 * 1024
MAX_PAGES = 300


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
