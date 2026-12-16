from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.studio import CodingSubmission, JobAnalysis, RoadmapProgress
from app.models.user import User
from app.schemas.studio import RoadmapProgressUpdate, RoadmapResponse
from app.services.analytics_service import dashboard_analytics
from app.utils.deps import get_current_user

router = APIRouter(prefix="/roadmap", tags=["Learning Roadmap"])

SKILL_PLAN = {
    "Technical knowledge": (
        "Technical depth sprint",
        "Revise core concepts for your target role, then defend each answer with an example.",
        "/interview/setup",
        60,
    ),
    "Communication": (
        "Sharpen delivery",
        "Practice STAR stories out loud in a voice interview; lead with the outcome in one sentence.",
        "/interview/voice",
        45,
    ),
    "Answer relevance": (
        "Answer the question asked",
        "Repeat the question's keywords in your first sentence and structure answers point-first.",
        "/interview/setup",
        40,
    ),
    "Problem solving": (
        "Problem-solving reps",
        "Work two coding challenges timed, narrating trade-offs and edge cases as you go.",
        "/coding",
        60,
    ),
}


def _build_weeks(weak: list[str], has_resume: bool, did_coding: bool) -> list[dict]:
    weeks: list[dict] = []

    def task(task_id: str, title: str, detail: str, link: str, minutes: int) -> dict:
        return {"id": task_id, "title": title, "detail": detail, "link": link, "minutes": minutes}

    week1 = []
    if not has_resume:
        week1.append(task("resume-analyze", "Analyze your resume", "Upload or paste your resume so questions and job matching use your real skills.", "/resume", 15))
    week1.append(task("baseline-interview", "Run a baseline mock interview", "Complete one Mixed interview at Intermediate difficulty to set honest starting scores.", "/interview/setup", 30))
    weak_first = weak[0] if weak else "Technical knowledge"
    title, detail, link, minutes = SKILL_PLAN.get(weak_first, SKILL_PLAN["Technical knowledge"])
    week1.append(task(f"focus-{weak_first.lower().replace(' ', '-')}", title, detail, link, minutes))
    weeks.append({"week": 1, "focus": "Baseline & setup", "tasks": week1})

    week2 = []
    for skill in weak[:2]:
        t, d, l, m = SKILL_PLAN.get(skill, SKILL_PLAN["Technical knowledge"])
        week2.append(task(f"w2-{skill.lower().replace(' ', '-')}", t, d, l, m))
    if not week2:
        week2.append(task("w2-voice", "Voice practice round", "Do a spoken interview to work on pacing and filler words.", "/interview/voice", 30))
    week2.append(task("job-match", "Run a job-description match", "Paste a real posting and close your top two missing skills.", "/job-match", 30))
    weeks.append({"week": 2, "focus": "Weakest skills first", "tasks": week2})

    week3 = [
        task("coding-two", "Two timed coding challenges", "Solve two challenges in the Coding Studio; review complexity after each attempt.", "/coding", 75),
        task("system-design-one", "One system-design walkthrough", "Design a URL shortener end-to-end on the canvas, then explain failure modes.", "/system-design", 45),
        task("replay-review", "Replay your last interview", "Watch your transcript replay and flag one answer you would rewrite.", "/interviews", 20),
    ]
    weeks.append({"week": 3, "focus": "Depth: code + design", "tasks": week3})

    week4 = [
        task("full-mock", "Full mock at target difficulty", "Run a complete interview for your target role and compare scores with week 1.", "/interview/setup", 40),
        task("analytics-review", "Review analytics trend", "Check which skill moved most and double down there next cycle.", "/analytics", 15),
    ]
    if did_coding:
        week4.insert(0, task("coding-hard", "One advanced challenge", "Pick the hardest challenge you have not passed yet and finish it.", "/coding", 60))
    weeks.append({"week": 4, "focus": "Full dress rehearsal", "tasks": week4})
    return weeks


@router.get("", response_model=RoadmapResponse)
def get_roadmap(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> dict:
    dash = dashboard_analytics(db, current_user.id)
    skill_scores = dash.get("skill_scores") or []
    scored = [s for s in skill_scores if float(s.get("score") or 0) > 0]
    weak = [s["skill"] for s in sorted(scored, key=lambda s: float(s["score"]))[:3]]
    basis = [
        f"Average score {round(float(dash.get('average_score') or 0))}/100 across {dash.get('completed_interviews', 0)} completed interviews."
    ]
    if weak:
        basis.append(f"Weakest measured skills: {', '.join(weak)}.")
    else:
        basis.append("No scored interviews yet — week 1 establishes your baseline.")

    has_resume = current_user.profile is not None and bool(current_user.profile.skills)
    did_coding = (
        db.execute(select(CodingSubmission).where(CodingSubmission.user_id == current_user.id).limit(1)).scalars().first()
        is not None
    )
    latest_job = db.execute(
        select(JobAnalysis).where(JobAnalysis.user_id == current_user.id).limit(1)
    ).scalars().first()
    if latest_job is not None and latest_job.missing_skills:
        basis.append(f"Latest job match misses: {', '.join(map(str, latest_job.missing_skills[:4]))}.")

    weeks = _build_weeks(weak, has_resume, did_coding)
    progress = db.execute(
        select(RoadmapProgress).where(RoadmapProgress.user_id == current_user.id)
    ).scalars().first()
    completed = list(progress.completed_task_ids) if progress else []
    total = sum(len(w["tasks"]) for w in weeks)
    valid_ids = {t["id"] for w in weeks for t in w["tasks"]}
    completed = [c for c in completed if c in valid_ids]
    return {
        "basis": basis,
        "weak_skills": weak,
        "weeks": weeks,
        "completed_task_ids": completed,
        "total_tasks": total,
        "completed_count": len(completed),
    }


@router.put("/progress", response_model=RoadmapResponse)
def update_progress(
    payload: RoadmapProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    progress = db.execute(
        select(RoadmapProgress).where(RoadmapProgress.user_id == current_user.id)
    ).scalars().first()
    if progress is None:
        progress = RoadmapProgress(user_id=current_user.id, completed_task_ids=payload.completed_task_ids)
        db.add(progress)
    else:
        progress.completed_task_ids = payload.completed_task_ids
    db.commit()
    return get_roadmap(db=db, current_user=current_user)
