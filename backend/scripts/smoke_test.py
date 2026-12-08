"""End-to-end smoke test against a running InterviewAI server.

Usage:
    python scripts/smoke_test.py [base_url]
"""

import json
import sys
import uuid

import httpx

BASE_URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000").rstrip("/")
EMAIL = f"smoke_{uuid.uuid4().hex[:8]}@example.com"
PASSWORD = "secret123"


def show(label: str, value) -> None:
    print(f"  {label}: {json.dumps(value, default=str)[:300]}")


def check(condition: bool, label: str) -> None:
    if not condition:
        raise SystemExit(f"FAILED: {label}")
    print(f"  OK  {label}")


def main() -> None:
    with httpx.Client(base_url=BASE_URL, timeout=30) as client:
        print("1. Health")
        health = client.get("/health")
        check(health.status_code == 200, "GET /health")
        show("body", health.json())

        print("2. Register + login")
        registered = client.post(
            "/api/auth/register",
            json={"full_name": "Smoke Tester", "email": EMAIL, "password": PASSWORD},
        )
        check(registered.status_code == 201, "POST /api/auth/register")
        token = registered.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        login = client.post("/api/auth/login", json={"email": EMAIL, "password": PASSWORD})
        check(login.status_code == 200, "POST /api/auth/login")
        me = client.get("/api/auth/me", headers=headers)
        check(me.status_code == 200, "GET /api/auth/me")

        print("3. Profile")
        profile = client.put(
            "/api/profile",
            headers=headers,
            json={"current_role": "Frontend Developer", "skills": ["React", "SQL"], "years_experience": 2},
        )
        check(profile.status_code == 200, "PUT /api/profile")
        check(profile.json()["skills"] == ["React", "SQL"], "skills persisted")

        print("4. Interview lifecycle")
        created = client.post(
            "/api/interviews",
            headers=headers,
            json={
                "job_role": "Frontend Developer",
                "interview_type": "technical",
                "difficulty": "Intermediate",
                "experience_level": "1-2 Years",
                "duration_minutes": 20,
                "total_questions": 5,
                "language": "English",
            },
        )
        check(created.status_code == 201, "POST /api/interviews")
        interview = created.json()
        show("questions", len(interview["questions"]))

        started = client.post(f"/api/interviews/{interview['id']}/start", headers=headers)
        check(started.status_code == 200 and started.json()["status"] == "in_progress", "start interview")

        first = started.json()["questions"][0]
        answer = (
            "First I reproduced the issue and checked the logs. I profiled the render path, split the list "
            "component and memoised the rows. As a result the page went from 900ms to 120ms. The trade-off "
            "was extra caching complexity, which I documented."
        )
        evaluated = client.post(
            "/api/ai/evaluate-answer",
            headers=headers,
            json={"interview_id": interview["id"], "question_id": first["id"], "answer_text": answer},
        )
        check(evaluated.status_code == 200, "POST /api/ai/evaluate-answer")
        show("scores", evaluated.json())

        follow_up = client.post(
            "/api/ai/follow-up-question",
            headers=headers,
            json={"interview_id": interview["id"], "question_id": first["id"], "answer_text": answer},
        )
        check(follow_up.status_code == 200 and follow_up.json()["is_follow_up"], "POST /api/ai/follow-up-question")

        generated = client.post(
            "/api/ai/generate-question",
            headers=headers,
            json={"interview_id": interview["id"]},
        )
        check(generated.status_code == 200, "POST /api/ai/generate-question")

        ended = client.post(f"/api/interviews/{interview['id']}/end", headers=headers)
        check(ended.status_code == 200 and ended.json()["status"] == "completed", "end interview")

        result = client.get(f"/api/results/{interview['id']}", headers=headers)
        check(result.status_code == 200 and result.json()["overall_score"] > 0, "GET /api/results/{id}")
        show("report", {
            "overall": result.json()["overall_score"],
            "strengths": len(result.json()["strengths"]),
            "question_feedback": len(result.json()["question_feedback"]),
        })

        print("5. History + analytics")
        listed = client.get("/api/interviews", headers=headers, params={"status": "completed"})
        check(listed.status_code == 200 and listed.json()["total"] >= 1, "GET /api/interviews?status=completed")

        dashboard = client.get("/api/analytics/dashboard", headers=headers)
        check(dashboard.status_code == 200 and dashboard.json()["average_score"] > 0, "GET /api/analytics/dashboard")
        performance = client.get("/api/analytics/performance", headers=headers)
        check(performance.status_code == 200, "GET /api/analytics/performance")

        print("6. Voice config guard")
        voice = client.post("/api/voice/generate", headers=headers, json={"text": "Hello"})
        check(voice.status_code in (200, 503), "POST /api/voice/generate (200 live / 503 unconfigured)")
        show("voice status", voice.status_code)

        print("7. Swagger + CORS")
        docs = client.get("/openapi.json")
        check(docs.status_code == 200, "GET /openapi.json")
        paths = sorted(docs.json()["paths"].keys())
        print(f"  {len(paths)} documented paths")
        preflight = client.options(
            "/api/interviews",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        check(
            preflight.status_code in (200, 204)
            and preflight.headers.get("access-control-allow-origin") == "http://localhost:5173",
            "CORS preflight for React dev server",
        )

    print("\nAll smoke checks passed.")


if __name__ == "__main__":
    main()
