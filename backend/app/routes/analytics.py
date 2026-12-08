from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.user import User
from app.schemas.analytics import DashboardAnalytics, PerformanceAnalytics
from app.services.analytics_service import dashboard_analytics, performance_analytics
from app.utils.deps import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/dashboard", response_model=DashboardAnalytics)
def get_dashboard_analytics(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> dict:
    return dashboard_analytics(db, current_user.id)


@router.get("/performance", response_model=PerformanceAnalytics)
def get_performance_analytics(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> dict:
    return performance_analytics(db, current_user.id)
