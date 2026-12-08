import os
import uuid

os.environ["DATABASE_URL"] = "sqlite:///./test_interviewai.db"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-not-for-production"
os.environ["LLM_PROVIDER"] = "mock"
os.environ["AUTO_CREATE_TABLES"] = "true"
os.environ["OPENAI_API_KEY"] = ""
os.environ["ELEVENLABS_API_KEY"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.database.base import Base  # noqa: E402
from app.database.connection import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


def register_user(client: TestClient, email: str | None = None) -> tuple[dict, dict]:
    address = email or f"user_{uuid.uuid4().hex[:10]}@example.com"
    response = client.post(
        "/api/auth/register",
        json={"full_name": "Test Candidate", "email": address, "password": "secret123"},
    )
    assert response.status_code == 201, response.text
    data = response.json()
    headers = {"Authorization": f"Bearer {data['access_token']}"}
    return data, headers


@pytest.fixture()
def auth(client):
    data, headers = register_user(client)
    return {"user": data["user"], "headers": headers, "token": data["access_token"]}


@pytest.fixture()
def interview(auth, client):
    response = client.post(
        "/api/interviews",
        json={
            "job_role": "Frontend Developer",
            "interview_type": "technical",
            "difficulty": "Intermediate",
            "experience_level": "1-2 Years",
            "duration_minutes": 20,
            "total_questions": 5,
            "language": "English",
        },
        headers=auth["headers"],
    )
    assert response.status_code == 201, response.text
    data = response.json()
    started = client.post(f"/api/interviews/{data['id']}/start", headers=auth["headers"])
    assert started.status_code == 200, started.text
    return started.json()
