"""Register a local ISLES case and checkpoint as a non-clinical demo task."""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import os
import re
import shutil
import struct
from pathlib import Path
from urllib.parse import urlsplit
from uuid import uuid4


def local_database_dsn() -> str:
    if os.environ.get("UDA_DEMO_MODE", "").lower() not in {"1", "true", "yes"}:
        raise SystemExit("Set UDA_DEMO_MODE=true before preparing a local demo.")
    dsn = os.environ.get("UDA_DATABASE_URL", "")
    if not dsn:
        raise SystemExit("Set UDA_DATABASE_URL to the local demo database.")
    parts = urlsplit(dsn.replace("postgresql+psycopg://", "postgresql://", 1))
    if parts.hostname not in {"localhost", "127.0.0.1", "::1"}:
        raise SystemExit("Refusing to register a demo study outside a local PostgreSQL database.")
    return dsn.replace("postgresql+psycopg://", "postgresql://", 1)


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def nifti_depth(path: Path) -> int:
    with gzip.open(path, "rb") as stream:
        header = stream.read(348)
    if len(header) != 348:
        raise SystemExit(f"{path.name} has an incomplete NIfTI-1 header.")
    if struct.unpack_from("<i", header, 0)[0] == 348:
        endian = "<"
    elif struct.unpack_from(">i", header, 0)[0] == 348:
        endian = ">"
    else:
        raise SystemExit(f"{path.name} is not a NIfTI-1 image.")
    dimensions = struct.unpack_from(f"{endian}8h", header, 40)
    if dimensions[0] < 3 or any(size < 2 for size in dimensions[1:4]):
        raise SystemExit(f"{path.name} must contain a 3D image.")
    if any(size != 1 for size in dimensions[4:dimensions[0] + 1]):
        raise SystemExit(f"{path.name} must not contain non-singleton extra dimensions.")
    return dimensions[3]


def prepare_case(
    case_id: str,
    dataset_root: Path,
    demo_root: Path,
) -> tuple[str, dict[str, Path], int]:
    source_dir = dataset_root / case_id / "ses-0001"
    sources = {
        "DWI": source_dir / "dwi" / f"{case_id}_ses-0001_dwi.nii.gz",
        "ADC": source_dir / "dwi" / f"{case_id}_ses-0001_adc.nii.gz",
        "FLAIR": source_dir / "anat" / f"{case_id}_ses-0001_FLAIR.nii.gz",
    }
    if any(not path.is_file() for path in sources.values()):
        raise SystemExit(f"ISLES inputs are incomplete for {case_id} under {dataset_root}.")

    study_key = f"ISLES-DEMO-{case_id}-{uuid4().hex[:8]}"
    case_root = demo_root / "cases" / study_key
    inputs: dict[str, Path] = {}
    for modality, source in sources.items():
        target = case_root / f"{modality}.nii.gz"
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
        inputs[modality] = target

    return study_key, inputs, nifti_depth(inputs["DWI"])


def register_demo(
    checkpoint: Path,
    study_key: str,
    inputs: dict[str, Path],
    depth: int,
    demo_root: Path,
    dsn: str,
) -> dict:
    import psycopg
    from psycopg.rows import dict_row
    from psycopg.types.json import Jsonb

    checksum = sha256_file(checkpoint)
    keys = {
        modality: path.relative_to(demo_root).as_posix()
        for modality, path in inputs.items()
    }
    with psycopg.connect(dsn, row_factory=dict_row) as conn, conn.transaction():
        conn.execute("SET LOCAL search_path = app_runtime, public")
        reviewer = conn.execute("""
            SELECT u.user_id
            FROM app_user u
            JOIN user_role ur ON ur.user_id = u.user_id
            JOIN role r ON r.role_id = ur.role_id
            WHERE u.username = 'lena.morgan' AND u.is_active
              AND lower(COALESCE(NULLIF(r.role_name, ''), r.role_code)) LIKE '%radiolog%'
            LIMIT 1
        """).fetchone()
        if reviewer is None:
            raise SystemExit("Seeded radiologist lena.morgan was not found in the local database.")
        admin = conn.execute("""
            SELECT u.user_id
            FROM app_user u
            JOIN user_role ur ON ur.user_id = u.user_id
            JOIN role r ON r.role_id = ur.role_id
            WHERE u.username = 'alex.nguyen' AND u.is_active
              AND lower(COALESCE(NULLIF(r.role_name, ''), r.role_code)) LIKE '%it%'
            LIMIT 1
        """).fetchone()
        if admin is None:
            raise SystemExit("Seeded IT administrator alex.nguyen was not found in the local database.")

        model_id = conn.execute("""
            INSERT INTO model(model_name, model_description, vendor)
            VALUES ('UDA-StrokeSeg Local Demo', 'Local ISLES checkpoint demonstration only', 'UDA AI Lab')
            ON CONFLICT (model_name) DO UPDATE SET model_description = EXCLUDED.model_description
            RETURNING model_id
        """).fetchone()["model_id"]
        version_tag = f"demo-{checksum[:8]}-{study_key[-8:]}"
        version_id = conn.execute("""
            INSERT INTO model_version(
                model_id, version_tag, architecture, input_modalities, hyperparameters,
                deployment_status, deployed_at
            )
            VALUES (
                %(model_id)s, %(version_tag)s, 'UDA-StrokeSeg 3D',
                '["DWI","ADC","FLAIR"]',
                %(hyperparameters)s, 'DEPLOYED', now()
            )
            ON CONFLICT (model_id, version_tag) DO UPDATE SET
                hyperparameters = EXCLUDED.hyperparameters,
                deployment_status = 'DEPLOYED',
                deployed_at = now()
            RETURNING version_id
        """, {
            "model_id": model_id,
            "version_tag": version_tag,
            "hyperparameters": Jsonb({
                "checkpoint_sha256": checksum,
                "local_demo_only": True,
            }),
        }).fetchone()["version_id"]

        patient_id = conn.execute("""
            INSERT INTO patient(external_patient_ref)
            VALUES (%(patient_ref)s)
            RETURNING patient_id
        """, {"patient_ref": study_key}).fetchone()["patient_id"]
        clinical = Jsonb({
            "patient": study_key,
            "case_state": "Processing",
            "progress": "waiting",
            "mask_version": "No prediction yet",
            "model_version": version_tag,
            "series": ["DWI", "ADC", "FLAIR"],
        })
        study_id = conn.execute("""
            INSERT INTO study(
                external_id, patient_id, accession_number, accession_no,
                status, qc_status, qc_details, assigned_user_id, clinical_data
            )
            VALUES (
                %(study_key)s, %(patient_id)s, %(study_key)s, %(study_key)s,
                'Routine', 'PASSED', '{"local_demo": true}', %(reviewer_id)s, %(clinical)s
            )
            RETURNING study_id
        """, {
            "study_key": study_key,
            "patient_id": patient_id,
            "reviewer_id": reviewer["user_id"],
            "clinical": clinical,
        }).fetchone()["study_id"]

        for index, modality in enumerate(("DWI", "ADC", "FLAIR"), start=1):
            file_path = inputs[modality]
            metadata = {"local_demo": True}
            spacing = affine = None
            if modality == "DWI":
                from ops.scripts.ingest_isles_2022 import parse_nifti_gz

                dwi = parse_nifti_gz(file_path.read_bytes())
                metadata["dims"] = [dwi.cols, dwi.rows, dwi.depth]
                spacing, affine = Jsonb(list(dwi.spacing)), Jsonb(dwi.affine)
            series_id = conn.execute("""
                INSERT INTO series(study_id, modality, sequence_type, series_number, file_count, metadata,
                                   voxel_spacing, affine_matrix)
                VALUES (%(study_id)s, 'MR', %(modality)s, %(series_number)s, %(depth)s, %(metadata)s,
                        %(spacing)s, %(affine)s)
                RETURNING series_id
            """, {
                "study_id": study_id,
                "modality": modality,
                "series_number": index,
                "depth": depth,
                "metadata": Jsonb(metadata),
                "spacing": spacing,
                "affine": affine,
            }).fetchone()["series_id"]
            conn.execute("""
                INSERT INTO storage_object(
                    series_id, bucket, object_key, file_size, file_hash, mime_type,
                    location, file_url, file_type
                )
                VALUES (
                    %(series_id)s, 'local-demo', %(object_key)s, %(file_size)s,
                    %(file_hash)s, 'application/gzip', %(location)s, %(file_url)s, 'NIFTI'
                )
            """, {
                "series_id": series_id,
                "object_key": keys[modality],
                "file_size": file_path.stat().st_size,
                "file_hash": sha256_file(file_path),
                "location": Jsonb({"provider": "local-demo"}),
                "file_url": f"/api/v1/series/local-files/{keys[modality]}",
            })

        task_id = conn.execute("""
            INSERT INTO inference_task(
                study_id, version_id, status, execution_status, execution_queue,
                triggered_by, input_modalities
            )
            VALUES (
                %(study_id)s, %(version_id)s, 'QUEUED', 'QUEUED', 'scientific-strokeseg',
                %(reviewer_id)s, '["DWI","ADC","FLAIR"]'
            )
            RETURNING task_id
        """, {
            "study_id": study_id,
            "version_id": version_id,
            "reviewer_id": admin["user_id"],
        }).fetchone()["task_id"]

    return {
        "study_id": study_key,
        "task_id": str(task_id),
        "model_version_id": str(version_id),
        "checkpoint_sha256": checksum,
        "input_root": str(demo_root.resolve()),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", type=Path, required=True)
    parser.add_argument("--case-id", default="sub-strokecase0001")
    parser.add_argument("--dataset-root", type=Path, default=Path("src/data/ISLES-2022"))
    parser.add_argument("--demo-root", type=Path, default=Path("apps/ai_pipeline/.demo-data"))
    args = parser.parse_args()

    if not re.fullmatch(r"sub-strokecase\d{4}", args.case_id):
        parser.error("--case-id must be an ISLES-2022 identifier such as sub-strokecase0001")
    dsn = local_database_dsn()
    checkpoint = args.checkpoint.resolve(strict=True)
    dataset_root = args.dataset_root.resolve(strict=True)
    demo_root = args.demo_root.resolve()
    study_key, inputs, depth = prepare_case(args.case_id, dataset_root, demo_root)
    result = register_demo(checkpoint, study_key, inputs, depth, demo_root, dsn)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
