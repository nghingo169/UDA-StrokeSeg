"""FastAPI entrypoint for local and Vercel deployments."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.logging import logger

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="UDA-StrokeSeg API Gateway backed by PostgreSQL. Open `/docs` for Swagger.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.api_prefix)


@app.get("/")
def root():
    return {
        "service": settings.app_name,
        "docs": "/docs",
        "health": f"{settings.api_prefix}/operations/health",
        "mode": "database",
        "hint": "POST /api/v1/auth/login with {username, password, role}",
    }


@app.on_event("startup")
def on_startup():
    logger.info("UDA-StrokeSeg API ready - Swagger at /docs")
