from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.assistant import (
    AssistantResponse,
    AssistantSpeechRequest,
    PrepareChatRequest,
    PreparedChatResponse,
    SubmitPreparedChatRequest,
)
from app.services.assistant_service import (
    discard_prepared_chat,
    prepare_chat,
    submit_prepared_chat,
)
from app.services.document_ocr import extract_document_text
from app.services.bhashini import synthesize_bhashini, transcribe_bhashini
from app.services.privacy_filter import contains_personal_sensitive_context, redact_personal_data

router = APIRouter(prefix="/assistant", tags=["assistant"])
MAX_AUDIO_BYTES = 8 * 1024 * 1024
MAX_DOCUMENT_BYTES = 8 * 1024 * 1024
DOCUMENT_TYPES = {
    "application/pdf": "application/pdf",
    "image/jpeg": "image/jpeg",
    "image/jpg": "image/jpeg",
    "image/png": "image/png",
    "image/webp": "image/webp",
}
DOCUMENT_EXT_TYPES = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}
AUDIO_TYPES = {
    "audio/m4a": ".m4a",
    "audio/mp4": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/aac": ".aac",
    "audio/webm": ".webm",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/wave": ".wav",
    "audio/vnd.wave": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/ogg": ".ogg",
}
AUDIO_EXT_SUFFIXES = {
    ".m4a": ".m4a",
    ".mp4": ".m4a",
    ".aac": ".aac",
    ".webm": ".webm",
    ".wav": ".wav",
    ".mp3": ".mp3",
    ".ogg": ".ogg",
}


def _resolve_audio_suffix(content_type: str | None, filename: str | None) -> str | None:
    normalized = (content_type or "").split(";")[0].strip().lower()
    if normalized in AUDIO_TYPES:
        return AUDIO_TYPES[normalized]
    if filename and "." in filename:
        return AUDIO_EXT_SUFFIXES.get(filename[filename.rfind("."):].lower())
    return None


def _resolve_document_type(content_type: str | None, filename: str | None) -> str | None:
    normalized = (content_type or "").split(";")[0].strip().lower()
    if normalized in DOCUMENT_TYPES:
        return DOCUMENT_TYPES[normalized]
    if filename and "." in filename:
        return DOCUMENT_EXT_TYPES.get(filename[filename.rfind("."):].lower())
    return None


@router.post("/prepare", response_model=PreparedChatResponse)
def prepare(request: PrepareChatRequest) -> PreparedChatResponse:
    """Locally redact and show the exact content before any external model request."""
    return prepare_chat(request)


@router.post("/voice/prepare", response_model=PreparedChatResponse)
async def prepare_voice(
    file: UploadFile = File(...),
    language: str = Form("en"),
    session: Session = Depends(get_db),
) -> PreparedChatResponse:
    del session  # Audio processing does not need database access.
    if language not in {"en", "hi"}:
        raise HTTPException(status_code=422, detail="Language must be en or hi")
    suffix = _resolve_audio_suffix(file.content_type, file.filename)
    if suffix is None:
        raise HTTPException(status_code=415, detail="Unsupported audio format")
    audio = await file.read(MAX_AUDIO_BYTES + 1)
    if not audio:
        raise HTTPException(status_code=422, detail="Audio recording is empty")
    if len(audio) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Recording must be under 8 MB")

    transcript = await transcribe_bhashini(audio, language=language, audio_format=suffix[1:])

    result = prepare_chat(
        PrepareChatRequest(message=transcript, language=language),
        transcript=transcript,
    )
    return result


@router.post("/respond", response_model=AssistantResponse)
async def respond(
    request: SubmitPreparedChatRequest,
    session: Session = Depends(get_db),
) -> AssistantResponse:
    return await submit_prepared_chat(request.approval_id, session)


@router.post("/document/prepare", response_model=PreparedChatResponse)
async def prepare_document(
    file: UploadFile = File(...),
    language: str = Form("en"),
    question: str = Form(""),
) -> PreparedChatResponse:
    if language not in {"en", "hi"}:
        raise HTTPException(status_code=422, detail="Language must be en or hi")
    doc_type = _resolve_document_type(file.content_type, file.filename)
    if doc_type is None:
        raise HTTPException(status_code=415, detail="Upload a PDF, JPEG, PNG, or WebP file")
    data = await file.read(MAX_DOCUMENT_BYTES + 1)
    if not data:
        raise HTTPException(status_code=422, detail="The selected file is empty")
    if len(data) > MAX_DOCUMENT_BYTES:
        raise HTTPException(status_code=413, detail="The selected file must be under 8 MB")

    extracted_text = await extract_document_text(data, doc_type)
    request = PrepareChatRequest(
        message=(
            (question.strip() or "Explain the readable text from this document in simple terms.")
            + "\n\nDo not claim that the document is authentic or officially verified."
            + f"\n\nDocument text:\n{extracted_text}"
        ),
        language=language,
    )
    return prepare_chat(request)


@router.delete("/prepare/{approval_id}", status_code=204)
def cancel_prepare(approval_id: str) -> None:
    discard_prepared_chat(approval_id)


@router.post("/speech")
async def speak_reply(request: AssistantSpeechRequest) -> Response:
    """Synthesize only replies without detected personal data; callers use on-device TTS on 422."""
    if contains_personal_sensitive_context(request.text) or redact_personal_data(request.text).text != request.text:
        raise HTTPException(status_code=422, detail="This reply stays on the device because it may contain personal information")
    audio = await synthesize_bhashini(request.text, language=request.language)
    return Response(content=audio, media_type="audio/wav", headers={"Cache-Control": "no-store"})
