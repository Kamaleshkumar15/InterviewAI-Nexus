from tests.conftest import register_user

GOOD_ANSWER = (
    "First I reproduced the issue and checked the logs. I then profiled the page and found that an "
    "expensive list re-rendered on every keystroke. I split the components, memoised the list and moved "
    "filtering to the server. As a result the interaction dropped from 900ms to 120ms and we shipped the "
    "fix the next day. The trade-off was extra cache invalidation work, which I documented for the team."
)


def test_create_interview_seeds_questions(client, auth):
    response = client.post(
        "/api/interviews",
        headers=auth["headers"],
        json={
            "job_role": "Backend Developer",
            "interview_type": "technical",
            "difficulty": "advanced",
            "experience_level": "3-5 Years",
            "duration_minutes": 30,
            "total_questions": 5,
            "language": "English",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == "pending"
    assert body["job_role"] == "Backend Developer"
    assert len(body["questions"]) == 5
    assert "expected_concepts" not in body["questions"][0]
    assert body["answered_questions"] == 0


def test_create_interview_validation(client, auth):
    response = client.post(
        "/api/interviews",
        headers=auth["headers"],
        json={"job_role": "Frontend Developer", "duration_minutes": 2, "total_questions": 0},
    )
    assert response.status_code == 422


def test_start_and_get_interview(client, auth, interview):
    assert interview["status"] == "in_progress"
    assert interview["started_at"] is not None

    detail = client.get(f"/api/interviews/{interview['id']}", headers=auth["headers"])
    assert detail.status_code == 200
    assert len(detail.json()["questions"]) >= 5


def test_generate_question(client, auth, interview):
    response = client.post(
        "/api/ai/generate-question",
        headers=auth["headers"],
        json={"interview_id": interview["id"], "category": "technical"},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["interview_id"] == interview["id"]
    assert body["text"]
    assert body["is_follow_up"] is False


def test_evaluate_answer_and_follow_up(client, auth, interview):
    question = interview["questions"][0]
    evaluation = client.post(
        "/api/ai/evaluate-answer",
        headers=auth["headers"],
        json={
            "interview_id": interview["id"],
            "question_id": question["id"],
            "answer_text": GOOD_ANSWER,
        },
    )
    assert evaluation.status_code == 200, evaluation.text
    body = evaluation.json()
    for key in ("relevance_score", "technical_score", "communication_score", "problem_solving_score", "overall_score"):
        assert 0 <= body[key] <= 100
    assert body["feedback"]
    assert body["evaluation_source"] in {"heuristic", "llm"}

    follow_up = client.post(
        "/api/ai/follow-up-question",
        headers=auth["headers"],
        json={
            "interview_id": interview["id"],
            "question_id": question["id"],
            "answer_text": GOOD_ANSWER,
        },
    )
    assert follow_up.status_code == 200, follow_up.text
    assert follow_up.json()["is_follow_up"] is True
    assert follow_up.json()["text"]


def test_scores_reflect_answer_quality(client, auth, interview):
    question = interview["questions"][0]
    strong = client.post(
        "/api/ai/evaluate-answer",
        headers=auth["headers"],
        json={"interview_id": interview["id"], "question_id": question["id"], "answer_text": GOOD_ANSWER},
    ).json()

    second_question = interview["questions"][1]
    weak = client.post(
        "/api/ai/evaluate-answer",
        headers=auth["headers"],
        json={"interview_id": interview["id"], "question_id": second_question["id"], "answer_text": "No idea."},
    ).json()

    assert strong["overall_score"] > weak["overall_score"]


def test_end_interview_and_result(client, auth, interview):
    client.post(
        "/api/ai/evaluate-answer",
        headers=auth["headers"],
        json={
            "interview_id": interview["id"],
            "question_id": interview["questions"][0]["id"],
            "answer_text": GOOD_ANSWER,
        },
    )

    end = client.post(f"/api/interviews/{interview['id']}/end", headers=auth["headers"])
    assert end.status_code == 200, end.text
    body = end.json()
    assert body["status"] == "completed"
    assert body["result"]["overall_score"] > 0

    result = client.get(f"/api/results/{interview['id']}", headers=auth["headers"])
    assert result.status_code == 200, result.text
    report = result.json()
    assert report["overall_score"] > 0
    assert report["question_feedback"]
    assert report["strengths"]
    assert report["learning_topics"]


def test_cannot_end_without_answers(client, auth):
    created = client.post(
        "/api/interviews",
        headers=auth["headers"],
        json={"job_role": "Data Analyst", "interview_type": "hr", "total_questions": 3},
    ).json()
    client.post(f"/api/interviews/{created['id']}/start", headers=auth["headers"])

    response = client.post(f"/api/interviews/{created['id']}/end", headers=auth["headers"])
    assert response.status_code == 400
    assert "answer" in response.json()["detail"].lower()


def test_results_unavailable_until_completed(client, auth, interview):
    response = client.get(f"/api/results/{interview['id']}", headers=auth["headers"])
    assert response.status_code == 404


def test_interview_list_filters_and_search(client, auth, interview):
    listed = client.get("/api/interviews", headers=auth["headers"])
    assert listed.status_code == 200
    assert listed.json()["total"] >= 1

    filtered = client.get(
        "/api/interviews",
        headers=auth["headers"],
        params={"status": "in_progress", "interview_type": "technical"},
    )
    assert filtered.status_code == 200
    assert all(item["status"] == "in_progress" for item in filtered.json()["items"])

    searched = client.get("/api/interviews", headers=auth["headers"], params={"search": "Backend"})
    assert searched.status_code == 200
    assert all("Backend" in item["job_role"] for item in searched.json()["items"])


def test_interview_ownership_and_delete(client, auth, interview):
    _, other_headers = register_user(client)

    assert client.get(f"/api/interviews/{interview['id']}", headers=other_headers).status_code == 404
    assert client.post(f"/api/interviews/{interview['id']}/start", headers=other_headers).status_code == 404
    assert client.delete(f"/api/interviews/{interview['id']}", headers=other_headers).status_code == 404

    deleted = client.delete(f"/api/interviews/{interview['id']}", headers=auth["headers"])
    assert deleted.status_code == 204
    assert client.get(f"/api/interviews/{interview['id']}", headers=auth["headers"]).status_code == 404


def test_ai_requires_in_progress_interview(client, auth):
    created = client.post(
        "/api/interviews",
        headers=auth["headers"],
        json={"job_role": "Python Developer", "total_questions": 3},
    ).json()
    response = client.post(
        "/api/ai/generate-question",
        headers=auth["headers"],
        json={"interview_id": created["id"]},
    )
    assert response.status_code == 409


def test_clear_all_interviews(client, auth, interview):
    _, other_headers = register_user(client)
    other_created = client.post(
        "/api/interviews",
        headers=other_headers,
        json={"job_role": "AI Engineer", "total_questions": 2},
    )
    assert other_created.status_code == 201

    cleared = client.delete("/api/interviews", headers=auth["headers"])
    assert cleared.status_code == 204
    assert client.get("/api/interviews", headers=auth["headers"]).json()["total"] == 0
    assert client.get("/api/interviews", headers=other_headers).json()["total"] == 1
