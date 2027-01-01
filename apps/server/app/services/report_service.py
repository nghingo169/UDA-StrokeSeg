from fastapi import HTTPException

from app.core.config import settings
from app.db import domain


def draft_report(study_id: str) -> dict:
    study = domain.get_study(study_id)
    if not study:
        raise HTTPException(status_code=404, detail="Study not found")
    note = study.get("clinical_note_draft", {}).get("note", "") if isinstance(study.get("clinical_note_draft"), dict) else ""
    return {"study_id": study_id, "watermark": "DRAFT", "note": note, "volume_ml": study.get("volume"), "mask_version": study.get("mask_version", "System draft 01"), "download_url": f"{settings.api_prefix}/reports/{study_id}/pdf?draft=1"}


def signed_pdf_meta(study_id: str, report_version: int | None = None) -> dict:
    report = domain.get_signed_report(study_id, report_version)
    if not report:
        raise HTTPException(status_code=404, detail="Signed report not found")
    return {
        **report,
        "study_id": study_id,
        "report_version_no": report["report_version"],
        "report_version": f"RPT-{report['report_version']:02d}",
        "download_url": f"{settings.api_prefix}/reports/{study_id}/pdf?report_version={report['report_version']}",
    }
