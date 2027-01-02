"""FastAPI entrypoint for local and Vercel deployments."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.timing import ServerTiming
from app.core.logging import logger
from app.schemas.responses import ServiceInfo

app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="UDA-StrokeSeg API Gateway backed by PostgreSQL. Open `/docs` for Swagger.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    expose_headers=["X-Workspace-Session"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(ServerTiming)
app.include_router(api_router, prefix=settings.api_prefix)


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, exc: RequestValidationError):
    # Model-level validation may carry the entire password and both masks in input.
    issues = [
        {key: error[key] for key in ("loc", "msg", "type")}
        for error in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": issues})


@app.get("/", tags=["service"], response_model=ServiceInfo, summary="Discover API endpoints",
         description="Public links to Swagger, health checks and login.")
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
