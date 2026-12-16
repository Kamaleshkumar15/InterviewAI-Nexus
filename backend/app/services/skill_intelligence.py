"""Keyword-based resume / job-description intelligence.

Deterministic, dependency-free extraction so the feature works without
configured LLM credentials. When an LLM provider is configured the same
endpoints can be swapped for model-backed extraction.
"""

from __future__ import annotations

import re

SKILL_LIBRARY: list[str] = [
    "React", "Next.js", "Vue", "Angular", "JavaScript", "TypeScript", "HTML", "CSS",
    "Tailwind CSS", "Node.js", "Express", "FastAPI", "Django", "Flask", "Python", "Java",
    "Spring Boot", "C++", "C#", ".NET", "Go", "Rust", "SQL", "PostgreSQL", "MySQL",
    "MongoDB", "Redis", "Elasticsearch", "GraphQL", "REST API", "WebSockets",
    "System Design", "Data Structures", "Algorithms", "Docker", "Kubernetes", "AWS",
    "Azure", "Google Cloud", "CI/CD", "Git", "GitHub", "Linux", "Testing", "Jest",
    "Pytest", "Cypress", "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow",
    "Pandas", "NumPy", "SQLAlchemy", "Figma", "UI Design", "UX Research",
    "Communication", "Problem Solving", "Leadership", "Agile", "Scrum",
    "Data Analysis", "Excel", "Power BI", "Tableau",
]

_ALIASES: dict[str, str] = {
    "node": "Node.js",
    "nodejs": "Node.js",
    "nextjs": "Next.js",
    "postgres": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "tailwind": "Tailwind CSS",
    "tailwindcss": "Tailwind CSS",
    "rest": "REST API",
    "restapi": "REST API",
    "ml": "Machine Learning",
    "dsa": "Data Structures",
    "cicd": "CI/CD",
    "gcp": "Google Cloud",
    "k8s": "Kubernetes",
}

_SECTION_WORDS = [
    "summary", "skills", "experience", "education", "projects", "certifications",
    "achievements", "languages", "interests", "publications", "awards", "work experience",
    "technical skills", "professional experience",
]


def _contains(needle: str, haystack_lower: str) -> bool:
    return re.search(r"(?<![a-z0-9])" + re.escape(needle.lower()) + r"(?![a-z0-9])", haystack_lower) is not None


def extract_skills(text: str) -> list[str]:
    lower = (text or "").lower()
    found: list[str] = []
    for skill in SKILL_LIBRARY:
        if _contains(skill, lower) and skill not in found:
            found.append(skill)
    for alias, canonical in _ALIASES.items():
        if _contains(alias, lower) and canonical not in found:
            found.append(canonical)
    return found


def extract_contact(text: str) -> tuple[str | None, str | None, list[str]]:
    email_match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text or "")
    phone_match = re.search(r"(?:\+\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}", text or "")
    links = sorted(set(re.findall(r"https?://[^\s)]+|(?:www\.)[^\s)]+", text or "")))[:10]
    return (
        email_match.group(0) if email_match else None,
        phone_match.group(0) if phone_match else None,
        links,
    )


def extract_sections(text: str) -> list[str]:
    found: list[str] = []
    for line in (text or "").splitlines():
        cleaned = line.strip().strip("#:- ").lower()
        if cleaned in _SECTION_WORDS and cleaned not in found:
            found.append(cleaned)
    return found


def estimate_years(text: str) -> int | None:
    matches = re.findall(r"(\d{1,2})\s*\+?\s*years?", (text or "").lower())
    values = [int(m) for m in matches if int(m) <= 40]
    return max(values) if values else None


def completeness_score(text: str, skills: list[str], sections: list[str], email, phone) -> float:
    score = 0.0
    if email:
        score += 10
    if phone:
        score += 10
    if text and len(text) > 800:
        score += 15
    score += min(25, len(skills) * 3)
    score += min(25, len(sections) * 5)
    if estimate_years(text) is not None:
        score += 15
    return round(min(100.0, score), 1)


def questions_for_skills(skills: list[str], role: str | None = None) -> list[str]:
    questions: list[str] = []
    for skill in skills[:8]:
        questions.append(f"How have you used {skill} in a real project, and what trade-offs did you face?")
    questions.append("Tell me about the hardest bug or technical decision you have owned end to end.")
    if role:
        questions.append(f"What would your first 90 days look like as a {role}?")
    return questions[:10]


def analyze_resume_text(text: str) -> dict:
    skills = extract_skills(text)
    email, phone, links = extract_contact(text)
    sections = extract_sections(text)
    years = estimate_years(text)
    return {
        "skills": skills,
        "email": email,
        "phone": phone,
        "links": links,
        "sections": sections,
        "years_experience": years,
        "completeness_score": completeness_score(text, skills, sections, email, phone),
        "suggested_questions": questions_for_skills(skills),
        "word_count": len((text or "").split()),
    }


def match_job(resume_skills: list[str], job_description: str) -> dict:
    required = extract_skills(job_description)
    have_lower = {s.lower() for s in resume_skills}
    matched = [s for s in required if s.lower() in have_lower]
    missing = [s for s in required if s.lower() not in have_lower]
    score = round((len(matched) / len(required)) * 100, 1) if required else 0.0
    bonus = [s for s in resume_skills if s not in required][:8]
    return {
        "required_skills": required,
        "matched_skills": matched,
        "missing_skills": missing,
        "extra_skills": bonus,
        "match_score": score,
        "suggested_questions": questions_for_skills(missing[:5] + matched[:3]),
    }
