"""Shared transactional guards for ordinary intake and quarantine retries."""
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import text

from app.db.study_lookup import resolve_study_uuid


# Only internal SQL identifiers are interpolated. Study values remain bound.
_ELIGIBLE = """
    deployment_status IN ('ACTIVE','DEPLOYED')
    AND hyperparameters->>'checkpoint_sha256' ~ '^[a-fA-F0-9]{{64}}$'
    AND (
        (coalesce(hyperparameters->>'demo_only','false') = 'false'
         AND coalesce(hyperparameters->>'local_demo_only','false') = 'false')
        OR (jsonb_typeof(hyperparameters->'retained_ids') = 'array'
            AND hyperparameters->'retained_ids' ? CAST({study} AS text))
    )
"""


def has_review(db, study_id: UUID) -> bool:
    return db.execute(text("""
        SELECT EXISTS (SELECT 1 FROM report WHERE study_id = :study AND status = 'SIGNED')
            OR EXISTS (
                SELECT 1 FROM segmentation_mask WHERE study_id = :study
                AND (parent_mask_id IS NOT NULL OR approval_status = 'APPROVED' OR mask_type = 'HUMAN_REVISION')
                AND mask_type <> 'DATASET_REFERENCE'
            )
    """), {"study": study_id}).scalar_one()


def enqueue(db, study_id: str, version_id: UUID, actor: str):
    study_uuid = resolve_study_uuid(db, study_id)
    study = db.execute(text("""
        SELECT study_id, status, clinical_data->>'case_state' AS case_state
        FROM study WHERE study_id = :key FOR UPDATE
    """), {"key": study_uuid}).mappings().first() if study_uuid else None
    if study is None:
        raise HTTPException(status_code=404, detail="Study not found")
    params = {"study": study["study_id"], "version": version_id, "actor": actor}
    if has_review(db, study["study_id"]) or "SignedOff" in (study["status"], study["case_state"]):
        raise HTTPException(status_code=409, detail="Study already has a reviewed mask or signed report")
    approved = db.scalar(text(f"""
        SELECT 1 FROM model_version WHERE version_id = :version
        AND {_ELIGIBLE.format(study=':study')} FOR SHARE
    """), params)
    if not approved:
        raise HTTPException(status_code=409, detail="Select an active model version with a registered checkpoint")
    active = db.execute(text("""
        SELECT task_id, status, version_id FROM inference_task
        WHERE study_id = :study AND status IN ('QUEUED', 'RUNNING')
        ORDER BY created_at DESC LIMIT 1
    """), params).mappings().first()
    if active is not None:
        if active["version_id"] != version_id:
            raise HTTPException(status_code=409, detail="A different model version is already queued for this study")
        return {"task_id": active["task_id"], "status": active["status"]}
    if not stored_sequences(db, study["study_id"]):
        raise HTTPException(status_code=409, detail="The study needs stored DWI, ADC and FLAIR")
    return _insert_task(db, params)


_STORED = """
        SELECT count(DISTINCT upper(btrim(COALESCE(NULLIF(btrim(se.sequence_type), ''), se.modality)))) FROM series se
        JOIN storage_object so ON so.series_id = se.series_id
        WHERE se.study_id = {study}
          AND upper(btrim(COALESCE(NULLIF(btrim(se.sequence_type), ''), se.modality))) IN ('DWI', 'ADC', 'FLAIR')
          AND NULLIF(btrim(so.object_key), '') IS NOT NULL
"""


def stored_sequences(db, study_id: UUID) -> bool:
    return db.scalar(text(_STORED.format(study=":study")), {"study": study_id}) == 3


def _insert_task(db, params):
    task = db.execute(text("""
        INSERT INTO inference_task(
            study_id, version_id, status, execution_status, execution_queue, triggered_by, input_modalities
        )
        VALUES (:study, :version, 'QUEUED', 'QUEUED', 'scientific-strokeseg',
            (SELECT user_id FROM app_user WHERE username = :actor), '["DWI","ADC","FLAIR"]')
        RETURNING task_id, status
    """), params).mappings().one()
    return dict(task)


_PENDING = """
    ((s.status IN ('Validated','Critical','Priority','Routine')
      AND coalesce(s.clinical_data->>'case_state','') IN ('','Validated','InProgress'))
     OR (s.status='AwaitingReview' AND s.clinical_data->>'case_state'='AwaitingReview'
         AND s.clinical_data->>'pending_storage'='true'))
    AND NOT EXISTS (SELECT FROM quarantine_log WHERE study_id=s.study_id AND resolved_at IS NULL)
    AND NOT EXISTS (SELECT FROM report WHERE study_id=s.study_id)
    AND NOT EXISTS (SELECT FROM inference_task WHERE study_id=s.study_id AND status <> 'REFERENCE_IMPORT')
    AND NOT EXISTS (SELECT FROM segmentation_mask WHERE study_id=s.study_id AND mask_type <> 'DATASET_REFERENCE')
"""


def enqueue_pending(db, limit: int) -> int:
    """Revisit validated studies after storage arrives, even after event eviction."""
    accessions = db.scalars(text(f"""
        SELECT s.external_id FROM study s WHERE {_PENDING}
          AND ({_STORED.format(study='s.study_id')})=3
          AND (SELECT count(*) FROM model_version WHERE {_ELIGIBLE.format(study='s.study_id')})=1
        ORDER BY s.updated_at, s.study_id LIMIT :limit FOR UPDATE OF s SKIP LOCKED
    """), {"limit": limit}).all()
    return sum(route_validated(db, accession) == "queued" for accession in accessions)


def route_validated(db, accession: str, *, actor: str | None = None, manual_fallback: bool = False):
    """Serialize validation retries with explicit enqueue, completion and review."""
    study = db.execute(text(f"""
        SELECT study_id, clinical_data->>'created_by' AS creator, status FROM study s
        WHERE external_id=:key AND {_PENDING}
        FOR UPDATE
    """), {"key": accession}).mappings().first()
    if not study:
        return None
    uid = study["study_id"]
    stored = stored_sequences(db, uid)
    if stored:
        versions = db.scalars(text(f"""
            SELECT version_id FROM model_version WHERE {_ELIGIBLE.format(study=':study')}
            LIMIT 2 FOR SHARE
        """), {"study": uid}).all()
        if len(versions) == 1:
            _insert_task(db, {"study": uid, "version": versions[0], "actor": actor or study["creator"]})
            if study["status"] == "AwaitingReview":
                db.execute(text("UPDATE study SET clinical_data=clinical_data-'pending_storage' WHERE study_id=:id"),
                           {"id": uid})
            return "queued"
    if manual_fallback and db.scalar(text("""
        UPDATE study SET status='AwaitingReview', updated_at=now(),
            clinical_data=clinical_data || jsonb_build_object('case_state','AwaitingReview',
                                                              'pending_storage',CAST(:pending AS boolean))
        WHERE study_id=:study AND status='Validated'
          AND (SELECT count(DISTINCT sequence_type) FROM series WHERE study_id=:study
               AND sequence_type IN ('DWI','ADC','FLAIR'))=3
        RETURNING study_id
    """), {"study": uid, "pending": not stored}):
        return "manual"
    return None
