"""Prompt templates for the AI interviewer."""

SYSTEM_INTERVIEWER = (
    "You are Alex, a senior technical interviewer at InterviewAI. You are professional, "
    "encouraging and concise. You assess candidates fairly and never invent facts about them."
)


def question_prompt(job_role: str, interview_type: str, difficulty: str, category: str | None, count: int) -> str:
    return (
        f"Generate {count} interview questions for a {job_role} candidate.\n"
        f"Interview type: {interview_type}. Difficulty: {difficulty}. "
        f"Focus category: {category or 'balanced coverage'}.\n"
        'Return JSON: {"questions":[{"text":"...","category":"technical|hr|behavioral|role",'
        '"expected_concepts":["concept1","concept2"]}]}\n'
        "Questions must be answerable aloud in 1-3 minutes and must not repeat each other."
    )


def evaluation_prompt(question: str, answer: str, job_role: str, difficulty: str) -> str:
    return (
        f"Role: {job_role}. Difficulty: {difficulty}.\n"
        f"Question: {question}\n"
        f"Candidate answer: {answer}\n\n"
        "Evaluate the answer on relevance, technical knowledge, communication and problem solving. "
        "Base every score only on the answer above; do not invent experience. "
        'Return JSON: {"relevance_score":0-100,"technical_score":0-100,'
        '"communication_score":0-100,"problem_solving_score":0-100,'
        '"missing_concepts":["..."],"strengths":["..."],"feedback":"2-4 sentences"}'
    )


def follow_up_prompt(question: str, answer: str, missing_concepts: list[str], transcript: str) -> str:
    return (
        "You are conducting a live interview. Based on the last exchange, ask one natural follow-up "
        "question that probes a gap or asks for a concrete example. Do not repeat the question.\n"
        f"Previous question: {question}\nCandidate answer: {answer}\n"
        f"Missing concepts: {', '.join(missing_concepts) or 'none identified'}\n"
        f"Conversation so far:\n{transcript or 'This is the first exchange.'}\n"
        'Return JSON: {"question":"...","reason":"why this follow-up helps"}'
    )


def result_summary_prompt(job_role: str, scores: dict[str, float], answers: str) -> str:
    return (
        f"Write a short, constructive interview summary for a {job_role} candidate. "
        f"Scores: {scores}. Interview transcript:\n{answers}\n"
        'Return JSON: {"summary":"...","strengths":["..."],"weaknesses":["..."],'
        '"improvements":["..."],"learning_topics":["..."]}'
    )
