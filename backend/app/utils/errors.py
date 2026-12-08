class ExternalServiceError(RuntimeError):
    """Raised when a third-party service (LLM, Whisper, ElevenLabs) is unavailable."""

    def __init__(self, message: str, status_code: int = 503) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
