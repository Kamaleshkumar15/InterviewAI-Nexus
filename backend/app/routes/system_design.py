from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.studio import SystemDesign
from app.models.user import User
from app.schemas.studio import SystemDesignCreate, SystemDesignRead, SystemDesignUpdate
from app.utils.deps import get_current_user

router = APIRouter(prefix="/system-design", tags=["System Design"])

EXPECTED = {
    "client": ("Add a client entry point (web/mobile) so the request flow starts somewhere concrete.", "Client / User"),
    "load_balancer": ("Add a load balancer in front of your API tier to discuss horizontal scaling and fault tolerance.", "Load Balancer"),
    "api": ("Add at least one API service tier — interviewers will probe how requests are handled and scaled.", "API Server"),
    "cache": ("Consider a cache (e.g. Redis/CDN) and be ready to explain cache invalidation and hit ratio.", "Cache"),
    "database": ("Add a database and justify SQL vs NoSQL for your access patterns.", "Database"),
    "queue": ("A queue helps decouple async work — mention it if any step can be processed asynchronously.", "Message Queue"),
}


def _feedback(nodes: list) -> tuple[list[str], float]:
    types = {str(n.get("type", "")) for n in nodes if isinstance(n, dict)}
    labels = " ".join(str(n.get("label", "")).lower() for n in nodes if isinstance(n, dict))
    feedback: list[str] = []
    covered = 0
    for key, (message, label) in EXPECTED.items():
        if key in types or label.lower().split(" ")[0] in labels:
            covered += 1
        else:
            feedback.append(message)
    if not nodes:
        feedback.insert(0, "Canvas is empty — add components from the palette to start the design discussion.")
        return feedback, 0.0
    score = round((covered / len(EXPECTED)) * 100, 1)
    if score >= 80:
        feedback.insert(0, "Strong coverage of the standard building blocks — now be ready to discuss bottlenecks and failure modes.")
    elif score >= 50:
        feedback.insert(0, "Good skeleton. Deepen the weakest tier before discussing scaling numbers.")
    else:
        feedback.insert(0, "Start with the request path end-to-end (client → API → data), then layer scale-out pieces.")
    return feedback, score


def _serialize(record: SystemDesign) -> dict:
    feedback, score = _feedback(record.nodes or [])
    return {
        "id": record.id,
        "title": record.title,
        "prompt": record.prompt,
        "nodes": record.nodes,
        "edges": record.edges,
        "notes": record.notes,
        "checklist": record.checklist,
        "feedback": feedback,
        "coverage_score": score,
        "created_at": record.created_at,
        "updated_at": record.updated_at,
    }


def _owned(db: Session, design_id: str, user_id: str) -> SystemDesign:
    record = db.get(SystemDesign, design_id)
    if record is None or record.user_id != user_id:
        raise HTTPException(status_code=404, detail="System design not found.")
    return record


@router.post("", response_model=SystemDesignRead, status_code=status.HTTP_201_CREATED)
def create_design(
    payload: SystemDesignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    record = SystemDesign(
        user_id=current_user.id,
        title=payload.title or "Untitled design",
        prompt=payload.prompt,
        nodes=payload.nodes,
        edges=payload.edges,
        notes=payload.notes,
        checklist=payload.checklist,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return _serialize(record)


@router.get("", response_model=list[SystemDesignRead])
def list_designs(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> list[dict]:
    records = list(
        db.execute(
            select(SystemDesign)
            .where(SystemDesign.user_id == current_user.id)
            .order_by(SystemDesign.updated_at.desc())
            .limit(30)
        ).scalars().all()
    )
    return [_serialize(r) for r in records]


@router.get("/{design_id}", response_model=SystemDesignRead)
def get_design(
    design_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    return _serialize(_owned(db, design_id, current_user.id))


@router.put("/{design_id}", response_model=SystemDesignRead)
def update_design(
    design_id: str,
    payload: SystemDesignUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    record = _owned(db, design_id, current_user.id)
    record.title = payload.title or record.title
    record.prompt = payload.prompt
    record.nodes = payload.nodes
    record.edges = payload.edges
    record.notes = payload.notes
    record.checklist = payload.checklist
    db.add(record)
    db.commit()
    db.refresh(record)
    return _serialize(record)


@router.delete("/{design_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_design(
    design_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    record = _owned(db, design_id, current_user.id)
    db.delete(record)
    db.commit()
