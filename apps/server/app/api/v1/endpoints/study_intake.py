from typing import Literal
from uuid import UUID
from fastapi import APIRouter, Depends, Response
from pydantic import AwareDatetime, BaseModel

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.services import study_intake_service

router = APIRouter(prefix="/study-intake", tags=["study-intake"])


class IntakeBody(BaseModel):
    accession: str
    ordering_physician_id: UUID | None = None
    scanner_id: UUID | None = None
    acquired_at: AwareDatetime | None = None
    series: list[str]
    priority: Literal["Critical", "Priority", "Routine"] | None = None


@router.post(
    "",
    summary="Validate incoming MRI sequences",
    description="IT or radiologists submit an accession. Create a quarantine record for missing sequences, otherwise upsert the study and publish StudyValidated. Both outcomes are audited.",
    response_model=out.ValidatedStudy | out.QuarantinedStudy,
    status_code=201,
    response_description="Study or quarantine record created",
    responses={**out.errors(401, 403, 409, 503), 200: {"model": out.ValidatedStudy, "description": "Existing accession updated"}},
)
def intake(body: IntakeBody, response: Response, user: CurrentUser = Depends(require_roles("it", "radiologist"))):
    result, created = study_intake_service.intake_study(
        body.accession, body.series, user.username, body.priority,
        ordering_physician_id=body.ordering_physician_id, scanner_id=body.scanner_id, acquired_at=body.acquired_at,
    )
    if not created:
        response.status_code = 200
    return result
