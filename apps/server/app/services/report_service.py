from fastapi import HTTPException

from app.db import domain


def draft_report(study_id: str) -> dict:
    study = domain.get_study(study_id)
    if not study:
        raise HTTPException(status_code=404, detail="Study not found")
    note = study.get("clinical_note_draft", {}).get("note", "") if isinstance(study.get("clinical_note_draft"), dict) else ""
    return {"study_id": study_id, "watermark": "DRAFT", "note": note, "volume_ml": study.get("volume"), "mask_version": study.get("mask_version", "System draft 01"), "download_url": f"/api/v1/Report/{study_id}/pdf?draft=1"}


def signed_pdf_meta(study_id: str) -> dict:
    report = domain.get_report(study_id, "SIGNED")
    if not report:
        raise HTTPException(status_code=404, detail="Signed report not found")
    return {"study_id": study_id, "signer": report.get("signer", ""), "signed": report.get("signed", ""), "report_version": f"RPT-{report.get('report_version', 1):02d}", "download_url": f"/api/v1/Report/{study_id}/pdf"}
