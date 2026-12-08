"""ElevenLabs Conversational AI — the spoken interview agent ("Alex")."""

from __future__ import annotations

import logging

import httpx

from app.core.config import settings
from app.utils.errors import ExternalServiceError

logger = logging.getLogger(__name__)

CONVAI_BASE = "https://api.elevenlabs.io/v1"
SESSION_TTL_SECONDS = 900

AUTH_HINT = (
    "ELEVENLABS_API_KEY must be the ElevenLabs secret API key that starts with 'sk_'. "
    "An API key ID is not accepted as an API key."
)


def _looks_like_authentication_error(response: httpx.Response) -> bool:
    """True when ElevenLabs refused the request because of the credential."""
    if response.status_code in (401, 403):
        return True
    try:
        payload = response.json()
    except ValueError:
        return False

    detail = payload.get("detail") if isinstance(payload, dict) else None
    code = detail.get("code", "") if isinstance(detail, dict) else ""
    error_type = detail.get("type", "") if isinstance(detail, dict) else ""
    return "invalid_api_key" in str(code) or "authentication" in str(error_type).lower()


async def create_agent_session() -> dict:
    """Return a short-lived signed URL the browser uses to join the voice agent."""
    if not settings.ELEVENLABS_API_KEY:
        raise ExternalServiceError(
            f"The voice agent is not configured. Set ELEVENLABS_API_KEY to enable live voice interviews. {AUTH_HINT}",
            status_code=503,
        )
    if not settings.ELEVENLABS_API_KEY.startswith("sk_"):
        logger.warning("ELEVENLABS_API_KEY does not look like a secret key (missing 'sk_' prefix)")
        raise ExternalServiceError(
            "The voice agent credential is invalid. "
            "The configured ELEVENLABS_API_KEY is not an ElevenLabs secret key. "
            f"{AUTH_HINT}",
            status_code=503,
        )
    if not settings.ELEVENLABS_AGENT_ID:
        raise ExternalServiceError(
            "The voice agent is not configured. Set ELEVENLABS_AGENT_ID to enable live voice interviews.",
            status_code=503,
        )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                f"{CONVAI_BASE}/convai/conversation/get-signed-url",
                headers={"xi-api-key": settings.ELEVENLABS_API_KEY},
                params={"agent_id": settings.ELEVENLABS_AGENT_ID},
            )
    except httpx.HTTPError as exc:
        logger.warning("ElevenLabs signed URL request failed: %s", exc)
        raise ExternalServiceError("Voice agent service is currently unavailable") from exc

    if response.status_code >= 400:
        logger.warning(
            "ElevenLabs signed URL error %s: %s", response.status_code, response.text[:300]
        )
        if _looks_like_authentication_error(response):
            raise ExternalServiceError(
                "ElevenLabs rejected the voice agent credential. "
                "The configured ELEVENLABS_API_KEY is not a valid secret key. "
                f"{AUTH_HINT}",
                status_code=503,
            )
        raise ExternalServiceError(
            f"Voice agent service rejected the session request (ElevenLabs HTTP {response.status_code})."
        )

    payload = response.json() if response.content else {}
    signed_url = payload.get("signed_url")
    if not signed_url:
        logger.warning("ElevenLabs signed URL response had no signed_url: %s", str(payload)[:300])
        raise ExternalServiceError("Voice agent service did not return a session URL")

    return {
        "agent_id": settings.ELEVENLABS_AGENT_ID,
        "signed_url": signed_url,
        "provider": "elevenlabs",
        "connection_type": "websocket",
        "expires_in_seconds": SESSION_TTL_SECONDS,
    }
