from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal
from app.db import state as store
from app.schemas.clinical_schema import ClinicalFeedbackRequest, TreatmentPlanRequest

router = APIRouter(prefix="/feedback", tags=["feedback"])


@router.post("/{study_id}/treatment")
def save_treatment(
    study_id: str,
    body: TreatmentPlanRequest,
    user: CurrentUser = Depends(require_roles("physician")),
):
    with SessionLocal.begin() as db:
        study = db.execute(
            text("""
                SELECT s.study_id
                FROM study s
                JOIN report r ON r.study_id = s.study_id AND r.status = 'SIGNED'
                WHERE s.external_id = :study_id OR s.accession_no = :study_id
                LIMIT 1
            """),
            {"study_id": study_id},
        ).scalar_one_or_none()
        if not study:
            raise HTTPException(status_code=404, detail="Signed study not found")
        user_id = db.execute(
            text("SELECT user_id FROM app_user WHERE username = :username"),
            {"username": user.username},
        ).scalar_one()
        db.execute(
            text("""
                INSERT INTO clinical_feedback(study_id, author_id, treatment_decision, comments)
                VALUES (:study_id, :user_id, :treatment, :comments)
            """),
            {
                "study_id": study,
                "user_id": user_id,
                "treatment": body.treatment,
                "comments": body.note,
            },
        )
    store.audit("TREATMENT_PLAN", user.username, study_id)
    return {"treatment": body.treatment, "treatment_note": body.note, "by": user.username}


@router.post("/{study_id}/clinical")
def save_clinical_feedback(
    study_id: str,
    body: ClinicalFeedbackRequest,
    user: CurrentUser = Depends(require_roles("physician")),
):
    with SessionLocal.begin() as db:
        study = db.execute(
            text("""
                SELECT study_id FROM study
                WHERE external_id = :study_id OR accession_no = :study_id
                LIMIT 1
            """),
            {"study_id": study_id},
        ).scalar_one_or_none()
        if not study:
            raise HTTPException(status_code=404, detail="Study not found")
        report = db.execute(
            text("""
                SELECT 1 FROM report
                WHERE study_id = :study_id AND status = 'SIGNED'
                LIMIT 1
            """),
            {"study_id": study},
        ).first()
        if not report:
            raise HTTPException(status_code=409, detail="Clinical feedback requires a signed report")
        user_id = db.execute(
            text("SELECT user_id FROM app_user WHERE username = :username"),
            {"username": user.username},
        ).scalar_one()
        db.execute(
            text("""
                INSERT INTO clinical_feedback(
                    study_id, author_id, clinical_utility_rating, treatment_decision, comments
                )
                VALUES (:study_id, :user_id, :clinical_utility, :treatment, :comments)
            """),
            {
                "study_id": study,
                "user_id": user_id,
                "clinical_utility": body.clinical_utility,
                "treatment": body.treatment,
                "comments": body.note,
            },
        )
    store.audit("CLINICAL_FEEDBACK", user.username, study_id)
    return {
        "clinical_note": body.note,
        "treatment": body.treatment,
        "clinical_utility": body.clinical_utility,
        "by": user.username,
    }


@router.get("/{study_id}")
def get_feedback(study_id: str, user: CurrentUser = Depends(require_roles("physician", "hod"))):
    with SessionLocal() as db:
        row = db.execute(
            text("""
                SELECT f.comments, f.treatment_decision, f.clinical_utility_rating,
                       u.username, f.created_at
                FROM clinical_feedback f
                LEFT JOIN app_user u ON u.user_id = f.author_id
                JOIN study s ON s.study_id = f.study_id
                WHERE s.external_id = :study_id OR s.accession_no = :study_id
                ORDER BY f.created_at DESC
                LIMIT 1
            """),
            {"study_id": study_id},
        ).mappings().first()
    if not row:
        return {}
    return {
        "clinical_note": row["comments"],
        "treatment": row["treatment_decision"],
        "clinical_utility": row["clinical_utility_rating"],
        "by": row["username"],
        "created_at": row["created_at"].isoformat(),
    }
