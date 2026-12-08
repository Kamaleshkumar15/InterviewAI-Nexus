GOOD_ANSWER = (
    "I would first clarify the requirement, then design the data model and test the assumption with a small "
    "prototype. Because the trade-off was latency versus consistency, I chose caching with a short TTL and "
    "monitored the result after release."
)


def test_analytics_empty(client, auth):
    dashboard = client.get("/api/analytics/dashboard", headers=auth["headers"])
    assert dashboard.status_code == 200
    body = dashboard.json()
    assert body["total_interviews"] == 0
    assert body["average_score"] == 0

    performance = client.get("/api/analytics/performance", headers=auth["headers"])
    assert performance.status_code == 200
    assert performance.json()["score_trend"] == []
    assert len(performance.json()["activity"]) == 14


def test_analytics_after_completed_interview(client, auth):
    created = client.post(
        "/api/interviews",
        headers=auth["headers"],
        json={"job_role": "AI Engineer", "interview_type": "mixed", "total_questions": 3},
    ).json()
    client.post(f"/api/interviews/{created['id']}/start", headers=auth["headers"])
    for question in created["questions"][:2]:
        client.post(
            "/api/ai/evaluate-answer",
            headers=auth["headers"],
            json={"interview_id": created["id"], "question_id": question["id"], "answer_text": GOOD_ANSWER},
        )
    assert client.post(f"/api/interviews/{created['id']}/end", headers=auth["headers"]).status_code == 200

    dashboard = client.get("/api/analytics/dashboard", headers=auth["headers"]).json()
    assert dashboard["total_interviews"] >= 1
    assert dashboard["completed_interviews"] >= 1
    assert dashboard["average_score"] > 0
    assert len(dashboard["skill_scores"]) == 4
    assert dashboard["practice_minutes"] >= 20

    performance = client.get("/api/analytics/performance", headers=auth["headers"]).json()
    assert len(performance["score_trend"]) >= 1
    assert performance["total_answered_questions"] >= 2
    assert isinstance(performance["category_distribution"], list)
