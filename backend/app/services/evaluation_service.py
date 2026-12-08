"""Answer evaluation and interview report generation.

Scores are always derived from the candidate's actual answer text. When an LLM
provider is configured its structured evaluation is used; otherwise a
deterministic heuristic model scores the text locally.
"""

from __future__ import annotations

import json
import logging
import re
from collections import Counter
from typing import Any

from sqlalchemy.orm import Session

from app.models.answer import InterviewAnswer
from app.models.enums import FeedbackKind, InterviewStatus
from app.models.feedback import InterviewFeedback
from app.models.interview import Interview
from app.models.result import InterviewResult
from app.services.llm_service import LLMService, get_llm_service
from app.services.prompts import evaluation_prompt

logger = logging.getLogger(__name__)

STOPWORDS = {
    "a", "an", "the", "and", "or", "but", "if", "then", "than", "so", "because", "as", "of", "to",
    "in", "on", "for", "with", "at", "by", "from", "up", "about", "into", "over", "after", "is", "am",
    "are", "was", "were", "be", "been", "being", "have", "has", "had", "do", "does", "did", "will",
    "would", "could", "should", "can", "may", "might", "must", "i", "you", "he", "she", "it", "we",
    "they", "me", "my", "your", "our", "their", "this", "that", "these", "those", "there", "here",
    "what", "which", "who", "whom", "when", "where", "how", "not", "no", "yes", "too", "very", "just",
}

FILLERS = {"um", "uh", "like", "basically", "actually", "literally", "stuff", "things", "kindof", "sortof"}

PROCESS_MARKERS = {
    "first", "next", "then", "because", "approach", "step", "measure", "test", "trade", "tradeoff",
    "tradeoffs", "root", "hypothesis", "debug", "compare", "validate", "result", "impact", "learned",
    "therefore", "instead", "alternatively", "verify", "monitor",
}

CONNECTIVES = {"however", "because", "therefore", "although", "while", "instead", "meanwhile", "also"}


def _tokens(text: str) -> list[str]:
    return [token for token in re.findall(r"[a-zA-Z][a-zA-Z0-9+#.-]*", text.lower()) if token]


def _content_tokens(text: str) -> list[str]:
    return [token for token in _tokens(text) if token not in STOPWORDS]


def _concept_present(concept: str, answer_lower: str, answer_tokens: set[str]) -> bool:
    phrase = concept.lower().strip()
    if phrase in answer_lower:
        return True
    words = [word for word in re.findall(r"[a-zA-Z0-9+#.-]+", phrase) if word not in STOPWORDS]
    if not words:
        return False
    hits = sum(1 for word in words if word in answer_tokens or f"{word}s" in answer_tokens or word[:5] in answer_lower)
    return hits >= max(1, len(words) - 1)


def _clamp(value: float, low: int = 0, high: int = 100) -> int:
    return int(max(low, min(high, round(value))))


def heuristic_evaluation(question: str, answer: str, expected_concepts: list[str] | None = None) -> dict[str, Any]:
    """Deterministic, text-grounded scoring used without an LLM."""
    answer = (answer or "").strip()
    answer_lower = answer.lower()
    raw_tokens = _tokens(answer)
    answer_tokens = set(raw_tokens)
    content = [token for token in raw_tokens if token not in STOPWORDS]
    concept_list = [str(concept) for concept in (expected_concepts or [])]
    covered = [concept for concept in concept_list if _concept_present(concept, answer_lower, answer_tokens)]
    missing = [concept for concept in concept_list if concept not in covered]
    coverage = len(covered) / len(concept_list) if concept_list else 0.0

    question_terms = {token for token in _content_tokens(question) if len(token) > 3}
    overlap = len(question_terms & set(content)) / len(question_terms) if question_terms else 0.0

    word_count = len(content)
    sentences = [chunk for chunk in re.split(r"[.!?]+", answer) if chunk.strip()]
    sentence_count = max(1, len(sentences))
    avg_sentence = word_count / sentence_count
    filler_count = sum(1 for token in raw_tokens if token in FILLERS)
    filler_ratio = filler_count / max(1, len(raw_tokens))
    marker_hits = len([token for token in raw_tokens if token in PROCESS_MARKERS])
    connective_hits = len([token for token in raw_tokens if token in CONNECTIVES])

    length_factor = 1.0
    if word_count < 12:
        length_factor = 0.72
    elif word_count < 25:
        length_factor = 0.88
    elif word_count > 320:
        length_factor = 0.9

    relevance = (32 + coverage * 48 + overlap * 15) * length_factor
    if not answer:
        relevance = 0

    technical = (
        24
        + coverage * 52
        + min(marker_hits, 5) * 3
        + (8 if re.search(r"\b\d+\b", answer) else 0)
        + (6 if "trade" in answer_lower or "because" in answer_lower else 0)
    ) * length_factor

    communication = 52
    if 8 <= avg_sentence <= 24:
        communication += 12
    elif avg_sentence > 34:
        communication -= 8
    communication += min(connective_hits, 4) * 3
    communication += min(sentence_count, 6) * 2
    communication -= filler_ratio * 90
    communication += 6 if 25 <= word_count <= 220 else 0
    if not answer:
        communication = 0

    problem_solving = 32 + min(marker_hits, 8) * 6 + coverage * 20
    if re.search(r"\b(result|impact|reduced|improved|shipped|outcome|learned)\b", answer_lower):
        problem_solving += 9
    problem_solving *= length_factor
    if not answer:
        problem_solving = 0

    scores = {
        "relevance_score": _clamp(relevance),
        "technical_score": _clamp(technical),
        "communication_score": _clamp(communication),
        "problem_solving_score": _clamp(problem_solving),
    }

    strengths: list[str] = []
    if coverage >= 0.6:
        strengths.append(f"Covered key concepts such as {', '.join(covered[:3])}")
    if marker_hits >= 3:
        strengths.append("Explained your approach step by step")
    if sentence_count >= 3 and filler_ratio < 0.05:
        strengths.append("Structured, concise delivery")
    if re.search(r"\b(result|impact|reduced|improved|shipped)\b", answer_lower):
        strengths.append("Connected the work to a concrete outcome")
    if not strengths and answer:
        strengths.append("Answered the question directly")

    if not answer:
        feedback = "No answer was submitted, so this question could not be evaluated."
    elif len(missing) >= 2:
        feedback = (
            f"Relevant answer, but it did not address {', '.join(missing[:3])}. "
            "Walk through those points and support them with a concrete example."
        )
    elif missing:
        feedback = (
            f"Solid answer overall. Adding detail on {missing[0]} would make the reasoning more complete."
        )
    elif word_count < 30:
        feedback = "Correct direction, but the answer is short. Expand with the situation, your actions and the outcome."
    else:
        feedback = "Well-structured answer with useful detail and clear reasoning."

    return {
        **scores,
        "overall_score": _clamp(
            scores["technical_score"] * 0.3
            + scores["relevance_score"] * 0.3
            + scores["communication_score"] * 0.2
            + scores["problem_solving_score"] * 0.2
        ),
        "missing_concepts": missing,
        "strengths": strengths,
        "feedback": feedback,
        "evaluation_source": "heuristic",
    }


def _merge_llm_evaluation(fallback: dict[str, Any], payload: dict[str, Any]) -> dict[str, Any]:
    merged = dict(fallback)
    try:
        for key in ("relevance_score", "technical_score", "communication_score", "problem_solving_score"):
            value = payload.get(key)
            if isinstance(value, (int, float)):
                merged[key] = _clamp(float(value))
        missing = payload.get("missing_concepts")
        if isinstance(missing, list):
            merged["missing_concepts"] = [str(item)[:80] for item in missing][:10]
        strengths = payload.get("strengths")
        if isinstance(strengths, list) and strengths:
            merged["strengths"] = [str(item)[:160] for item in strengths][:5]
        feedback = payload.get("feedback")
        if isinstance(feedback, str) and feedback.strip():
            merged["feedback"] = feedback.strip()[:1200]

        merged["overall_score"] = _clamp(
            merged["technical_score"] * 0.3
            + merged["relevance_score"] * 0.3
            + merged["communication_score"] * 0.2
            + merged["problem_solving_score"] * 0.2
        )
        merged["evaluation_source"] = "llm"
    except (TypeError, ValueError):
        logger.warning("Ignoring malformed LLM evaluation payload")
    return merged


async def evaluate_answer(
    question: str,
    answer: str,
    expected_concepts: list[str] | None,
    job_role: str,
    difficulty: str,
    llm: LLMService | None = None,
) -> dict[str, Any]:
    local = heuristic_evaluation(question, answer, expected_concepts)
    llm = llm or get_llm_service()
    if answer.strip():
        payload = await llm.complete_json(
            "You are a fair interview evaluator. Return only valid JSON.",
            evaluation_prompt(question, answer, job_role, difficulty),
        )
        if payload:
            local = _merge_llm_evaluation(local, payload)
    return local


DIMENSION_LABELS = {
    "technical_score": "technical knowledge",
    "communication_score": "communication",
    "relevance_score": "answer relevance",
    "problem_solving_score": "problem-solving",
}


def _average(values: list[float]) -> float:
    return round(sum(values) / len(values), 1) if values else 0.0


def build_result(
    db: Session,
    interview: Interview,
    answers: list[InterviewAnswer],
    summary_payload: dict[str, Any] | None = None,
) -> InterviewResult:
    """Aggregate answer scores into a stored result plus feedback rows."""
    if not answers:
        raise ValueError("An interview needs at least one submitted answer to be evaluated")

    technical = _average([float(a.technical_score) for a in answers])
    communication = _average([float(a.communication_score) for a in answers])
    relevance = _average([float(a.relevance_score) for a in answers])
    problem_solving = _average([float(a.problem_solving_score) for a in answers])
    overall = round(technical * 0.3 + relevance * 0.3 + communication * 0.2 + problem_solving * 0.2, 1)

    dimension_scores = {
        "technical": technical,
        "communication": communication,
        "relevance": relevance,
        "problem_solving": problem_solving,
    }
    ranked = sorted(dimension_scores.items(), key=lambda item: item[1], reverse=True)
    top_dimensions = ranked[:2]
    weak_dimensions = [item for item in ranked[-2:] if item[1] < 80] or ranked[-1:]

    missing_counter: Counter[str] = Counter()
    for answer in answers:
        for concept in answer.missing_concepts or []:
            missing_counter[str(concept)] += 1
    missing_topics = [concept for concept, _ in missing_counter.most_common(5)]

    strengths = [
        f"Strong {DIMENSION_LABELS[f'{name}_score']} demonstrated across your answers"
        for name, score in top_dimensions
        if score >= 60
    ]
    if not strengths:
        strengths = ["You completed the interview and every answer was submitted for review"]

    weaknesses = [
        f"{DIMENSION_LABELS[f'{name}_score'].capitalize()} was the weakest dimension in this session"
        for name, score in weak_dimensions
        if score < 82
    ]
    if missing_topics:
        weaknesses.append(f"Key concepts not covered: {', '.join(missing_topics[:3])}")
    if not weaknesses:
        weaknesses = ["No major gaps detected; keep practising at a higher difficulty"]

    improvements = [
        "Use the STAR structure (situation, task, action, result) so answers land in under two minutes",
        "Quantify outcomes with numbers or before/after comparisons",
        "Close each technical answer by naming a trade-off you considered",
    ]
    if weak_dimensions:
        improvements.insert(0, f"Practise timed answers focused on {DIMENSION_LABELS[f'{weak_dimensions[0][0]}_score']}")

    learning_topics = missing_topics or [
        "Structured behavioural storytelling",
        "System design fundamentals",
        "Communicating trade-offs clearly",
    ]
    summary = (
        f"Across {len(answers)} answered question(s) you scored {overall}/100 overall. "
        f"Your strongest area was {DIMENSION_LABELS[f'{top_dimensions[0][0]}_score']} "
        f"({top_dimensions[0][1]}/100) and the biggest opportunity is "
        f"{DIMENSION_LABELS[f'{ranked[-1][0]}_score']} ({ranked[-1][1]}/100)."
    )

    source = "heuristic"
    if summary_payload:
        if isinstance(summary_payload.get("summary"), str):
            summary = summary_payload["summary"][:1500]
        if isinstance(summary_payload.get("strengths"), list) and summary_payload["strengths"]:
            strengths = [str(item)[:200] for item in summary_payload["strengths"]][:5]
        if isinstance(summary_payload.get("weaknesses"), list) and summary_payload["weaknesses"]:
            weaknesses = [str(item)[:200] for item in summary_payload["weaknesses"]][:5]
        if isinstance(summary_payload.get("improvements"), list) and summary_payload["improvements"]:
            improvements = [str(item)[:200] for item in summary_payload["improvements"]][:6]
        if isinstance(summary_payload.get("learning_topics"), list) and summary_payload["learning_topics"]:
            learning_topics = [str(item)[:120] for item in summary_payload["learning_topics"]][:6]
        source = "llm"
    elif any(answer.evaluation_source == "llm" for answer in answers):
        source = "llm"

    db.query(InterviewFeedback).filter(InterviewFeedback.interview_id == interview.id).delete(synchronize_session=False)

    for text in strengths:
        db.add(InterviewFeedback(interview_id=interview.id, kind=FeedbackKind.STRENGTH, content=text))
    for text in weaknesses:
        db.add(InterviewFeedback(interview_id=interview.id, kind=FeedbackKind.WEAKNESS, content=text))
    for text in improvements:
        db.add(InterviewFeedback(interview_id=interview.id, kind=FeedbackKind.IMPROVEMENT, content=text))
    for text in learning_topics:
        db.add(InterviewFeedback(interview_id=interview.id, kind=FeedbackKind.TOPIC, content=text))
    for answer in answers:
        db.add(
            InterviewFeedback(
                interview_id=interview.id,
                question_id=answer.question_id,
                kind=FeedbackKind.QUESTION,
                content=answer.feedback,
                score=_clamp((answer.technical_score + answer.relevance_score + answer.communication_score + answer.problem_solving_score) / 4),
            )
        )

    result = interview.result or InterviewResult(interview_id=interview.id)
    result.overall_score = overall
    result.technical_score = technical
    result.communication_score = communication
    result.relevance_score = relevance
    result.problem_solving_score = problem_solving
    result.summary = summary
    result.evaluation_source = source
    db.add(result)

    interview.score = overall
    interview.status = InterviewStatus.COMPLETED
    db.commit()
    db.refresh(result)
    return result


async def generate_summary_payload(interview: Interview, answers: list[InterviewAnswer]) -> dict[str, Any] | None:
    llm = get_llm_service()
    if not llm.is_live or not answers:
        return None
    scores = {
        "technical": _average([float(a.technical_score) for a in answers]),
        "communication": _average([float(a.communication_score) for a in answers]),
        "relevance": _average([float(a.relevance_score) for a in answers]),
        "problem_solving": _average([float(a.problem_solving_score) for a in answers]),
    }
    transcript = "\n".join(
        f"Q: {a.question.text if a.question else ''}\nA: {a.answer_text[:600]}" for a in answers
    )
    from app.services.prompts import result_summary_prompt

    payload = await llm.complete_json(
        "You are a constructive interview coach. Return only valid JSON.",
        result_summary_prompt(interview.job_role, scores, transcript),
    )
    if not payload:
        return None
    try:
        json.dumps(payload)
    except (TypeError, ValueError):
        return None
    return payload
