"""BHASHINI Dhruva ASR adapter using server-side credentials."""

import base64

import httpx
from fastapi import HTTPException

from app.core.config import get_settings


async def transcribe_bhashini(audio: bytes, *, language: str, audio_format: str) -> str:
    settings = get_settings()
    if not settings.bhashini_inference_key or not settings.bhashini_asr_service_id:
        raise HTTPException(503, "BHASHINI ASR is not configured on the backend")

    payload = {
        "pipelineTasks": [{
            "taskType": "asr",
            "config": {
                "serviceId": settings.bhashini_asr_service_id,
                "language": {"sourceLanguage": language},
                "audioFormat": audio_format.lower(),
                "samplingRate": 16000,
            },
        }],
        "inputData": {"audio": [{"audioContent": base64.b64encode(audio).decode("ascii")}]},
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            response = await client.post(
                settings.bhashini_pipeline_url,
                headers={"Authorization": settings.bhashini_inference_key, "Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code in (401, 403):
            raise HTTPException(503, "BHASHINI credentials or service access are unavailable") from exc
        raise HTTPException(502, "BHASHINI could not transcribe this recording") from exc
    except (httpx.HTTPError, ValueError) as exc:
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
    settings = get_settings()
    service_id = settings.bhashini_tts_service_id if language == "hi" else settings.bhashini_tts_en_service_id
    if not settings.bhashini_inference_key or not service_id:
        raise HTTPException(503, "BHASHINI TTS is not configured for this language")

    payload = {
        "pipelineTasks": [{
            "taskType": "tts",
            "config": {
                "serviceId": service_id,
                "language": {"sourceLanguage": language},
                "gender": "female",
                "samplingRate": 22050,
            },
        }],
        "inputData": {"input": [{"source": text}]},
    }
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
            response = await client.post(
                settings.bhashini_pipeline_url,
                headers={"Authorization": settings.bhashini_inference_key, "Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code in (401, 403):
            raise HTTPException(503, "BHASHINI credentials or service access are unavailable") from exc
        raise HTTPException(502, "BHASHINI could not synthesize this reply") from exc
    except (httpx.HTTPError, ValueError) as exc:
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
