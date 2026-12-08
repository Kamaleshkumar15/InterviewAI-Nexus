"""Speech-to-text through the OpenAI Whisper API."""

from __future__ import annotations

import logging

import httpx

from app.core.config import settings
from app.utils.errors import ExternalServiceError

logger = logging.getLogger(__name__)


async def transcribe_audio(audio_bytes: bytes, filename: str, content_type: str | None) -> dict:
    """Send audio to Whisper and return the transcript and metadata."""
    if not audio_bytes:
        raise ExternalServiceError("The uploaded audio file is empty", status_code=400)
    if not settings.OPENAI_API_KEY:
        raise ExternalServiceError(
            "Speech-to-text is not configured. Set OPENAI_API_KEY to enable Whisper transcription.",
            status_code=503,
        )

    max_bytes = settings.MAX_AUDIO_MB * 1024 * 1024
    if len(audio_bytes) > max_bytes:
        raise ExternalServiceError(
            f"Audio file exceeds the {settings.MAX_AUDIO_MB} MB limit", status_code=413
        )

    files = {"file": (filename or "audio.webm", audio_bytes, content_type or "application/octet-stream")}
    data = {"model": settings.WHISPER_MODEL, "response_format": "verbose_json"}

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{settings.OPENAI_BASE_URL.rstrip('/')}/audio/transcriptions",
                headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                files=files,
                data=data,
            )
            if response.status_code >= 400:
                logger.warning("Whisper error %s: %s", response.status_code, response.text[:300])
                raise ExternalServiceError("Speech-to-text service rejected the audio file")
            payload = response.json()
    except httpx.HTTPError as exc:
        logger.warning("Whisper request failed: %s", exc)
        raise ExternalServiceError("Speech-to-text service is currently unavailable") from exc
    except ValueError as exc:
        raise ExternalServiceError("Speech-to-text service returned an invalid response") from exc

    transcript = payload.get("text", "") if isinstance(payload, dict) else ""
    return {
        "transcript": transcript.strip(),
        "language": payload.get("language") if isinstance(payload, dict) else None,
        "duration_seconds": payload.get("duration") if isinstance(payload, dict) else None,
        "provider": f"openai:{settings.WHISPER_MODEL}",
        "simulated": False,
    }
