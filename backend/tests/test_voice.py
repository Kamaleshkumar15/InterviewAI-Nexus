def test_transcribe_without_api_key_returns_503(client, auth):
    response = client.post(
        "/api/voice/transcribe",
        headers=auth["headers"],
        files={"file": ("answer.webm", b"fake-audio-bytes", "audio/webm")},
    )
    assert response.status_code == 503
    assert "OPENAI_API_KEY" in response.json()["detail"]


def test_transcribe_accepts_codec_parameter_in_content_type(client, auth):
    response = client.post(
        "/api/voice/transcribe",
        headers=auth["headers"],
        files={"file": ("answer.webm", b"fake-audio-bytes", "audio/webm;codecs=opus")},
    )
    assert response.status_code == 503
    assert "OPENAI_API_KEY" in response.json()["detail"]


def test_transcribe_rejects_unsupported_type(client, auth):
    response = client.post(
        "/api/voice/transcribe",
        headers=auth["headers"],
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert response.status_code == 415


def test_generate_voice_without_api_key_returns_503(client, auth):
    response = client.post(
        "/api/voice/generate",
        headers=auth["headers"],
        json={"text": "Tell me about your last project."},
    )
    assert response.status_code == 503
    assert "ELEVENLABS_API_KEY" in response.json()["detail"]


def test_voice_requires_authentication(client):
    response = client.post("/api/voice/generate", json={"text": "hello"})
    assert response.status_code == 401


def test_agent_session_without_api_key_returns_503(client, auth):
    response = client.get("/api/voice/agent/session", headers=auth["headers"])
    assert response.status_code == 503
    assert "ELEVENLABS_API_KEY" in response.json()["detail"]


def test_agent_session_requires_authentication(client):
    response = client.get("/api/voice/agent/session")
    assert response.status_code == 401


def test_agent_session_with_key_id_explains_secret_key_requirement(client, auth, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "ELEVENLABS_API_KEY", "0a2b3432deadbeef" * 4)
    monkeypatch.setattr(settings, "ELEVENLABS_AGENT_ID", "agent_test")

    response = client.get("/api/voice/agent/session", headers=auth["headers"])
    assert response.status_code == 503
    detail = response.json()["detail"]
    assert "ELEVENLABS_API_KEY" in detail
    assert "sk_" in detail


def test_agent_session_maps_provider_auth_error_to_key_hint(client, auth, monkeypatch):
    import httpx

    from app.core.config import settings
    from app.services import convai_service

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc_info) -> None:
            return None

        async def get(self, *args, **kwargs) -> httpx.Response:
            return httpx.Response(
                400,
                json={
                    "detail": {
                        "type": "authentication_error",
                        "code": "invalid_api_key",
                        "message": "API key ID used as API key",
                    }
                },
            )

    monkeypatch.setattr(settings, "ELEVENLABS_API_KEY", "sk_not-a-real-key")
    monkeypatch.setattr(settings, "ELEVENLABS_AGENT_ID", "agent_test")
    monkeypatch.setattr(convai_service.httpx, "AsyncClient", FakeAsyncClient)

    response = client.get("/api/voice/agent/session", headers=auth["headers"])
    assert response.status_code == 503
    detail = response.json()["detail"]
    assert "rejected" in detail.lower()
    assert "sk_" in detail


def test_agent_session_reports_provider_failure_code(client, auth, monkeypatch):
    import httpx

    from app.core.config import settings
    from app.services import convai_service

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs) -> None:
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc_info) -> None:
            return None

        async def get(self, *args, **kwargs) -> httpx.Response:
            return httpx.Response(500, json={"detail": {"message": "boom"}})

    monkeypatch.setattr(settings, "ELEVENLABS_API_KEY", "sk_not-a-real-key")
    monkeypatch.setattr(settings, "ELEVENLABS_AGENT_ID", "agent_test")
    monkeypatch.setattr(convai_service.httpx, "AsyncClient", FakeAsyncClient)

    response = client.get("/api/voice/agent/session", headers=auth["headers"])
    assert response.status_code == 503
    assert "500" in response.json()["detail"]
