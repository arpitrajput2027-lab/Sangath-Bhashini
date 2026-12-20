from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

from fastapi import HTTPException

MAX_PAGES = 5
MAX_EXTRACTED_CHARACTERS = 5500
_OCR_POOL = ThreadPoolExecutor(max_workers=1, thread_name_prefix="sangath-local-ocr")
_TESSERACT_MISSING_DETAIL = (
    "Local image/scanned-PDF OCR requires Tesseract OCR (tesseract.exe with eng+hin traineddata) "
    "installed and on PATH. Text-readable PDFs work without Tesseract."
)


def _ocr_image(image_bytes: bytes) -> str:
    try:
        from PIL import Image
        import pytesseract
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="Install local OCR requirements before uploading documents") from exc

    try:
        image = Image.open(BytesIO(image_bytes)).convert("RGB")
        text = pytesseract.image_to_string(image, lang="eng+hin")
    except pytesseract.TesseractNotFoundError as exc:
        raise HTTPException(status_code=503, detail=_TESSERACT_MISSING_DETAIL) from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Could not read this image locally") from exc
    return text.strip()


def _extract_pdf(pdf_bytes: bytes) -> str:
    try:
        import fitz
        import pytesseract
        from PIL import Image
    except ImportError as exc:
        raise HTTPException(status_code=503, detail="Install local OCR requirements before uploading documents") from exc

    try:
        document = fitz.open(stream=pdf_bytes, filetype="pdf")
        if document.page_count > MAX_PAGES:
            raise HTTPException(status_code=413, detail=f"PDFs are limited to {MAX_PAGES} pages")
        pages: list[str] = []
        tesseract_missing = False
        for page in document:
            text = page.get_text("text").strip()
            if not text:
                pixmap = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
                image = Image.open(BytesIO(pixmap.tobytes("png"))).convert("RGB")
                try:
                    text = pytesseract.image_to_string(image, lang="eng+hin").strip()
                except pytesseract.TesseractNotFoundError:
                    tesseract_missing = True
                    text = ""
            if text:
                pages.append(text)
            if sum(map(len, pages)) > MAX_EXTRACTED_CHARACTERS:
                break
        document.close()
        if not pages and tesseract_missing:
            raise HTTPException(status_code=503, detail=_TESSERACT_MISSING_DETAIL)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Could not read this PDF locally") from exc
    return "\n\n".join(pages)[:MAX_EXTRACTED_CHARACTERS]


async def extract_document_text(data: bytes, content_type: str) -> str:
    import asyncio

    loop = asyncio.get_running_loop()
    if content_type == "application/pdf":
        text = await loop.run_in_executor(_OCR_POOL, _extract_pdf, data)
    else:
        text = await loop.run_in_executor(_OCR_POOL, _ocr_image, data)
    if len(text.strip()) < 8:
        raise HTTPException(status_code=422, detail="No readable text was found; no file was sent to the AI")
    return text[:MAX_EXTRACTED_CHARACTERS]
