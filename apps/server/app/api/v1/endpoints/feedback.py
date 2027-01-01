from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal
from app.db import state as store
from app.db.study_lookup import resolve_study_uuid
from app.schemas.clinical_schema import ClinicalFeedbackRequest, TreatmentPlanRequest

router = APIRouter(prefix="/feedback", tags=["feedback"])


@router.post(
    "/{study_id}/treatment",
    summary="Record a treatment plan",
    description="Physicians can add and audit treatment decisions for signed studies.",
    response_model=out.Treatment,
    responses=out.errors(401, 403, 404, 503),
)
def save_treatment(
    study_id: str,
    body: TreatmentPlanRequest,
    user: CurrentUser = Depends(require_roles("physician")),
):
    with SessionLocal.begin() as db:
        study = resolve_study_uuid(db, study_id)
        if study is None or not db.execute(text("""
            SELECT EXISTS (SELECT 1 FROM report WHERE study_id = :id AND status = 'SIGNED')
        """), {"id": study}).scalar_one():
            raise HTTPException(status_code=404, detail="Signed study not found")
        user_id = db.execute(
            text("SELECT user_id FROM app_user WHERE username = :username"),
            {"username": user.username},
        ).scalar_one()
        db.execute(
            text("""
                INSERT INTO clinical_feedback(study_id, mask_id, author_id, treatment_decision, comments)
                SELECT study_id, approved_mask_id, :user_id, :treatment, :comments FROM report
                WHERE study_id=:study_id AND status='SIGNED' ORDER BY report_version DESC LIMIT 1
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


@router.post(
    "/{study_id}/clinical",
    summary="Record clinical feedback",
    description="Physicians can rate a signed study. The submission is audited.",
    response_model=out.Feedback,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 409, 503),
)
def save_clinical_feedback(
    study_id: str,
    body: ClinicalFeedbackRequest,
    user: CurrentUser = Depends(require_roles("physician")),
):
    with SessionLocal.begin() as db:
        study = resolve_study_uuid(db, study_id)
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
                    study_id, mask_id, author_id, clinical_utility_rating, treatment_decision, comments
                )
                SELECT study_id, approved_mask_id, :user_id, :clinical_utility, :treatment, :comments
                FROM report WHERE study_id=:study_id AND status='SIGNED' ORDER BY report_version DESC LIMIT 1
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


@router.get(
    "/{study_id}",
    summary="Read the latest clinical feedback",
    description="Physicians and department heads receive the latest entry or an empty object.",
    response_model=out.Feedback,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 503),
)
def get_feedback(study_id: str, user: CurrentUser = Depends(require_roles("physician", "hod"))):
    with SessionLocal() as db:
        study = resolve_study_uuid(db, study_id)
        row = db.execute(text("""
            SELECT f.comments, f.treatment_decision, f.clinical_utility_rating,
                   u.username, f.created_at
            FROM clinical_feedback f
            LEFT JOIN app_user u ON u.user_id = f.author_id
            WHERE f.study_id = :study_id
            ORDER BY f.created_at DESC
            LIMIT 1
        """), {"study_id": study}).mappings().first() if study else None
    if not row:
        return {}
    return {
        "clinical_note": row["comments"],
        "treatment": row["treatment_decision"],
        "clinical_utility": row["clinical_utility_rating"],
        "by": row["username"],
        "created_at": row["created_at"].isoformat(),
    }
