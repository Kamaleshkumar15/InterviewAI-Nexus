from tests.conftest import register_user


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_register_and_me(client):
    data, headers = register_user(client)
    assert data["token_type"] == "bearer"
    assert data["user"]["email"].startswith("user_")

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["id"] == data["user"]["id"]
    assert "hashed_password" not in me.json()


def test_login_success_and_failure(client):
    data, _ = register_user(client)
    email = data["user"]["email"]

    ok = client.post("/api/auth/login", json={"email": email, "password": "secret123"})
    assert ok.status_code == 200
    assert ok.json()["access_token"]

    wrong = client.post("/api/auth/login", json={"email": email, "password": "not-the-password"})
    assert wrong.status_code == 401

    missing = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "secret123"})
    assert missing.status_code == 401


def test_duplicate_registration(client):
    data, _ = register_user(client)
    response = client.post(
        "/api/auth/register",
        json={"full_name": "Someone Else", "email": data["user"]["email"], "password": "secret123"},
    )
    assert response.status_code == 409


def test_protected_route_requires_token(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/interviews").status_code == 401


def test_validation_errors_are_structured(client):
    response = client.post(
        "/api/auth/register",
        json={"full_name": "A", "email": "not-an-email", "password": "123"},
    )
    assert response.status_code == 422
    payload = response.json()
    assert payload["detail"] == "Validation failed"
    assert isinstance(payload["errors"], list)


def test_change_password(client):
    data, headers = register_user(client)
    email = data["user"]["email"]

    wrong = client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": "wrong", "new_password": "newsecret123"},
    )
    assert wrong.status_code == 400

    ok = client.post(
        "/api/auth/change-password",
        headers=headers,
        json={"current_password": "secret123", "new_password": "newsecret123"},
    )
    assert ok.status_code == 200

    relogin = client.post("/api/auth/login", json={"email": email, "password": "newsecret123"})
    assert relogin.status_code == 200
