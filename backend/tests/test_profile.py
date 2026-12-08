def test_profile_created_with_account(client, auth):
    response = client.get("/api/profile", headers=auth["headers"])
    assert response.status_code == 200
    body = response.json()
    assert body["user"]["email"] == auth["user"]["email"]
    assert body["skills"] == []


def test_update_profile(client, auth):
    response = client.put(
        "/api/profile",
        headers=auth["headers"],
        json={
            "full_name": "Jordan Ellis",
            "phone": "+91 98765 43210",
            "education": "B.E. Computer Science",
            "current_role": "Frontend Developer",
            "experience_level": "1-2 Years",
            "years_experience": 2,
            "skills": ["React", "react", "Node.js", "  SQL  "],
        },
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["user"]["full_name"] == "Jordan Ellis"
    assert body["skills"] == ["React", "Node.js", "SQL"]
    assert body["education"] == "B.E. Computer Science"

    me = client.get("/api/auth/me", headers=auth["headers"]).json()
    assert me["full_name"] == "Jordan Ellis"


def test_update_profile_validation(client, auth):
    response = client.put("/api/profile", headers=auth["headers"], json={"years_experience": 99})
    assert response.status_code == 422
