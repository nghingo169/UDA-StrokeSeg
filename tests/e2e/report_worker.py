from argparse import Namespace
from pathlib import Path
from uuid import uuid4

import nibabel as nib
import numpy as np
import psycopg
import torch
from psycopg import sql
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from apps.ai_pipeline.pipeline.inference.model_loader import load_model
from apps.ai_pipeline.pipeline.runner import restore_native_mask
from apps.event_bus.workers.inference_dispatch_worker import QUEUE, claim, process
import os, time, tempfile

torch.set_num_threads(4)
assert os.environ["UDA_ISOLATED_TEST_DB"] == "1"
root = Path("src/data/ISLES-2022").resolve()
output = Path(".cache/uda-inference-smoke").resolve()
checkpoint = output / "scientific_smoke_best.pt"
artifacts = tempfile.TemporaryDirectory()
output = Path(artifacts.name)
model = load_model(checkpoint, "cpu")
assert model.smoke_test
try:
    load_model(checkpoint, "cpu", "0" * 64)
except ValueError as error:
    assert "SHA-256" in str(error)
else:
    raise AssertionError("Checkpoint SHA-256 mismatch was accepted")

expected = np.zeros((7, 8, 9), dtype=np.uint8)
expected[2, 5, 3] = 1
test_grid = nib.Nifti1Image(expected, np.array([[0,-2,0,14],[3,0,0,-9],[0,0,-4,32],[0,0,0,1]], dtype=float))
canonical = nib.as_closest_canonical(test_grid)
prediction = np.asarray(canonical.dataobj)
assert np.array_equal(expected, restore_native_mask(prediction, np.ones_like(prediction), canonical, test_grid))
print("Verified checksum rejection and mask orientation round-trip", flush=True)

study_id, version_id, task_id = uuid4(), uuid4(), uuid4()
tables = ("study", "model_version", "series", "storage_object", "inference_task",
          "report", "segmentation_mask", "lesion_measurement", "audit_log", "quarantine_log")

with psycopg.connect(os.environ["UDA_TEST_DATABASE_URL"].replace("+psycopg",""), connect_timeout=8, autocommit=True, row_factory=dict_row) as conn:
    with conn.transaction(force_rollback=True):
        conn.execute("SET LOCAL search_path TO pg_temp")
        conn.execute("SET LOCAL statement_timeout = 10000")
        for name in tables:
            conn.execute(sql.SQL("CREATE TEMP TABLE {} (LIKE {} INCLUDING DEFAULTS) ON COMMIT DROP").format(
                sql.Identifier(name), sql.Identifier("app_runtime", name)
            ))
        assert conn.execute("SELECT current_schemas(false) AS schemas").fetchone()["schemas"][0].startswith("pg_temp")
        # LIKE does not copy the project's revision-number trigger.
        migration = Path("ops/docker/postgres/init/014_ch05_erd_compatibility.sql").read_text(encoding="utf8")
        start = migration.index("CREATE OR REPLACE FUNCTION ch05_number_measurement")
        ddl = migration[start:migration.index("ALTER TABLE clinical_feedback", start)]
        conn.execute(ddl.replace("FUNCTION ch05_number_measurement()", "FUNCTION pg_temp.ch05_number_measurement()"))
        conn.execute("""
            INSERT INTO study (study_id, external_id, patient_id, accession_number, status)
            VALUES (%s, 'isolated-inference-smoke', %s, 'isolated-inference-smoke', 'Validated')
        """, (study_id, uuid4()))
        conn.execute("""
            INSERT INTO model_version (version_id, model_id, version_tag, hyperparameters, deployment_status)
            VALUES (%s, %s, 'isolated-smoke', %s, 'ACTIVE')
        """, (version_id, uuid4(), Jsonb({"checkpoint_sha256": model.sha256})))
        subject = "sub-strokecase0004"
        stem = f"{subject}_ses-0001"
        paths = {
            "DWI": f"{subject}/ses-0001/dwi/{stem}_dwi.nii.gz",
            "ADC": f"{subject}/ses-0001/dwi/{stem}_adc.nii.gz",
            "FLAIR": f"{subject}/ses-0001/anat/{stem}_FLAIR.nii.gz",
        }
        for modality, key in paths.items():
            series_id = conn.execute("""
                INSERT INTO series(study_id, modality, sequence_type)
                VALUES (%s, 'MR', %s) RETURNING series_id
            """, (study_id, modality)).fetchone()["series_id"]
            conn.execute("""
                INSERT INTO storage_object(series_id, bucket, object_key)
                VALUES (%s, 'isles-2022', %s)
            """, (series_id, key))
        conn.execute("""
            INSERT INTO inference_task (task_id, study_id, version_id, status, execution_queue)
            VALUES (%s,%s,%s,'QUEUED',%s)
        """, (task_id, study_id, version_id, QUEUE))
        start = time.perf_counter()
        task = claim(conn, version_id)
        claimed = time.perf_counter()
        assert task["task_id"] == task_id
        assert claim(conn, version_id) is None
        try:
            assert process(conn, task, model, Namespace(
                input_root=root, source_base_url=None, artifact_dir=output, artifact_base_url="http://127.0.0.1:8000/api/v1/series/inference-artifacts"
            ))
        except BaseException:
            failed = conn.execute("SELECT status, error_message FROM inference_task WHERE task_id = %s", (task_id,)).fetchone()
            print(failed, flush=True)
            raise
        print("Claim and processing seconds", claimed-start, time.perf_counter()-claimed)
        task_row = conn.execute("""
            SELECT t.status, t.output_metadata, s.status AS study_status, m.mask_type,
                m.version_id, lm.lesion_volume, lm.cluster_count
            FROM inference_task t JOIN study s ON s.study_id = t.study_id
            JOIN segmentation_mask m ON m.task_id = t.task_id
            JOIN lesion_measurement lm ON lm.mask_id = m.mask_id
            WHERE t.task_id = %s
        """, (task_id,)).fetchone()
        assert task_row["status"] == "COMPLETED" and task_row["study_status"] == "AwaitingReview", task_row
        assert task_row["version_id"] == version_id and task_row["mask_type"] == "AI_DRAFT", task_row
        assert conn.execute("SELECT action FROM audit_log").fetchone()["action"] == "INFERENCE_COMPLETED"
        details = task_row["output_metadata"]
        result_path = output / details["artifact_key"]
        dwi, mask = nib.load(root / paths["DWI"]), nib.load(result_path)
        assert mask.shape == dwi.shape[:3] and np.array_equal(mask.affine, dwi.affine)
        voxels = np.asarray(mask.dataobj)
        assert set(np.unique(voxels)).issubset({0, 1})
        assert int(np.count_nonzero(voxels)) == details["lesion_voxels"]
        assert abs(float(task_row["lesion_volume"]) - details["lesion_volume_ml"]) < 0.0001
        print("VERIFIED", mask.shape, flush=True)


