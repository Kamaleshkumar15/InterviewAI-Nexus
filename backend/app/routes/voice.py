from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status

from app.core.config import settings
from app.models.user import User
from app.schemas.voice import AgentSessionResponse, GenerateVoiceRequest, TranscribeResponse
from app.services.convai_service import create_agent_session
from app.services.speech_service import transcribe_audio
from app.services.voice_service import synthesize_speech
from app.utils.deps import get_current_user
from app.utils.errors import ExternalServiceError

router = APIRouter(prefix="/voice", tags=["Voice"])

ALLOWED_AUDIO_TYPES = {
    "audio/webm",
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/ogg",
    "video/webm",
}


@router.get(
    "/agent/session",
    response_model=AgentSessionResponse,
    summary="Signed URL for the live voice interview agent",
)
async def agent_session(current_user: User = Depends(get_current_user)) -> dict:
    """Exchange the server-side ElevenLabs key for a short-lived session URL.

    The browser joins the spoken interview with this URL so the API key is never
    exposed to the client.
    """
    try:
        return await create_agent_session()
    except ExternalServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> dict:
    base_content_type = (
        file.content_type.split(";", 1)[0].strip().lower()
        if file.content_type
        else None
    )
    if base_content_type and base_content_type not in ALLOWED_AUDIO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported audio type '{file.content_type}'",
        )

    audio = await file.read()
    max_bytes = settings.MAX_AUDIO_MB * 1024 * 1024
    if len(audio) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Audio file exceeds the {settings.MAX_AUDIO_MB} MB limit",
        )

    try:
        result = await transcribe_audio(audio, file.filename or "answer.webm", base_content_type)
    except ExternalServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return result


@router.post("/generate")
async def generate_voice(
    payload: GenerateVoiceRequest,
    current_user: User = Depends(get_current_user),
) -> Response:
    try:
        audio, media_type = await synthesize_speech(payload.text, payload.voice_id)
    except ExternalServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return Response(
        content=audio,
        media_type=media_type,
        headers={"Cache-Control": "no-store", "X-Voice-Provider": "elevenlabs"},
    )
