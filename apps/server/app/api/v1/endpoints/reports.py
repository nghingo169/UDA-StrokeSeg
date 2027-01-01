from fastapi import APIRouter, Depends, HTTPException, Query, Response

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.api.study_access import ClinicalReader, resolve_study_id
from app.db.signed_reports import get_signed_report
from app.db.session import SessionLocal

from app.services import report_service

router = APIRouter(tags=["reports"])


@router.get(
    "/{study_id}/draft",
    summary="Read a draft report",
    description="Radiologists only. Returns the draft watermark and working note. PDF export is unavailable.",
    response_model=out.DraftReport,
    responses=out.errors(401, 403, 404, 503),
)
def draft(study_id: str, _user: CurrentUser = Depends(require_roles("radiologist"))):
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
    return report_service.draft_report(str(study_uuid))


@router.get(
    "/{study_id}",
    summary="Read a signed report version",
    description="Radiologists and physicians can read a signed snapshot. Omit report_version for the latest release.",
    response_model=out.SignedReport,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 503),
)
def signed(study_id: str, response: Response, _user: ClinicalReader, report_version: int | None = Query(None, ge=1)):
    response.headers["Cache-Control"] = "private, no-store"
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
    return report_service.signed_pdf_meta(str(study_uuid), report_version)


@router.get(
    "/{study_id}/pdf",
    summary="Request report PDF export",
    description="Radiologists and physicians can export a specific signed version or the latest release. Draft export is unavailable.",
    response_class=Response,
    responses={**out.errors(401, 403, 404, 501, 503),
               200: {"content": {"application/pdf": {"schema": {"type": "string", "format": "binary"}}}}},
)
def pdf(study_id: str, user: ClinicalReader, draft: bool = False,
        report_version: int | None = Query(None, ge=1)):
    if draft and user.role != "radiologist":
        raise HTTPException(status_code=403, detail="Draft reports require radiologist access")
    if draft:
        raise HTTPException(501, "Draft export is unavailable")
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
    report = get_signed_report(str(study_uuid), report_version, include_document=True)
    if not report and report_version is not None:
        raise HTTPException(404, "Signed report not found")
    if not report or not all(report.get(field) for field in ("id", "signed", "signer")):
        raise HTTPException(501, "Export requires a signed report with a signer and timestamp")
    from app.services.report_pdf import render_report

    return Response(render_report(report), media_type="application/pdf", headers={
        "Cache-Control": "private, no-store",
        "Content-Disposition": f'attachment; filename="report-{study_uuid}-v{report["report_version"]}.pdf"',
    })
