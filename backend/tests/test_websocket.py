def test_websocket_connects_and_pings(client, auth, interview):
    token = auth["token"]
    with client.websocket_connect(f"/ws/interview/{interview['id']}?token={token}") as socket:
        connected = socket.receive_json()
        assert connected["type"] == "connected"
        assert connected["interview"]["id"] == interview["id"]
        assert connected["next_question"] is not None

        socket.send_json({"type": "ping"})
        assert socket.receive_json()["type"] == "pong"


def test_websocket_rejects_invalid_token(client, interview):
    with client.websocket_connect(f"/ws/interview/{interview['id']}?token=invalid") as socket:
        message = socket.receive_json()
        assert message["type"] == "error"


def test_websocket_rejects_foreign_interview(client, auth, interview):
    from tests.conftest import register_user

    _, other_headers = register_user(client)
    other_token = other_headers["Authorization"].removeprefix("Bearer ")

    with client.websocket_connect(f"/ws/interview/{interview['id']}?token={other_token}") as socket:
        message = socket.receive_json()
        assert message["type"] == "error"
        assert message["detail"] == "Interview not found"


def test_websocket_answer_followup_and_end(client, auth, interview):
    token = auth["token"]
    headers = auth["headers"]

    start_res = client.post(f"/api/interviews/{interview['id']}/start", headers=headers)
    assert start_res.status_code == 200
    first_question = start_res.json()["questions"][0]

    with client.websocket_connect(f"/ws/interview/{interview['id']}?token={token}") as socket:
        connected = socket.receive_json()
        assert connected["type"] == "connected"

        socket.send_json({
            "type": "answer",
            "question_id": first_question["id"],
            "answer_text": "I break state into local UI state and server cache, using React Query and memoized selectors for predictable rendering.",
        })
        eval_msg = socket.receive_json()
        assert eval_msg["type"] == "evaluation"
        assert eval_msg["question_id"] == first_question["id"]
        assert eval_msg["scores"]["overall"] > 0

        # Add a follow-up via REST while WebSocket is open and verify WS sees it
        fu_res = client.post(
            "/api/ai/follow-up-question",
            headers=headers,
            json={
                "interview_id": interview["id"],
                "question_id": first_question["id"],
                "answer_text": "I break state into local UI state and server cache.",
            },
        )
        assert fu_res.status_code == 200
        fu_question = fu_res.json()

        socket.send_json({
            "type": "answer",
            "question_id": fu_question["id"],
            "answer_text": "First I profile re-renders with React DevTools, then measure commit timings before optimizing.",
        })
        fu_eval = socket.receive_json()
        assert fu_eval["type"] == "evaluation"
        assert fu_eval["question_id"] == fu_question["id"]

        socket.send_json({"type": "end"})
        end_msg = socket.receive_json()
        assert end_msg["type"] == "interview_completed"
        assert end_msg["interview_id"] == interview["id"]

    result_res = client.get(f"/api/results/{interview['id']}", headers=headers)
    assert result_res.status_code == 200
    assert len(result_res.json()["question_feedback"]) == 2
