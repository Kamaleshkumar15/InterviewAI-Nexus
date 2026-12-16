"""InterviewAI FastAPI application."""

import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.database.connection import init_db
from app.routes import (
    ai,
    analytics,
    auth,
    coding,
    interviews,
    jobs,
    profile,
    results,
    resume,
    roadmap,
    system_design,
    voice,
    websocket,
)
from app.schemas.common import HealthResponse

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("interviewai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if os.environ.get("VERCEL") and not settings.is_postgres:
        logger.warning(
            "Running on Vercel without a PostgreSQL DATABASE_URL. "
            "Configure DATABASE_URL / POSTGRES_URL for persistent storage."
        )
    elif settings.AUTO_CREATE_TABLES:
        init_db()
        logger.info("Database tables verified")
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "Backend for InterviewAI — AI-powered video interview practice.\n\n"
        "Authenticate with `POST /api/auth/login`, then use the returned bearer token.\n"
        "AI and voice features degrade gracefully to local heuristics when provider keys are absent."
    ),
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"detail": "Validation failed", "errors": jsonable_encoder(exc.errors())},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/", include_in_schema=False)
def root() -> dict:
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", response_model=HealthResponse, tags=["System"])
@app.get("/api/health", response_model=HealthResponse, tags=["System"])
def health() -> dict:
    return {"status": "ok", "app": settings.APP_NAME, "environment": settings.ENVIRONMENT}


api_routers = [
    auth.router,
    profile.router,
    interviews.router,
    ai.router,
    voice.router,
    results.router,
    analytics.router,
    resume.router,
    jobs.router,
    coding.router,
    system_design.router,
    roadmap.router,
]
for api_router in api_routers:
    app.include_router(api_router, prefix="/api")

app.include_router(websocket.router)
