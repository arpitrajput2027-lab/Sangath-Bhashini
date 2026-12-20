"""BHASHINI Dhruva ASR/TTS adapter with per-language ULCA pipeline discovery."""

import base64
import logging
import struct
from typing import Literal

import httpx
from fastapi import HTTPException

from app.core.config import get_settings

logger = logging.getLogger("sangath.bhashini")

_discovered_services: dict[tuple[str, str], str] = {}
_discovered_callback_url: str | None = None
_discovered_inference_key: str | None = None


def _matches_language_hint(service_id: str, language: str) -> bool:
    """Avoid sending Hindi speech to an English-only model (or vice versa)."""
    lowered = service_id.lower()
    if language == "hi":
        if "-en-" in lowered or lowered.endswith("-en"):
            return False
        return True
    if language == "en":
        if "-hi-" in lowered or "indo_aryan" in lowered:
            return False
        return True
    return True


def _wav_sample_rate(audio: bytes, fallback: int = 16000) -> int:
    if len(audio) >= 28 and audio[:4] == b"RIFF" and audio[8:12] == b"WAVE":
        rate = struct.unpack_from("<I", audio, 24)[0]
        if 8000 <= rate <= 96000:
            return rate
    return fallback


async def _discover_pipeline_service(
    task_type: Literal["asr", "tts"],
    language: str,
) -> tuple[str | None, str | None, str | None]:
    """Query BHASHINI ULCA getModelsPipeline for the matching language serviceId."""
    global _discovered_callback_url, _discovered_inference_key

    cached = _discovered_services.get((task_type, language))
    if cached:
        return cached, _discovered_callback_url, _discovered_inference_key

    settings = get_settings()
    if not (settings.bhashini_user_id and settings.bhashini_udyat_key and settings.bhashini_pipeline_id):
        return None, None, None

    payload = {
        "pipelineTasks": [
            {"taskType": task_type, "config": {"language": {"sourceLanguage": language}}}
        ],
        "pipelineRequestConfig": {"pipelineId": settings.bhashini_pipeline_id},
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=10.0)) as client:
            response = await client.post(
                settings.bhashini_ulca_pipeline_url,
                headers={
                    "userID": settings.bhashini_user_id,
                    "ulcaApiKey": settings.bhashini_udyat_key,
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("ULCA service discovery failed for %s/%s: %s", task_type, language, type(exc).__name__)
        return None, None, None

    endpoint = data.get("pipelineInferenceAPIEndPoint") or {}
    callback_url = endpoint.get("callbackUrl")
    inference_key = (endpoint.get("inferenceApiKey") or {}).get("value")
    if isinstance(callback_url, str) and callback_url:
        _discovered_callback_url = callback_url
    if isinstance(inference_key, str) and inference_key:
        _discovered_inference_key = inference_key

    for task in data.get("pipelineResponseConfig", []):
        if task.get("taskType", "").lower() != task_type:
            continue
        configs = task.get("config") or []
        if configs and isinstance(configs[0].get("serviceId"), str):
            service_id = configs[0]["serviceId"]
            _discovered_services[(task_type, language)] = service_id
            logger.info("Discovered BHASHINI %s/%s serviceId=%s", task_type, language, service_id)
            return service_id, _discovered_callback_url, _discovered_inference_key

    return None, _discovered_callback_url, _discovered_inference_key


async def _resolve_asr_target(language: str) -> tuple[str, str, str]:
    settings = get_settings()
    explicit = settings.bhashini_asr_hi_service_id if language == "hi" else settings.bhashini_asr_en_service_id
    if not explicit and settings.bhashini_asr_service_id and _matches_language_hint(settings.bhashini_asr_service_id, language):
        explicit = settings.bhashini_asr_service_id

    if explicit:
        if settings.bhashini_inference_key:
            return explicit, settings.bhashini_pipeline_url, settings.bhashini_inference_key

    discovered_id, callback_url, inference_key = await _discover_pipeline_service("asr", language)
    service_id = explicit or discovered_id
    url = callback_url or settings.bhashini_pipeline_url
    key = settings.bhashini_inference_key or inference_key
    if not service_id or not key:
        raise HTTPException(503, f"BHASHINI ASR is not configured for language '{language}'")
    return service_id, url, key


async def _resolve_tts_target(language: str) -> tuple[str, str, str]:
    settings = get_settings()
    explicit = (
        (settings.bhashini_tts_hi_service_id or settings.bhashini_tts_service_id)
        if language == "hi"
        else settings.bhashini_tts_en_service_id
    )
    if explicit and not _matches_language_hint(explicit, language):
        explicit = None

    if explicit and settings.bhashini_inference_key:
        return explicit, settings.bhashini_pipeline_url, settings.bhashini_inference_key

    discovered_id, callback_url, inference_key = await _discover_pipeline_service("tts", language)
    service_id = explicit or discovered_id
    url = callback_url or settings.bhashini_pipeline_url
    key = settings.bhashini_inference_key or inference_key
    if not service_id or not key:
        raise HTTPException(503, f"BHASHINI TTS is not configured for language '{language}'")
    return service_id, url, key


async def transcribe_bhashini(audio: bytes, *, language: str, audio_format: str) -> str:
    service_id, pipeline_url, inference_key = await _resolve_asr_target(language)
    sampling_rate = _wav_sample_rate(audio) if audio_format.lower() == "wav" else 16000

    payload = {
        "pipelineTasks": [{
            "taskType": "asr",
            "config": {
                "serviceId": service_id,
                "language": {"sourceLanguage": language},
                "audioFormat": audio_format.lower(),
                "samplingRate": sampling_rate,
            },
        }],
        "inputData": {"audio": [{"audioContent": base64.b64encode(audio).decode("ascii")}]},
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            response = await client.post(
                pipeline_url,
                headers={"Authorization": inference_key, "Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        logger.warning("BHASHINI ASR HTTP error: status=%s service=%s", exc.response.status_code, service_id)
        if exc.response.status_code in (401, 403):
            raise HTTPException(503, "BHASHINI credentials or service access are unavailable") from exc
        raise HTTPException(502, "BHASHINI could not transcribe this recording") from exc
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("BHASHINI ASR transport error: %s", type(exc).__name__)
        raise HTTPException(502, "Could not reach BHASHINI ASR") from exc

    for task in data.get("pipelineResponse", []):
        if task.get("taskType", "asr").lower() != "asr":
            continue
        for item in task.get("output", []):
            transcript = item.get("source") or item.get("transcript") or item.get("text")
            if isinstance(transcript, str) and transcript.strip():
                return transcript.strip()
    raise HTTPException(502, "BHASHINI returned no transcript")


async def synthesize_bhashini(text: str, *, language: str) -> bytes:
    service_id, pipeline_url, inference_key = await _resolve_tts_target(language)
    script_code = "Deva" if language == "hi" else "Latn"

    payload = {
        "pipelineTasks": [{
            "taskType": "tts",
            "config": {
                "serviceId": service_id,
                "language": {"sourceLanguage": language, "sourceScriptCode": script_code},
                "gender": "female",
                "samplingRate": 22050,
            },
        }],
        "inputData": {"input": [{"source": text}]},
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
            response = await client.post(
                pipeline_url,
                headers={"Authorization": inference_key, "Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        logger.warning("BHASHINI TTS HTTP error: status=%s service=%s", exc.response.status_code, service_id)
        if exc.response.status_code in (401, 403):
            raise HTTPException(503, "BHASHINI credentials or service access are unavailable") from exc
        raise HTTPException(502, "BHASHINI could not synthesize this reply") from exc
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("BHASHINI TTS transport error: %s", type(exc).__name__)
        raise HTTPException(502, "Could not reach BHASHINI TTS") from exc

    for task in data.get("pipelineResponse", []):
        if task.get("taskType", "tts").lower() != "tts":
            continue
        audio_items = task.get("audio") or []
        if not audio_items:
            outputs = task.get("output") or []
            audio_items = outputs[0].get("audio", []) if outputs else []
        if audio_items and isinstance(audio_items[0].get("audioContent"), str):
            try:
                return base64.b64decode(audio_items[0]["audioContent"], validate=True)
            except ValueError as exc:
                raise HTTPException(502, "BHASHINI returned invalid audio") from exc
    raise HTTPException(502, "BHASHINI returned no speech audio")
