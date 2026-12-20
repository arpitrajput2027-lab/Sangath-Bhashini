from functools import lru_cache

from fastapi import HTTPException
from starlette.concurrency import run_in_threadpool

from app.core.config import get_settings


@lru_cache(maxsize=1)
def _load_model():
    try:
        from faster_whisper import WhisperModel
    except ImportError as exc:
        raise RuntimeError("Install backend requirements to enable local speech recognition") from exc

    settings = get_settings()
    return WhisperModel(
        settings.stt_model,
        device=settings.stt_device,
        compute_type=settings.stt_compute_type,
    )


def _transcribe_sync(audio_path: str) -> tuple[str, str]:
    model = _load_model()
    segments, info = model.transcribe(
        audio_path,
        beam_size=3,
        vad_filter=True,
        condition_on_previous_text=False,
    )
    transcript = " ".join(segment.text.strip() for segment in segments).strip()
    return transcript, info.language or "en"


async def transcribe_local(audio_path: str) -> tuple[str, str]:
    try:
        transcript, language = await run_in_threadpool(_transcribe_sync, audio_path)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Could not transcribe this recording") from exc
    if not transcript:
        raise HTTPException(status_code=422, detail="No speech was recognized")
    return transcript[:1200], language
