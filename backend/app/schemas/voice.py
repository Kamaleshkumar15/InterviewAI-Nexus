from pydantic import BaseModel, Field


class TranscribeResponse(BaseModel):
    transcript: str
    language: str | None = None
    duration_seconds: float | None = None
    provider: str
    simulated: bool = False


class GenerateVoiceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    voice_id: str | None = None


class AgentSessionResponse(BaseModel):
    agent_id: str
    signed_url: str
    provider: str = "elevenlabs"
    connection_type: str = "websocket"
    expires_in_seconds: int = 900
