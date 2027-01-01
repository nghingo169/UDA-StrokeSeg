"""Stage imaging evidence via runtime tables in the caller's transaction."""
import gzip
import hashlib
from datetime import timedelta

from psycopg.types.json import Jsonb

from .assets import DIMS, MODALITIES, SPACING, key, verify_assets, versions
from .manifest import uid


def _models(conn, anchor):
    model = uid("model", 1)
    conn.execute("""INSERT INTO model(model_id,model_name,model_description)
                    VALUES (%s,'SYN36','DEMO simulated segmentation')""", (model,))
    for i in (1, 2, 3):
        conn.execute("""INSERT INTO model_version(version_id,model_id,version_tag,architecture,
                        input_modalities,hyperparameters,deployment_status)
                        VALUES (%s,%s,%s,'3D U-Net',%s,'{"synthetic":true}','IMPORTED')""",
                     (uid("version", i), model, f"SYN36-v{i}", Jsonb(MODALITIES)))
    at = anchor - timedelta(days=32)
    for i, before, after in ((2, .61, .73), (3, .69, .65)):
        conn.execute("""INSERT INTO domain_adaptation_run(run_id,external_id,source_model_version_id,
                        target_model_version_id,method,baseline_target_dice,adapted_target_dice,
                        validation_metrics,adapted,created_at,adapted_at)
                        VALUES (%s,%s,%s,%s,'DEMO simulated calibration',%s,%s,'{"synthetic":true}',%s,%s,%s)""",
                     (uid("run", i), f"SYN36-DAR-{i}", uid("version", 1), uid("version", i),
                      before, after, after > before, at, at))


def _series(conn, case, assets):
    for i, sequence in enumerate(MODALITIES, 1):
        code = f"{case['n']}-{i}"
        series, storage = uid("series", code), uid("storage", code)
        scan = assets[key(series)]
        metadata = dict(dims=DIMS, pixdim=SPACING, source="DEMO", datatype=2, bitpix=8,
                        protocol="mismatch" if case["n"] <= 2 else sequence)
        conn.execute("""INSERT INTO series(series_id,study_id,series_instance_uid,series_number,
                        modality,sequence_type,slice_thickness,file_count,metadata,
                        affine_matrix,pixel_spacing,voxel_spacing)
                        VALUES (%s,%s,%s,%s,'MR',%s,4,32,%s,%s,%s,%s)""",
                     (series, case["study_id"], f"2.25.{series.int}", i, sequence, Jsonb(metadata),
                      Jsonb(scan["affine"]), Jsonb(SPACING[:2]), Jsonb(SPACING)))
        conn.execute("""INSERT INTO storage_object(storage_object_id,series_id,bucket,object_key,
                        file_size,file_hash,file_url,file_type,location,created_at)
                        VALUES (%s,%s,'demo36',%s,%s,%s,%s,'NIFTI_GZ','{"provider":"postgresql"}',%s)""",
                     (storage, series, key(series), scan["size"], scan["sha256"],
                      f"/api/v1/series/local-files/series/{storage}", case["at"]))
        if not conn.execute("SELECT 1 FROM publish_series WHERE series_id=%s AND storage_id=%s",
                            (series, storage)).fetchone():
            raise ValueError(f"Unlinked series: {code}")


def _masks(conn, case, assets, version, user):
    n, study = case["n"], case["study_id"]
    parent = None
    for v in versions(n):
        code = f"{n}-{v}"
        mask = uid("mask", code)
        row = assets[key(mask)]
        at = row["at"]
        approved = n >= 21 and (v > 1 or n < 25 or n > 30)
        conn.execute("""INSERT INTO segmentation_mask(mask_id,study_id,task_id,version_id,parent_mask_id,
                        mask_type,version_no,object_key,approval_status,created_by,created_at)
                        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
                     (mask, study, None if parent else uid("task", n), None if parent else version,
                      parent, "HUMAN_REVISION" if parent else "AI_DRAFT", v, key(mask),
                      "APPROVED" if approved else "DRAFT", user if parent else None, at))
        if parent:
            reason = "DEMO margin refinement" if v == 2 else "DEMO post-signature correction"
            conn.execute("""INSERT INTO mask_revision_snapshot(mask_id,gzip_data,dimensions,
                            voxel_spacing_mm,revision_reason,tool,content_sha256,dwi_grid,created_at)
                            VALUES (%s,%s,%s,%s,%s,'Brush',%s,%s,%s)""",
                         (mask, gzip.compress(row["voxels"], mtime=0), list(DIMS), list(SPACING),
                          reason, hashlib.sha256(row["voxels"]).hexdigest(), Jsonb(row["grid"]), at))
            diff = dict(parent_mask_id=str(parent), revision_reason=reason,
                        added_voxels=row["added"], removed_voxels=row["removed"])
            conn.execute("""INSERT INTO audit_log(log_id,user_id,study_id,action,entity_type,
                            entity_id,payload_snapshot,created_at)
                            VALUES (%s,%s,%s,'MASK_REVISED','segmentation_mask',%s,%s,%s)""",
                         (uid("revision", code), user, study, mask, Jsonb(diff), at))
        side = ("Undetermined" if n == 10 else "Bilateral" if n == 11
                else "Left hemisphere" if n % 2 else "Right hemisphere")
        conn.execute("""INSERT INTO lesion_measurement(measurement_id,mask_id,measurement_no,
                        lesion_volume,cluster_count,laterality,measured_at)
                        VALUES (%s,%s,1,%s,%s,%s,%s)""",
                     (uid("measurement", code), mask, row["volume_ml"], row["clusters"], side, at))
        conn.execute("""INSERT INTO diagnostic_suggestion(suggestion_id,study_id,mask_id,measurement_no,
                        suggested_text,generated_at) VALUES (%s,%s,%s,1,%s,%s)""",
                     (uid("suggestion", code), study, mask, row["text"], at))
        if not conn.execute("SELECT 1 FROM publish_diagnostic_suggestion WHERE mask_id=%s AND measurement_no=1",
                            (mask,)).fetchone():
            raise ValueError(f"Missing suggestion: {code}")
        parent = mask
        clinical = dict(volume=row["volume_ml"], clusters=row["clusters"], side=side,
                        model_version=f"SYN36-v{1+n%2}", mask_version=f"v{v}")
        conn.execute("UPDATE study SET clinical_data=clinical_data || %s,updated_at=%s WHERE study_id=%s",
                     (Jsonb(clinical), at, study))


def seed_imaging(conn, plan: dict, assets: dict) -> None:
    verify_assets(assets)
    _models(conn, plan["anchor"])
    for case in plan["cases"]:
        _series(conn, case, assets)
        n, study, at = case["n"], case["study_id"], case["at"]
        if n <= 6:
            continue
        user, = conn.execute("SELECT assigned_user_id FROM study WHERE study_id=%s", (study,)).fetchone()
        version = uid("version", 1+n%2)
        error = {7: "DEMO inference timeout", 8: "DEMO preprocessing failed"}.get(n)
        status = "FAILED" if error else "COMPLETED"
        metadata = {"synthetic": True}
        if not error:
            metadata.update(shape=DIMS, voxel_spacing_mm=SPACING)
        conn.execute("""INSERT INTO inference_task(task_id,study_id,version_id,status,execution_status,
                        execution_queue,created_at,started_at,completed_at,error_message,
                        input_modalities,output_metadata) VALUES (%s,%s,%s,%s,%s,'demo36',%s,%s,%s,%s,%s,%s)""",
                     (uid("task", n), study, version, status, status, at+timedelta(minutes=1),
                      at+timedelta(minutes=1), at+timedelta(minutes=3), error, Jsonb(MODALITIES), Jsonb(metadata)))
        _masks(conn, case, assets, version, user)
