"""Aggregate APIRouter v1."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    audit,
    auth,
    consultations,
    dictation,
    feedback,
    governance,
    masks,
    model_registry,
    notifications,
    operations,
    pacs,
    quarantine,
    reports,
    report_messages,
    series,
    sign_off,
    studies,
    study_intake,
    users,
)

api_router = APIRouter(responses={
    500: {"description": "Unexpected server error", "content": {"text/plain": {"schema": {"type": "string"}}}},
})
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(studies.router)
api_router.include_router(series.router)
api_router.include_router(study_intake.router)
api_router.include_router(masks.router)
api_router.include_router(sign_off.router)
api_router.include_router(reports.router, prefix="/reports")
api_router.include_router(report_messages.router)
api_router.include_router(reports.router, prefix="/Report", include_in_schema=False)
api_router.include_router(consultations.router)
api_router.include_router(feedback.router)
api_router.include_router(governance.router)
api_router.include_router(operations.router)
api_router.include_router(model_registry.router)
api_router.include_router(pacs.router)
api_router.include_router(quarantine.router)
api_router.include_router(audit.router)
api_router.include_router(notifications.router)
api_router.include_router(dictation.router)

api_router.include_router(admin.router)
