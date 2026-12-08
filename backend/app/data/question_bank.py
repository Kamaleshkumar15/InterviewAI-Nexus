"""Curated question bank used when no LLM provider is configured.

Every entry carries concepts that the evaluation heuristics look for, so demo
scores are still derived from the candidate's actual answer text.
"""

from typing import Any

ROLE_QUESTIONS: dict[str, list[dict[str, Any]]] = {
    "Frontend Developer": [
        {"text": "Walk me through how you structure a React application as it grows.", "concepts": ["components", "state", "structure", "reusability"]},
        {"text": "How would you diagnose and fix a page that feels slow after a release?", "concepts": ["profiling", "bundle", "rendering", "performance"]},
        {"text": "How do you keep a design system consistent across a large product?", "concepts": ["tokens", "components", "documentation", "accessibility"]},
        {"text": "Explain how the browser renders a page and where layout thrashing comes from.", "concepts": ["dom", "css", "reflow", "paint"]},
    ],
    "Backend Developer": [
        {"text": "How do you design an API that other teams can rely on for years?", "concepts": ["versioning", "contract", "documentation", "errors"]},
        {"text": "How would you prevent duplicate charges in a checkout flow?", "concepts": ["idempotency", "transactions", "locking", "retries"]},
        {"text": "How do you run database migrations with zero downtime?", "concepts": ["migrations", "backwards compatibility", "rollout", "testing"]},
        {"text": "Describe how you would cache expensive queries safely.", "concepts": ["cache invalidation", "ttl", "redis", "consistency"]},
    ],
    "Full Stack Developer": [
        {"text": "How do you decide where business logic belongs in a full stack app?", "concepts": ["separation", "service layer", "validation", "api"]},
        {"text": "Walk me through an end-to-end feature you built, from schema to UI.", "concepts": ["database", "api", "ui", "testing"]},
        {"text": "How do you keep frontend and backend contracts in sync?", "concepts": ["types", "openapi", "contract tests", "versioning"]},
        {"text": "How would you handle a slow API inside a responsive interface?", "concepts": ["loading states", "caching", "pagination", "optimistic"]},
    ],
    "Python Developer": [
        {"text": "What makes Python code Pythonic in your experience?", "concepts": ["readability", "idioms", "comprehensions", "pep8"]},
        {"text": "How do you manage dependencies and virtual environments?", "concepts": ["venv", "requirements", "pinning", "isolation"]},
        {"text": "Explain generators and when you would use them.", "concepts": ["yield", "lazy", "memory", "iteration"]},
        {"text": "How would you profile and fix a slow FastAPI endpoint?", "concepts": ["profiling", "queries", "async", "caching"]},
    ],
    "Java Developer": [
        {"text": "Explain how the JVM manages memory and what causes a leak.", "concepts": ["heap", "garbage collection", "references", "leak"]},
        {"text": "How do you write thread-safe code in a concurrent service?", "concepts": ["synchronization", "locks", "immutability", "concurrency"]},
        {"text": "When would you choose Spring Boot over a lighter framework?", "concepts": ["ecosystem", "dependency injection", "boot", "trade-offs"]},
        {"text": "How do you design error contracts in a Java API?", "concepts": ["exceptions", "status codes", "validation", "logging"]},
    ],
    "AI Engineer": [
        {"text": "How would you build a retrieval-augmented generation pipeline end to end?", "concepts": ["embeddings", "retrieval", "chunking", "evaluation"]},
        {"text": "How do you evaluate an LLM feature before shipping it?", "concepts": ["eval set", "metrics", "regression", "human review"]},
        {"text": "How would you control prompt cost and latency in production?", "concepts": ["caching", "tokens", "streaming", "model choice"]},
        {"text": "How do you mitigate hallucination risks?", "concepts": ["grounding", "citations", "guardrails", "evaluation"]},
    ],
    "Machine Learning Engineer": [
        {"text": "Walk me through taking a model from notebook to production.", "concepts": ["training", "pipeline", "deployment", "monitoring"]},
        {"text": "How do you detect and handle data drift?", "concepts": ["monitoring", "drift", "retraining", "alerts"]},
        {"text": "How do you choose evaluation metrics for imbalanced data?", "concepts": ["precision", "recall", "f1", "auc"]},
        {"text": "How would you debug a model that performs well offline but poorly live?", "concepts": ["data leakage", "feature skew", "monitoring", "validation"]},
    ],
    "Data Analyst": [
        {"text": "How do you make sure a dashboard answers the right question?", "concepts": ["stakeholders", "metrics", "requirements", "usability"]},
        {"text": "Walk me through investigating a sudden drop in a key metric.", "concepts": ["segmentation", "hypothesis", "data quality", "root cause"]},
        {"text": "How do you communicate uncertainty in your analysis?", "concepts": ["confidence", "assumptions", "context", "visualization"]},
        {"text": "Describe your process for cleaning a messy dataset.", "concepts": ["missing values", "outliers", "validation", "documentation"]},
    ],
    "UI/UX Designer": [
        {"text": "Walk me through your design process from brief to handoff.", "concepts": ["research", "wireframes", "prototype", "handoff"]},
        {"text": "How do you validate a design decision with users or data?", "concepts": ["usability testing", "analytics", "interviews", "iteration"]},
        {"text": "How do you balance brand expression with usability constraints?", "concepts": ["accessibility", "consistency", "hierarchy", "trade-offs"]},
        {"text": "Describe how you build and maintain a design system.", "concepts": ["components", "tokens", "documentation", "governance"]},
    ],
}

GENERIC_TECHNICAL: list[dict[str, Any]] = [
    {"text": "Walk me through a recent project you are proud of and the decisions behind it.", "concepts": ["ownership", "architecture", "impact", "trade-offs"]},
    {"text": "How do you approach debugging an issue you have never seen before?", "concepts": ["reproduction", "logs", "hypothesis", "isolation"]},
    {"text": "Explain the difference between a process and a thread.", "concepts": ["memory", "concurrency", "isolation", "scheduling"]},
    {"text": "When would you choose a relational database over a document database?", "concepts": ["schema", "consistency", "relationships", "scale"]},
    {"text": "How would you design a feature that has to scale from 100 to 100,000 users?", "concepts": ["caching", "database", "queue", "monitoring"]},
    {"text": "What does clean, maintainable code mean to you in practice?", "concepts": ["readability", "naming", "testing", "simplicity"]},
    {"text": "Describe how you test your work before shipping it.", "concepts": ["unit tests", "integration", "automation", "manual checks"]},
    {"text": "What is your approach to code reviews as author and reviewer?", "concepts": ["feedback", "readability", "small changes", "respect"]},
    {"text": "How do you keep technical debt from slowing a team down?", "concepts": ["prioritisation", "refactoring", "documentation", "boy scout"]},
    {"text": "Explain a technical concept you learned recently as if I were a junior developer.", "concepts": ["clarity", "example", "analogy", "fundamentals"]},
    {"text": "How do you decide when to build something yourself versus using a library?", "concepts": ["maintenance", "trade-offs", "security", "cost"]},
    {"text": "Describe how you would handle a production incident from alert to resolution.", "concepts": ["triage", "rollback", "communication", "postmortem"]},
    {"text": "How do you make a technical decision when requirements are unclear?", "concepts": ["assumptions", "trade-offs", "stakeholders", "iteration"]},
    {"text": "What are the trade-offs between synchronous and asynchronous communication?", "concepts": ["latency", "coupling", "queues", "reliability"]},
    {"text": "How would you secure a public API endpoint?", "concepts": ["authentication", "authorization", "validation", "rate limiting"]},
    {"text": "How do you measure whether a new feature is actually successful?", "concepts": ["metrics", "experiment", "analytics", "feedback"]},
]

GENERIC_HR: list[dict[str, Any]] = [
    {"text": "Tell me a little about yourself and what brought you here today.", "concepts": ["background", "motivation", "clarity", "fit"]},
    {"text": "Why are you interested in this role specifically?", "concepts": ["role", "company", "motivation", "skills"]},
    {"text": "Where do you see yourself in three years?", "concepts": ["growth", "goals", "learning", "contribution"]},
    {"text": "How do you handle tight deadlines with competing priorities?", "concepts": ["prioritisation", "communication", "planning", "focus"]},
    {"text": "Describe a time you disagreed with a teammate. How did you resolve it?", "concepts": ["conflict", "listening", "resolution", "teamwork"]},
    {"text": "What motivates you day to day at work?", "concepts": ["impact", "learning", "ownership", "collaboration"]},
    {"text": "How do you prefer to receive feedback?", "concepts": ["openness", "specific", "action", "growth"]},
    {"text": "What kind of team environment do you do your best work in?", "concepts": ["collaboration", "trust", "autonomy", "communication"]},
    {"text": "Tell me about a time something did not go to plan and what you learned.", "concepts": ["accountability", "reflection", "learning", "action"]},
    {"text": "Why are you looking for a new opportunity right now?", "concepts": ["growth", "motivation", "honesty", "opportunity"]},
    {"text": "How do you keep your skills current outside of work?", "concepts": ["learning", "practice", "community", "curiosity"]},
    {"text": "What does good collaboration look like to you?", "concepts": ["communication", "empathy", "ownership", "feedback"]},
    {"text": "How do you respond when priorities change at short notice?", "concepts": ["flexibility", "communication", "planning", "calm"]},
    {"text": "What are your salary expectations for this role?", "concepts": ["research", "range", "flexibility", "value"]},
    {"text": "What questions do you have for us?", "concepts": ["curiosity", "role", "team", "product"]},
    {"text": "Tell me about a time you had to influence without authority.", "concepts": ["persuasion", "evidence", "stakeholders", "trust"]},
]

GENERIC_BEHAVIORAL: list[dict[str, Any]] = [
    {"text": "Tell me about a time you had to learn something new under pressure.", "concepts": ["situation", "action", "result", "learning"]},
    {"text": "Describe a situation where you had to push back on a requirement.", "concepts": ["clarity", "evidence", "stakeholders", "outcome"]},
    {"text": "Tell me about a disagreement with a stakeholder and how you handled it.", "concepts": ["empathy", "communication", "resolution", "outcome"]},
    {"text": "Describe a time you took ownership of a problem outside your remit.", "concepts": ["ownership", "initiative", "impact", "collaboration"]},
    {"text": "Tell me about a deadline you missed. What happened next?", "concepts": ["accountability", "communication", "recovery", "learning"]},
    {"text": "Describe a moment when you improved a process for your whole team.", "concepts": ["analysis", "change", "impact", "adoption"]},
    {"text": "Tell me about the most difficult bug you have ever debugged.", "concepts": ["investigation", "tools", "hypothesis", "resolution"]},
    {"text": "Describe a time you helped a colleague grow.", "concepts": ["mentoring", "patience", "feedback", "outcome"]},
    {"text": "Tell me about a decision you made with incomplete information.", "concepts": ["judgement", "risk", "assumptions", "review"]},
    {"text": "Describe a time you received feedback that was hard to hear.", "concepts": ["reflection", "action", "growth", "openness"]},
    {"text": "Tell me about a project that failed and what you changed afterwards.", "concepts": ["ownership", "postmortem", "learning", "change"]},
    {"text": "How do you prioritise when everything feels urgent?", "concepts": ["impact", "urgency", "communication", "focus"]},
    {"text": "Describe a time you had to deliver with very limited resources.", "concepts": ["constraints", "creativity", "scope", "outcome"]},
    {"text": "Tell me about a moment you changed your mind based on evidence.", "concepts": ["evidence", "humility", "decision", "outcome"]},
    {"text": "Describe a situation where you had to give difficult feedback.", "concepts": ["clarity", "empathy", "specific", "follow-up"]},
    {"text": "Tell me about a time you went beyond what was asked of you.", "concepts": ["initiative", "impact", "ownership", "care"]},
]

PREFIX_BY_DIFFICULTY = {
    "beginner": "",
    "intermediate": "",
    "advanced": "In depth: ",
}


def _clone(item: dict[str, Any], difficulty: str, category: str) -> dict[str, Any]:
    return {
        "text": f"{PREFIX_BY_DIFFICULTY.get(difficulty, '')}{item['text']}",
        "concepts": list(item["concepts"]),
        "category": category,
        "difficulty": difficulty,
    }


def questions_for(
    job_role: str,
    interview_type: str,
    difficulty: str,
    count: int,
) -> list[dict[str, Any]]:
    """Build a unique, role-aware question set without an LLM."""
    role_items = ROLE_QUESTIONS.get(job_role, [])
    if not role_items:
        role_items = [
            {"text": f"What does a strong first month look like for a {job_role}?", "concepts": ["role", "priorities", "learning", "impact"]},
            {"text": "Which tools do you rely on most in your daily work?", "concepts": ["tools", "workflow", "efficiency", "depth"]},
            {"text": "Describe a problem in your domain you solved recently.", "concepts": ["context", "approach", "result", "learning"]},
        ]

    pools: dict[str, list[tuple[dict[str, Any], str]]] = {
        "technical": [(item, "role") for item in role_items]
        + [(item, "technical") for item in GENERIC_TECHNICAL],
        "hr": [(item, "hr") for item in GENERIC_HR],
        "behavioral": [(item, "behavioral") for item in GENERIC_BEHAVIORAL],
        "mixed": [(item, "role") for item in role_items[:2]]
        + [(item, "technical") for item in GENERIC_TECHNICAL[:8]]
        + [(item, "hr") for item in GENERIC_HR[:8]]
        + [(item, "behavioral") for item in GENERIC_BEHAVIORAL[:8]],
    }

    pool = pools.get(interview_type, pools["technical"])
    selected: list[dict[str, Any]] = []
    seen: set[str] = set()

    # Mixed interviews alternate categories for a natural conversation.
    if interview_type == "mixed":
        grouped: dict[str, list[dict[str, Any]]] = {}
        for item, category in pool:
            grouped.setdefault(category, []).append(item)
        order = ["role", "technical", "hr", "behavioral"]
        index = 0
        while len(selected) < count and any(grouped.values()):
            category = order[index % len(order)]
            index += 1
            bucket = grouped.get(category) or []
            while bucket and bucket[0]["text"] in seen:
                bucket.pop(0)
            if bucket:
                item = bucket.pop(0)
                seen.add(item["text"])
                selected.append(_clone(item, difficulty, category))
        return selected

    for item, category in pool:
        if len(selected) >= count:
            break
        if item["text"] in seen:
            continue
        seen.add(item["text"])
        selected.append(_clone(item, difficulty, category))

    return selected
