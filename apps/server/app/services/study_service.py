from fastapi import HTTPException, status

from app.db import state as store
from app.db import domain


def list_studies(priority: str | None = None, query: str | None = None) -> list[dict]:
    return domain.list_studies(priority, query)


def list_signed() -> list[dict]:
    studies = [study for study in domain.list_studies("SignedOff") if study["report_version"] is not None]
    for study in studies:
        study.pop("clinical_note_draft", None)
    return studies


def get_study(study_id: str) -> dict:
    study = domain.get_study(study_id)
    if not study:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study not found")
    return study

def save_note(study_id: str, note: str, source: str, actor: str) -> dict:
    if not domain.get_study(study_id):
        raise HTTPException(status_code=404, detail="Study not found")
    saved = {"note": note, "source": source, "updated_by": actor}
    domain.update_study(study_id, clinical={"clinical_note_draft": saved})
    store.audit("NOTE_SAVE", actor, study_id)
    return saved
