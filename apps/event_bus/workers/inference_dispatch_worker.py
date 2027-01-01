"""Consume queued segmentation tasks for one registered notebook checkpoint."""
from __future__ import annotations

import argparse
import os
import re
import time
from math import isfinite
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import quote, urlsplit
from uuid import UUID, uuid4

import httpx
import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

if os.getenv("UDA_RETAINED_WORKER") != "1":
    from apps.ai_pipeline.pipeline.inference.model_loader import LoadedModel, load_model
    from apps.ai_pipeline.pipeline.runner import run_inference

QUEUE = "scientific-strokeseg"
MODALITIES = ("DWI", "ADC", "FLAIR")


def claim(conn: psycopg.Connection, version_id: UUID, study_id: str | None = None) -> dict | None:
    with conn.transaction():
        return conn.execute("""
            WITH next_task AS (
                SELECT t.task_id FROM inference_task t
                JOIN model_version mv ON mv.version_id = t.version_id
                WHERE t.version_id = %(version)s AND t.execution_queue = %(queue)s
                  AND (%(study)s::uuid IS NULL OR t.study_id=%(study)s::uuid)
                  AND mv.deployment_status IN ('ACTIVE', 'DEPLOYED')
                  AND (COALESCE(mv.hyperparameters->>'demo_only','false') <> 'true'
                       OR mv.hyperparameters->'retained_ids' ? t.study_id::text)
                  AND (t.status = 'QUEUED' OR
                       (t.status = 'RUNNING' AND t.started_at < clock_timestamp() - interval '30 minutes'))
                ORDER BY t.created_at
                FOR UPDATE OF t SKIP LOCKED
                LIMIT 1
            )
            UPDATE inference_task t
            SET status = 'RUNNING', execution_status = 'RUNNING', started_at = clock_timestamp(),
                completed_at = NULL, execution_time = NULL, error_message = NULL
            FROM next_task WHERE t.task_id = next_task.task_id
            RETURNING t.task_id, t.study_id, t.version_id, t.started_at,
                      t.output_metadata->>'mode' AS mode
        """, {"version": version_id, "queue": QUEUE, "study": study_id}).fetchone()


def read_source_keys(conn: psycopg.Connection, study_id: UUID) -> dict[str, str]:
    keys = {}
    for row in conn.execute("""
        SELECT DISTINCT ON (modality) modality, object_key
        FROM (
            SELECT upper(btrim(COALESCE(NULLIF(btrim(se.sequence_type), ''), se.modality))) AS modality,
                   btrim(so.object_key) AS object_key, se.series_number, se.series_id, so.storage_object_id
            FROM series se JOIN storage_object so ON so.series_id = se.series_id
            WHERE se.study_id = %s AND NULLIF(btrim(so.object_key), '') IS NOT NULL
        ) sources
        WHERE modality IN ('DWI', 'ADC', 'FLAIR')
        ORDER BY modality, series_number NULLS LAST, series_id, storage_object_id
    """, (study_id,)).fetchall():
        key = PurePosixPath(row["object_key"])
        if key.is_absolute() or ".." in key.parts or ":" in str(key) or chr(92) in str(key) or not key.name.endswith(".nii.gz"):
            raise ValueError(f"Invalid storage key for {row['modality']}.")
        keys[row["modality"]] = str(key)
    missing = set(MODALITIES) - keys.keys()
    if missing:
        raise ValueError(f"Missing stored sequences: {', '.join(sorted(missing))}.")
    return keys


def materialize_inputs(keys: dict, scratch: Path, source_root: Path | None, source_url: str | None) -> list[Path]:
    if source_root is not None:
        paths = [(source_root / keys[modality]).resolve() for modality in MODALITIES]
        if any(not path.is_relative_to(source_root) or not path.is_file() for path in paths):
            raise ValueError("A source NIfTI is unavailable in the configured input directory.")
        return paths

    assert source_url is not None
    paths = []
    with httpx.Client(timeout=60, follow_redirects=False) as client:
        for modality in MODALITIES:
            path = scratch / f"{modality}.nii.gz"
            url = f"{source_url}/{quote(keys[modality], safe='/')}"
            with client.stream("GET", url) as response:
                if response.status_code != 200:
                    raise ValueError(f"The configured source returned HTTP {response.status_code} for {modality}.")
                with path.open("wb") as stream:
                    for chunk in response.iter_bytes():
                        stream.write(chunk)
            paths.append(path)
    return paths


def finish(conn: psycopg.Connection, task: dict, artifact_key: str, artifact_url: str, metrics: dict) -> bool:
    with conn.transaction():
        study = conn.execute("""
            SELECT status, clinical_data->>'case_state' AS case_state FROM study WHERE study_id = %(study_id)s FOR UPDATE
        """, task).fetchone()
        approved = conn.execute("""
            SELECT version_tag FROM model_version WHERE version_id = %(version_id)s
                AND deployment_status IN ('ACTIVE', 'DEPLOYED')
                AND lower(hyperparameters->>'checkpoint_sha256') = %(sha256)s
                AND (COALESCE(hyperparameters->>'demo_only','false') <> 'true'
                     OR hyperparameters->'retained_ids' ? %(study_id)s::text)
            FOR UPDATE
        """, {**task, "sha256": metrics["checkpoint_sha256"]}).fetchone()
        if approved is None:
            raise ValueError("The registered checkpoint changed or was deactivated during inference.")
        has_review = conn.execute("""
            SELECT EXISTS (SELECT 1 FROM report WHERE study_id = %(study_id)s AND status = 'SIGNED')
                OR EXISTS (SELECT 1 FROM segmentation_mask WHERE study_id = %(study_id)s
                    AND (mask_type = 'HUMAN_REVISION' OR parent_mask_id IS NOT NULL OR approval_status = 'APPROVED')
                    AND mask_type <> 'DATASET_REFERENCE') AS value
        """, task).fetchone()["value"]
        comparison = task.get("mode") == "comparison"
        if not comparison and (has_review or "SignedOff" in (study["status"], study["case_state"])):
            raise ValueError("The study was reviewed before inference finished.")
        metrics = {**metrics, "mode": "comparison" if comparison else "primary"}

        completed = conn.execute("""
            UPDATE inference_task SET status = 'COMPLETED', execution_status = 'COMPLETED',
                completed_at = clock_timestamp(), execution_time = extract(epoch from clock_timestamp() - started_at),
                output_metadata = %(output_metadata)s
            WHERE task_id = %(task_id)s AND status = 'RUNNING' AND started_at = %(started_at)s
            RETURNING task_id
        """, {**task, "output_metadata": Jsonb({**metrics, "artifact_key": artifact_key, "mask_url": artifact_url})}).fetchone()
        if completed is None:
            return False
        publish_completion(conn,task,metrics["mode"])
        if comparison:
            # A comparison is an independent artifact. Never make it a review candidate.
            conn.execute("""
                INSERT INTO audit_log(study_id,action,entity_type,entity_id,payload_snapshot)
                VALUES (%(study_id)s,'INFERENCE_COMPLETED','inference_task',%(task_id)s,%(payload)s)
            """, {**task, "payload": Jsonb({"mode":"comparison","checkpoint_sha256":metrics["checkpoint_sha256"]})})
            return True

        mask = conn.execute("""
            INSERT INTO segmentation_mask(study_id, task_id, version_id, mask_type, version_no, object_key, approval_status)
            VALUES (%(study_id)s, %(task_id)s, %(version_id)s, 'AI_DRAFT',
                (SELECT COALESCE(MAX(version_no), 0) + 1 FROM segmentation_mask
                 WHERE study_id = %(study_id)s AND mask_type = 'AI_DRAFT'),
                %(artifact_url)s, 'DRAFT')
            RETURNING mask_id, version_no
        """, {**task, "artifact_url": artifact_url}).fetchone()
        conn.execute("""
            INSERT INTO lesion_measurement(mask_id, measurement_no, lesion_volume, cluster_count, laterality,
                                           vascular_territory, diameter, surface_area)
            VALUES (%(mask_id)s, 1, %(lesion_volume_ml)s, %(cluster_count)s, %(laterality)s,
                    %(vascular_territory)s, %(diameter_mm)s, %(surface_area_mm2)s)
        """, {**mask, **metrics})
        conn.execute("""
            INSERT INTO diagnostic_suggestion(study_id,mask_id,measurement_no,suggested_text)
            VALUES (%(study_id)s,%(mask_id)s,1,%(suggested_text)s)
        """, {**task, **mask, **metrics})
        conn.execute("""
            UPDATE study SET status = CASE WHEN status IN ('Critical', 'Priority', 'Routine')
                    THEN status ELSE 'AwaitingReview' END,
                clinical_data = (COALESCE(clinical_data, '{}'::jsonb) - ARRAY['confidence', 'dice_score', 'threshold', 'diameter_mm',
                    'surface_area_mm2']) || %(review_metadata)s || jsonb_build_object(
                    'findings', (CASE WHEN jsonb_typeof(clinical_data->'findings') = 'object'
                        THEN clinical_data->'findings' ELSE '{}'::jsonb END)
                        || jsonb_build_object('automated_measurements', %(automated)s)),
                updated_at = now()
            WHERE study_id = %(study_id)s
        """, {**task, "automated": Jsonb({**metrics["automated_measurements"], "mask_id": str(mask["mask_id"])}),
            "review_metadata": Jsonb({
            "diameter_mm": metrics["diameter_mm"], "surface_area_mm2": metrics["surface_area_mm2"],
            "case_state": "AwaitingReview", "mask_version": f"AI draft {mask['version_no']:02d}",
            "progress": "waiting", "threshold": metrics["threshold"], "model_version": approved["version_tag"],
            "volume": metrics["lesion_volume_ml"], "clusters": metrics["cluster_count"],
            "side": metrics["laterality"], "territory": metrics["vascular_territory"],
        })})
        conn.execute("""
            UPDATE quarantine_log q SET resolved_at=now(),resolved_by=t.triggered_by
            FROM inference_task t WHERE q.retry_task_id=t.task_id AND t.task_id=%(task_id)s
              AND q.resolved_at IS NULL
        """, task)
        conn.execute("""
            INSERT INTO audit_log(study_id, action, entity_type, entity_id, payload_snapshot)
            VALUES (%(study_id)s, 'INFERENCE_COMPLETED', 'inference_task', %(task_id)s, %(payload)s)
        """, {**task, "payload": Jsonb({"mask_id": str(mask["mask_id"]), "checkpoint_sha256": metrics["checkpoint_sha256"]})})
        return True


def publish_completion(conn, task, mode):
    """Update the workspace event feed in the same transaction as the task."""
    conn.execute("""
        INSERT INTO app_state(state_key,state) VALUES ('domain_events','{"events":[]}')
        ON CONFLICT DO NOTHING
    """)
    feed = conn.execute("SELECT state FROM app_state WHERE state_key='domain_events' FOR UPDATE").fetchone()["state"]
    row = conn.execute("""
        SELECT s.external_id,t.completed_at FROM study s JOIN inference_task t USING(study_id)
        WHERE task_id=%s
    """, (task["task_id"],)).fetchone()
    event = {"topic":"InferenceCompleted","ts":row["completed_at"].isoformat(),
             "payload":{"accession":row["external_id"],"task_id":str(task["task_id"]),"mode":mode}}
    feed["events"] = [event, *feed.get("events", [])][:100]
    conn.execute("UPDATE app_state SET state=%s,updated_at=now() WHERE state_key='domain_events'",(Jsonb(feed),))


def process(conn: psycopg.Connection, task: dict, model: LoadedModel, args: argparse.Namespace) -> bool:
    attempt_id = uuid4()
    key = f"{task['task_id']}/{attempt_id}/mask.nii.gz"
    path = args.artifact_dir / key
    url = f"{args.artifact_base_url}/{key}"
    try:
        keys = read_source_keys(conn, task["study_id"])
        with TemporaryDirectory() as scratch:
            paths = materialize_inputs(keys, Path(scratch), args.input_root, args.source_base_url)
            from apps.ai_pipeline.pipeline.clinical_output import enrich
            metrics = enrich(path, run_inference(model, *paths, path), source_paths=paths)
        completed = finish(conn, task, key, url, metrics)
    except Exception as error:
        # Keep the artifact if the commit succeeded but the connection dropped before acknowledgment.
        with conn.transaction():
            failed = conn.execute("""
                UPDATE inference_task SET status = 'FAILED', execution_status = 'FAILED',
                    completed_at = clock_timestamp(), execution_time = extract(epoch from clock_timestamp() - started_at),
                    error_message = %(message)s
                WHERE task_id = %(task_id)s AND status = 'RUNNING' AND started_at = %(started_at)s
                RETURNING task_id
            """, {**task, "message": str(error)[:500]}).fetchone()
        if failed is not None:
            path.unlink(missing_ok=True)
        print(f"{task['task_id']}: {type(error).__name__}: {error}", flush=True)
        return False
    if not completed:
        path.unlink(missing_ok=True)
    else:
        print(f"{task['task_id']}: COMPLETED ({metrics['lesion_voxels']} lesion voxels)", flush=True)
    return completed


def http_base(value: str) -> str:
    parts = urlsplit(value)
    if parts.scheme not in {"http", "https"} or not parts.hostname or parts.username or parts.password or parts.query or parts.fragment:
        raise argparse.ArgumentTypeError("Expected an HTTP(S) base URL without credentials, query, or fragment.")
    return value.rstrip("/")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--model-version-id", type=UUID, required=True)
    parser.add_argument("--artifact-dir", type=Path, required=True)
    parser.add_argument("--artifact-base-url", type=http_base, required=True)
    parser.add_argument("--device", default="auto")
    parser.add_argument("--poll-seconds", type=float, default=0, help="Zero processes one queued task and exits")
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--input-root", type=lambda value: Path(value).resolve())
    source.add_argument("--source-base-url", type=http_base)
    args = parser.parse_args()
    if not isfinite(args.poll_seconds) or args.poll_seconds < 0:
        parser.error("--poll-seconds must be nonnegative.")
    dsn = os.environ.get("UDA_DATABASE_URL")
    if not dsn:
        parser.error("Set UDA_DATABASE_URL explicitly for the target database.")
    dsn = dsn.replace("postgresql+psycopg://", "postgresql://", 1)
    with psycopg.connect(dsn, autocommit=True, row_factory=dict_row) as conn:
        conn.execute("SET search_path = app_runtime, public")
        version = conn.execute("""
            SELECT hyperparameters->>'checkpoint_sha256' AS checksum FROM model_version
            WHERE version_id = %s AND deployment_status IN ('ACTIVE', 'DEPLOYED')
        """, (args.model_version_id,)).fetchone()
        checksum = version["checksum"] if version else None
        if not checksum or not re.fullmatch("[a-fA-F0-9]{64}", checksum):
            raise SystemExit("The active model version must have a registered checkpoint_sha256.")
        model = load_model(args.checkpoint, args.device, checksum)
        if model.smoke_test:
            raise SystemExit("Smoke-test checkpoints are only supported by the local inference runner.")
        last_beat = None
        while True:
            if last_beat is None or time.monotonic() - last_beat > 30:
                gpu = None
                if model.device.type == "cuda":
                    import torch
                    free, total = torch.cuda.mem_get_info(model.device)
                    gpu = round(100 * (1 - free / total))
                conn.execute("""
                    INSERT INTO app_state(state_key,state) VALUES ('inference_worker',%s)
                    ON CONFLICT(state_key) DO UPDATE SET state=excluded.state,updated_at=now()
                """, (Jsonb({"version": str(args.model_version_id), "gpu": gpu}),))
                last_beat = time.monotonic()
            task = claim(conn, args.model_version_id)
            if task is not None:
                if not process(conn, task, model, args) and not args.poll_seconds:
                    raise SystemExit(1)
            elif args.poll_seconds:
                time.sleep(args.poll_seconds)
            else:
                print("No queued task for this model version.", flush=True)
            if not args.poll_seconds:
                break


if __name__ == "__main__":
    main()
