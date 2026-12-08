"""Text-to-speech through ElevenLabs."""

from __future__ import annotations

import logging

import httpx

from app.core.config import settings
from app.utils.errors import ExternalServiceError

logger = logging.getLogger(__name__)

ELEVENLABS_BASE = "https://api.elevenlabs.io/v1"


async def synthesize_speech(text: str, voice_id: str | None = None) -> tuple[bytes, str]:
    """Return (audio_bytes, media_type) for the given text."""
    if not text.strip():
        raise ExternalServiceError("Text is required to generate speech", status_code=400)
    if not settings.ELEVENLABS_API_KEY:
        raise ExternalServiceError(
            "Text-to-speech is not configured. Set ELEVENLABS_API_KEY to enable voice generation.",
            status_code=503,
        )

    selected_voice = (voice_id or settings.ELEVENLABS_VOICE_ID).strip()
    url = f"{ELEVENLABS_BASE}/text-to-speech/{selected_voice}"

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                url,
                headers={
                    "xi-api-key": settings.ELEVENLABS_API_KEY,
                    "Accept": "audio/mpeg",
                    "Content-Type": "application/json",
                },
                json={
                    "text": text[:2000],
                    "model_id": settings.ELEVENLABS_MODEL_ID,
                    "voice_settings": {"stability": 0.5, "similarity_boost": 0.75},
                },
            )
            if response.status_code >= 400:
                logger.warning("ElevenLabs error %s: %s", response.status_code, response.text[:300])
                raise ExternalServiceError("Voice generation service rejected the request")
            audio = response.content
    except httpx.HTTPError as exc:
        logger.warning("ElevenLabs request failed: %s", exc)
        raise ExternalServiceError("Voice generation service is currently unavailable") from exc

    if not audio:
        raise ExternalServiceError("Voice generation returned no audio")
    return audio, "audio/mpeg"
