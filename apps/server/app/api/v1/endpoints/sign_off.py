from fastapi import APIRouter, Depends

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.schemas.clinical_schema import SignOffCorrectionRequest, SignOffRequest
from app.services import sign_off_service

router = APIRouter(prefix="/sign-offs", tags=["sign-off"])


@router.post(
    "/{study_id}",
    summary="Sign a diagnostic report",
    description="Radiologists must attest and re-enter their password. Saves an immutable release or returns an identical prior receipt.",
    response_model=out.SignOffResult,
    response_model_exclude_unset=True,
    responses=out.errors(400, 401, 403, 404, 409, 422, 503),
)
def sign_off(
    study_id: str,
    body: SignOffRequest,
    user: CurrentUser = Depends(require_roles("radiologist")),
):
    return sign_off_service.sign_off(
        study_id,
        body,
        user.username,
        user.display_name,
    )


@router.post(
    "/{study_id}/corrections",
    summary="Append a signed report correction",
    description="The current radiologist signer must confirm their password, attest and supply a reason. A stale expected_report_version conflicts.",
    response_model=out.SignOffResult,
    response_model_exclude_unset=True,
    responses=out.errors(400, 401, 403, 404, 409, 422, 503),
)
def correct_report(
    study_id: str,
    body: SignOffCorrectionRequest,
    user: CurrentUser = Depends(require_roles("radiologist")),
):
    return sign_off_service.sign_off(study_id, body, user.username, user.display_name)
