"""Auto-read real ISLES-2022 NIfTI headers, BIDS JSON sidecars, and ground-truth masks
for sub-strokecase0001..0250 from Supabase Storage (ISLES_BASE_URL) or a local directory,
compute 3D lesion volumetry metrics, and upsert into PostgreSQL (ERD schema).

Usage:
  apps/server/.venv/Scripts/python.exe ops/scripts/ingest_isles_2022.py --init-schema --start 1 --end 250 --workers 8
  apps/server/.venv/Scripts/python.exe ops/scripts/ingest_isles_2022.py --dry-run --start 1 --end 4
"""

from __future__ import annotations

import argparse
import csv
import gzip
import hashlib
import json
import math
import os
import pathlib
import random
import struct
import sys
import uuid
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import TYPE_CHECKING, Any

import re
import psycopg

if TYPE_CHECKING:
    import httpx

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
INIT_SQL_DIR = REPO_ROOT / "ops" / "docker" / "postgres" / "init"
INIT_SQL_FILES = sorted(path for path in INIT_SQL_DIR.glob("[0-9][0-9][0-9]_*.sql") if "_seed_" not in path.name)

NAMESPACE = uuid.UUID("7f3c9c8e-2b5a-4b40-9e6c-12a5c7e80001")
DT_STRUCT = {
    2: "B",     # uint8
    4: "h",     # int16
    8: "i",     # int32
    16: "f",    # float32
    64: "d",    # float64
    256: "b",   # int8
    512: "H",   # uint16
    768: "I",   # uint32
}

USERS = [
    ("00000000-0000-0000-0000-000000000011", "lena.morgan", "lena.morgan@uda.local", "Dr. Lena Morgan", "Radiology", "UDA Emergency Hospital", "RAD-011", "radiologist"),
    ("00000000-0000-0000-0000-000000000014", "priya.shah", "priya.shah@uda.local", "Dr. Priya Shah", "Radiology", "UDA Emergency Hospital", "RAD-014", "radiologist"),
    ("00000000-0000-0000-0000-000000000024", "maya.harris", "maya.harris@uda.local", "Dr. Maya Harris", "Stroke Medicine", "UDA Emergency Hospital", "PHY-024", "physician"),
    ("00000000-0000-0000-0000-000000000003", "thomas.nguyen", "thomas.nguyen@uda.local", "Dr. Thomas Nguyen", "Neurology", "UDA Emergency Hospital", "HOD-003", "hod"),
    ("00000000-0000-0000-0000-000000000008", "alex.nguyen", "alex.nguyen@uda.local", "Alex Nguyen", "IT", "UDA Emergency Hospital", "IT-008", "it"),
    ("00000000-0000-0000-0000-000000000031", "noah.williams", "noah.williams@uda.local", "Dr. Noah Williams", "Radiology", "UDA Emergency Hospital", "RAD-031", "radiologist"),
]

ROLES = [
    ("radiologist", "radiologist", 30, {"study.read": True, "mask.write": True, "report.sign": True}),
    ("physician", "physician", 20, {"study.read": True, "feedback.write": True, "consultation.join": True}),
    ("hod", "hod", 40, {"governance.manage": True, "consultation.assign": True}),
    ("it", "it", 50, {"system.manage": True, "audit.read": True}),
]

RADIOLOGIST_POOL = [
    ("00000000-0000-0000-0000-000000000011", "Dr. Lena Morgan"),
    ("00000000-0000-0000-0000-000000000014", "Dr. Priya Shah"),
    ("00000000-0000-0000-0000-000000000031", "Dr. Noah Williams"),
]

# Giữ mã tương thích cho 4 ca đầu tiên, từ ca 5..250 dùng AIS-2022-0005..0250
LEGACY_CASE_CODES = {
    1: "AIS-240913-084",
    2: "AIS-240913-079",
    3: "AIS-240913-077",
    4: "AIS-240913-071",
}


@dataclass
class NiftiParsed:
    cols: int
    rows: int
    depth: int
    spacing: tuple[float, float, float]
    datatype: int
    bitpix: int
    qform_code: int
    sform_code: int
    affine: list[list[float]]
    scl_slope: float
    scl_inter: float
    endian: str
    vox_offset: int
    raw_bytes: bytes
    compressed_size: int
    sha256: str


def det_uuid(key: str) -> str:
    return str(uuid.uuid5(NAMESPACE, key))


def load_env_defaults() -> dict[str, str]:
    merged: dict[str, str] = {}
    for env_path in (REPO_ROOT / ".env", REPO_ROOT / "apps" / "server" / ".env"):
        if not env_path.exists():
            continue
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            merged[k.strip()] = v.strip().strip('"').strip("'")
    for k, v in os.environ.items():
        merged[k] = v
    return merged


def normalize_dsn(url: str) -> str:
    if url.startswith("postgresql+psycopg://"):
        return "postgresql://" + url[len("postgresql+psycopg://") :]
    return url


def load_participants_tsv(path: pathlib.Path | None) -> dict[str, dict[str, str]]:
    if path is None or not path.exists():
        return {}
    out: dict[str, dict[str, str]] = {}
    with path.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f, delimiter="\t")
        for row in reader:
            pid = (row.get("participant_id") or "").strip()
            if pid:
                out[pid] = {k.strip(): (v or "").strip() for k, v in row.items() if k}
    return out


def build_case_configs(
    start_idx: int,
    end_idx: int,
    participants: dict[str, dict[str, str]],
) -> list[dict[str, Any]]:
    configs: list[dict[str, Any]] = []
    for idx in range(start_idx, end_idx + 1):
        sub = f"sub-strokecase{idx:04d}"
        rng = random.Random(20220000 + idx)
        p_row = participants.get(sub, {})

        real_age: int | None = None
        if p_row.get("age") and p_row["age"].isdigit():
            real_age = int(p_row["age"])
        raw_sex = p_row.get("sex", "").upper()
        real_sex = "Female" if raw_sex.startswith("F") else ("Male" if raw_sex.startswith("M") else None)
        real_center = p_row.get("center") or p_row.get("site") or None

        ext_code = LEGACY_CASE_CODES.get(idx, f"AIS-2022-{idx:04d}")
        hours_ago = round(rng.uniform(0.5, 24.0), 2)
        onset_hours = round(rng.uniform(0.8, 5.5), 2)
        nihss = rng.randint(3, 22)
        mrs = rng.choice([0, 0, 1, 1, 2])
        assignee_id, assignee_name = RADIOLOGIST_POOL[(idx - 1) % len(RADIOLOGIST_POOL)]

        if nihss >= 14:
            status, sla = "Critical", rng.randint(8, 18)
        elif nihss >= 8:
            status, sla = "Priority", rng.randint(18, 30)
        else:
            status, sla = "Routine", rng.randint(30, 45)

        configs.append({
            "idx": idx,
            "subject": sub,
            "study_id": det_uuid(f"study:{sub}"),
            "patient_id": det_uuid(f"patient:{sub}"),
            "external_id": ext_code,
            "accession": ext_code,
            "patient_ref": f"BN-{idx:04d}",
            "real_age": real_age,
            "real_sex": real_sex,
            "real_center": real_center,
            "synthetic_age": rng.randint(44, 84),
            "synthetic_sex": rng.choice(["Male", "Female"]),
            "hours_ago": hours_ago,
            "onset_hours": onset_hours,
            "onset_str": f"{int(onset_hours):02d}:{int((onset_hours % 1) * 60):02d}",
            "received_str": f"{(7 + (idx % 12)):02d}:{(idx * 7) % 60:02d}",
            "sla": sla,
            "status": status,
            "nihss": nihss,
            "mrs": mrs,
            "assignee_id": assignee_id,
            "assignee_name": assignee_name,
            "progress": "in_progress" if idx == 2 else ("overdue" if idx == 3 else "waiting"),
        })
    return configs


def qform_to_affine(pixdim: tuple[float, ...], quatern: tuple[float, ...]) -> list[list[float]]:
    b, c, d, qx, qy, qz = quatern
    a = math.sqrt(max(0.0, 1.0 - (b * b + c * c + d * d)))
    qfac = -1.0 if pixdim[0] < 0 else 1.0
    dx = pixdim[1] or 1.0
    dy = pixdim[2] or 1.0
    dz = (pixdim[3] or 1.0) * qfac
    return [
        [(a * a + b * b - c * c - d * d) * dx, (2 * (b * c - a * d)) * dy, (2 * (b * d + a * c)) * dz, qx],
        [(2 * (b * c + a * d)) * dx, (a * a + c * c - b * b - d * d) * dy, (2 * (c * d - a * b)) * dz, qy],
        [(2 * (b * d - a * c)) * dx, (2 * (c * d + a * b)) * dy, (a * a + d * d - b * b - c * c) * dz, qz],
        [0.0, 0.0, 0.0, 1.0],
    ]


def parse_nifti_gz(gz_bytes: bytes) -> NiftiParsed:
    raw = gzip.decompress(gz_bytes)
    sizeof_hdr = struct.unpack("<i", raw[:4])[0]
    endian = "<" if sizeof_hdr == 348 else ">"
    dim = struct.unpack(endian + "8h", raw[40:56])
    datatype, bitpix = struct.unpack(endian + "2h", raw[70:74])
    pixdim = struct.unpack(endian + "8f", raw[76:108])
    vox_offset, scl_slope, scl_inter = struct.unpack(endian + "3f", raw[108:120])
    qform_code, sform_code = struct.unpack(endian + "2h", raw[252:256])
    quatern = struct.unpack(endian + "6f", raw[256:280])
    srow_x = struct.unpack(endian + "4f", raw[280:296])
    srow_y = struct.unpack(endian + "4f", raw[296:312])
    srow_z = struct.unpack(endian + "4f", raw[312:328])

    if sform_code > 0:
        affine = [
            [round(float(x), 6) for x in srow_x],
            [round(float(x), 6) for x in srow_y],
            [round(float(x), 6) for x in srow_z],
            [0.0, 0.0, 0.0, 1.0],
        ]
    elif qform_code > 0:
        affine = [[round(float(x), 6) for x in row] for row in qform_to_affine(pixdim, quatern)]
    else:
        affine = [
            [float(pixdim[1] or 1.0), 0.0, 0.0, 0.0],
            [0.0, float(pixdim[2] or 1.0), 0.0, 0.0],
            [0.0, 0.0, float(pixdim[3] or 1.0), 0.0],
            [0.0, 0.0, 0.0, 1.0],
        ]

    return NiftiParsed(
        cols=int(dim[1]),
        rows=int(dim[2]),
        depth=int(dim[3]),
        spacing=(
            round(float(pixdim[1] or 1.0), 4),
            round(float(pixdim[2] or 1.0), 4),
            round(float(pixdim[3] or 1.0), 4),
        ),
        datatype=int(datatype),
        bitpix=int(bitpix),
        qform_code=int(qform_code),
        sform_code=int(sform_code),
        affine=affine,
        scl_slope=float(scl_slope) if scl_slope not in (0.0, math.nan) else 1.0,
        scl_inter=float(scl_inter),
        endian=endian,
        vox_offset=int(vox_offset) if vox_offset >= 348 else 352,
        raw_bytes=raw,
        compressed_size=len(gz_bytes),
        sha256=hashlib.sha256(gz_bytes).hexdigest(),
    )


def compute_mask_metrics(parsed: NiftiParsed) -> dict[str, Any]:
    cols, rows, depth = parsed.cols, parsed.rows, parsed.depth
    dx, dy, dz = parsed.spacing
    fmt_char = DT_STRUCT.get(parsed.datatype, "h")
    voxel_count = cols * rows * depth
    fmt = parsed.endian + str(voxel_count) + fmt_char
    byte_len = struct.calcsize(fmt)
    vals = struct.unpack(fmt, parsed.raw_bytes[parsed.vox_offset : parsed.vox_offset + byte_len])

    mask = [1 if (v * parsed.scl_slope + parsed.scl_inter) > 0 else 0 for v in vals]
    slice_len = cols * rows
    total = len(mask)
    visited = bytearray(total)

    total_voxels = 0
    clusters = 0
    sum_x = 0.0
    sum_y = 0.0
    sum_z = 0.0
    left_v = 0
    right_v = 0
    mid_x = cols / 2.0
    surface_area_mm2 = 0.0
    surface_points: list[tuple[float, float, float]] = []

    for i in range(total):
        if mask[i] == 0:
            continue
        rem = i % slice_len
        z = i // slice_len
        y = rem // cols
        x = rem % cols
        is_surface = False
        if x == 0 or mask[i - 1] == 0:
            surface_area_mm2 += dy * dz; is_surface = True
        if x + 1 >= cols or mask[i + 1] == 0:
            surface_area_mm2 += dy * dz; is_surface = True
        if y == 0 or mask[i - cols] == 0:
            surface_area_mm2 += dx * dz; is_surface = True
        if y + 1 >= rows or mask[i + cols] == 0:
            surface_area_mm2 += dx * dz; is_surface = True
        if z == 0 or mask[i - slice_len] == 0:
            surface_area_mm2 += dx * dy; is_surface = True
        if z + 1 >= depth or mask[i + slice_len] == 0:
            surface_area_mm2 += dx * dy; is_surface = True
        if is_surface:
            surface_points.append((x * dx, y * dy, z * dz))

    for i in range(total):
        if mask[i] == 0 or visited[i]:
            continue
        q = deque([i])
        visited[i] = 1
        clusters += 1
        while q:
            idx = q.popleft()
            rem = idx % slice_len
            z = idx // slice_len
            y = rem // cols
            x = rem % cols
            total_voxels += 1
            sum_x += x
            sum_y += y
            sum_z += z
            if x > mid_x + 1:
                left_v += 1
            elif x < mid_x - 1:
                right_v += 1
            if x > 0 and mask[idx - 1] and not visited[idx - 1]:
                visited[idx - 1] = 1; q.append(idx - 1)
            if x + 1 < cols and mask[idx + 1] and not visited[idx + 1]:
                visited[idx + 1] = 1; q.append(idx + 1)
            if y > 0 and mask[idx - cols] and not visited[idx - cols]:
                visited[idx - cols] = 1; q.append(idx - cols)
            if y + 1 < rows and mask[idx + cols] and not visited[idx + cols]:
                visited[idx + cols] = 1; q.append(idx + cols)
            if idx >= slice_len and mask[idx - slice_len] and not visited[idx - slice_len]:
                visited[idx - slice_len] = 1; q.append(idx - slice_len)
            if idx + slice_len < total and mask[idx + slice_len] and not visited[idx + slice_len]:
                visited[idx + slice_len] = 1; q.append(idx + slice_len)

    if total_voxels == 0:
        return {
            "voxels": 0,
            "volume_ml": 0.0,
            "diameter_mm": 0.0,
            "surface_area_mm2": 0.0,
            "cluster_count": 0,
            "laterality": "Undetermined",
            "vascular_territory": "-",
            "severity_score": 0.0,
            "severity_grade": "Minimal",
            "position": {"slice": 0, "x": 0.5, "y": 0.5},
        }

    pts = surface_points if len(surface_points) <= 1500 else surface_points[:: max(1, len(surface_points) // 1200)]
    max_d2 = 0.0
    for idx_a in range(len(pts)):
        ax, ay, az = pts[idx_a]
        for idx_b in range(idx_a + 1, len(pts)):
            bx, by, bz = pts[idx_b]
            d2 = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2
            if d2 > max_d2:
                max_d2 = d2
    max_feret_mm = round(math.sqrt(max_d2) + min(dx, dy, dz), 2)

    (a, b, c, _), (d, e, f, _), (g, h, i, _), _ = parsed.affine
    voxel_vol_mm3 = abs(a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g))
    volume_ml = round((total_voxels * voxel_vol_mm3) / 1000.0, 6)

    if left_v > 0 and right_v > 0 and min(left_v, right_v) / total_voxels > 0.2:
        laterality = "Bilateral"
    elif left_v >= right_v:
        laterality = "Left hemisphere"
    else:
        laterality = "Right hemisphere"

    cx = sum_x / total_voxels
    cy_display = rows - 1 - (sum_y / total_voxels)
    cz = sum_z / total_voxels
    norm_x = abs(cx - mid_x) / mid_x
    norm_y = cy_display / rows
    territory = "PCA" if norm_y > 0.65 else ("ACA" if (norm_x < 0.28 and norm_y < 0.45) else "MCA")

    severity_score = round(min(10.0, 1.0 + math.log1p(volume_ml) * 2.2), 4)
    if volume_ml >= 70.0:
        severity_grade = "Large Core"
    elif volume_ml >= 15.0:
        severity_grade = "Moderate-Severe"
    elif volume_ml >= 3.0:
        severity_grade = "Mild-Moderate"
    else:
        severity_grade = "Small Infarct"

    return {
        "voxels": total_voxels,
        "volume_ml": volume_ml,
        "diameter_mm": max_feret_mm,
        "surface_area_mm2": round(surface_area_mm2, 2),
        "cluster_count": clusters,
        "laterality": laterality,
        "vascular_territory": territory,
        "severity_score": severity_score,
        "severity_grade": severity_grade,
        "position": {"slice": round(cz), "x": round(cx / cols, 4), "y": round(cy_display / rows, 4)},
    }


def fetch_bytes(rel_path: str, base_url: str, local_dir: pathlib.Path | None, client: httpx.Client | None) -> tuple[bytes | None, str]:
    if local_dir is not None:
        p = local_dir / rel_path
        if not p.exists():
            return None, str(p)
        return p.read_bytes(), f"{base_url.rstrip('/')}/{rel_path}"
    assert client is not None
    url = f"{base_url.rstrip('/')}/{rel_path}"
    resp = client.get(url, follow_redirects=True)
    if resp.status_code in (400, 404):
        return None, url
    resp.raise_for_status()
    return resp.content, url


def _process_single_case(cfg: dict[str, Any], base_url: str, local_dir: pathlib.Path | None) -> dict[str, Any]:
    sub = cfg["subject"]
    idx = cfg["idx"]
    client = None
    if local_dir is None:
        import httpx

        client = httpx.Client(timeout=60.0)
    try:
        series_defs = [
            (1, "DWI", f"{sub}/ses-0001/dwi/{sub}_ses-0001_dwi.nii.gz", f"{sub}/ses-0001/dwi/{sub}_ses-0001_dwi.json"),
            (2, "ADC", f"{sub}/ses-0001/dwi/{sub}_ses-0001_adc.nii.gz", f"{sub}/ses-0001/dwi/{sub}_ses-0001_adc.json"),
            (3, "FLAIR", f"{sub}/ses-0001/anat/{sub}_ses-0001_FLAIR.nii.gz", f"{sub}/ses-0001/anat/{sub}_ses-0001_FLAIR.json"),
        ]
        series_items: list[dict[str, Any]] = []
        missing_inputs: list[str] = []
        scanner_meta: dict[str, Any] = {}
        patient_meta: dict[str, Any] = {}

        for seq_num, seq_name, nii_key, json_key in series_defs:
            nii_bytes, nii_url = fetch_bytes(nii_key, base_url, local_dir, client)
            if nii_bytes is None:
                missing_inputs.append(f"Missing {seq_name} sequence in dataset")
                continue
            parsed = parse_nifti_gz(nii_bytes)
            json_bytes, _ = fetch_bytes(json_key, base_url, local_dir, client)
            sidecar = json.loads(json_bytes.decode("utf-8")) if json_bytes else {}

            if sidecar:
                if sidecar.get("Manufacturer"):
                    scanner_meta.setdefault("vendor", sidecar.get("Manufacturer"))
                if sidecar.get("ManufacturerModelName"):
                    scanner_meta.setdefault("model_name", sidecar.get("ManufacturerModelName"))
                if sidecar.get("MagneticFieldStrength"):
                    scanner_meta.setdefault("field_strength", sidecar.get("MagneticFieldStrength"))
                if sidecar.get("PatientSex"):
                    patient_meta["sex"] = "Female" if sidecar["PatientSex"] == "F" else ("Male" if sidecar["PatientSex"] == "M" else sidecar["PatientSex"])
                if sidecar.get("PatientAge"):
                    digits = "".join(ch for ch in str(sidecar["PatientAge"]) if ch.isdigit())
                    if digits:
                        patient_meta["age"] = int(digits)
                if sidecar.get("PatientWeight"):
                    patient_meta["weight_kg"] = sidecar["PatientWeight"]

            series_items.append({
                "series_id": det_uuid(f"series:{sub}:{seq_name}"),
                "storage_id": det_uuid(f"storage:{sub}:{seq_name}"),
                "series_instance_uid": f"2.25.2022.{idx}.{seq_num}",
                "modality": sidecar.get("Modality", "MR"),
                "series_number": seq_num,
                "sequence_type": seq_name,
                "slice_thickness": sidecar.get("SliceThickness", parsed.spacing[2]),
                "file_count": parsed.depth,
                "repetition_time_tr": sidecar.get("RepetitionTime"),
                "echo_time_te": sidecar.get("EchoTime"),
                "pixel_spacing": [parsed.spacing[0], parsed.spacing[1]],
                "voxel_spacing": list(parsed.spacing),
                "affine_matrix": parsed.affine,
                "object_key": nii_key,
                "file_url": nii_url,
                "file_size": parsed.compressed_size,
                "file_hash": parsed.sha256,
                "nifti_meta": {
                    "source": "ISLES-2022",
                    "subject": sub,
                    "dims": [parsed.cols, parsed.rows, parsed.depth],
                    "pixdim": list(parsed.spacing),
                    "datatype": parsed.datatype,
                    "bitpix": parsed.bitpix,
                    "sform_code": parsed.sform_code,
                    "qform_code": parsed.qform_code,
                    "sidecar_present": bool(sidecar),
                    "echo_time_te": sidecar.get("EchoTime"),
                    "diffusion_b_value": sidecar.get("DiffusionBValue"),
                },
            })

        if not series_items:
            raise FileNotFoundError(f"No MRI sequences found at all for {sub}")

        mask_key = f"derivatives/{sub}/ses-0001/{sub}_ses-0001_msk.nii.gz"
        mask_bytes, mask_url = fetch_bytes(mask_key, base_url, local_dir, client)
        if mask_bytes is None:
            missing_inputs.append("Missing ground-truth mask in dataset")
            mask_info = None
            metrics = {
                "voxels": 0,
                "volume_ml": 0.0,
                "diameter_mm": 0.0,
                "surface_area_mm2": 0.0,
                "cluster_count": 0,
                "laterality": "Undetermined",
                "vascular_territory": "-",
                "severity_score": 0.0,
                "severity_grade": "Unassessed",
                "position": {"slice": 0, "x": 0.5, "y": 0.5},
            }
        else:
            mask_parsed = parse_nifti_gz(mask_bytes)
            metrics = compute_mask_metrics(mask_parsed)
            mask_info = {
                "key": mask_key,
                "url": mask_url,
                "size": mask_parsed.compressed_size,
                "sha256": mask_parsed.sha256,
                "dims": [mask_parsed.cols, mask_parsed.rows, mask_parsed.depth],
                "spacing": list(mask_parsed.spacing),
                "metrics": metrics,
            }

        synthetic_fields = ["accession_no", "baseline_nihss", "pre_stroke_mrs", "acquired_at", "symptom_onset_time", "assigned_user_id"]
        resolved_age = patient_meta.get("age") or cfg["real_age"]
        if resolved_age is None:
            resolved_age = cfg["synthetic_age"]
            synthetic_fields.append("age")

        resolved_sex = patient_meta.get("sex") or cfg["real_sex"]
        if resolved_sex is None:
            resolved_sex = cfg["synthetic_sex"]
            synthetic_fields.append("sex")

        vendor = scanner_meta.get("vendor") or "Multi-center MRI"
        model_name = scanner_meta.get("model_name") or (cfg["real_center"] or "ISLES-2022 Scanner")
        field_strength = float(scanner_meta.get("field_strength") or 3.0)
        if not scanner_meta:
            synthetic_fields.append("scanner_fallback")

        return {
            "cfg": cfg,
            "missing_inputs": missing_inputs,
            "synthetic_fields": synthetic_fields,
            "scanner_meta": {
                "scanner_id": det_uuid(f"scanner:{vendor}:{model_name}:{field_strength}"),
                "vendor": vendor,
                "model_name": model_name,
                "field_strength": field_strength,
            },
            "patient_meta": {
                "age": resolved_age,
                "sex": resolved_sex,
                "weight_kg": patient_meta.get("weight_kg"),
                "center": cfg["real_center"],
            },
            "series": series_items,
            "mask": mask_info,
            "metrics": metrics,
        }
    finally:
        if client is not None:
            client.close()
            
def build_case_bundles(
    configs: list[dict[str, Any]],
    base_url: str,
    local_dir: pathlib.Path | None,
    workers: int,
) -> list[dict[str, Any]]:
    results_by_idx: dict[int, dict[str, Any]] = {}
    total = len(configs)
    with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
        futures = {pool.submit(_process_single_case, cfg, base_url, local_dir): cfg for cfg in configs}
        done = 0
        for fut in as_completed(futures):
            cfg = futures[fut]
            bundle = fut.result()
            results_by_idx[cfg["idx"]] = bundle
            done += 1
            if done % 25 == 0 or done == total:
                print(f"  Parsed {done}/{total} ISLES-2022 cases...")
    return [results_by_idx[cfg["idx"]] for cfg in configs]


def schema_script(path: pathlib.Path, schema: str = "public") -> str:
    script = path.read_text(encoding="utf-8")
    if path.name != "015_public_erd.sql" or schema == "public":
        return script
    if not re.fullmatch(r"test_workspace_[a-f0-9]{32}", schema):
        raise ValueError("Expected an isolated test schema")
    script = re.sub(r"\bpublic\b", schema, script)
    return re.sub(r"\bapp_runtime\b", schema + "_runtime", script)


def init_schema_sql(conn: psycopg.Connection, schema: str = "public") -> None:
    runtime = "app_runtime" if schema == "public" else schema + "_runtime"
    if conn.execute("SELECT to_regnamespace(%s) IS NOT NULL", (runtime,)).fetchone()[0]:
        return
    for sql_path in INIT_SQL_FILES:
        print(f"Applying schema file: {sql_path.relative_to(REPO_ROOT)}")
        conn.execute(schema_script(sql_path, schema))


def ingest_snake_erd(conn: psycopg.Connection, bundles: list[dict[str, Any]], bucket_name: str) -> None:
    now = datetime.now(timezone.utc)
    site_id = "10000000-0000-0000-0000-000000000001"

    conn.execute(
        """
        INSERT INTO site_source (site_id, site_code, site_name, site_type, timezone, description)
        VALUES (%s, 'ISLES-22', 'ISLES-2022 Multi-Center Stroke Consortium', 'Emergency hospital', 'Europe/Berlin',
                'ISLES-2022 multi-center acute ischemic stroke MRI dataset (250 cases)')
        ON CONFLICT (site_id) DO UPDATE SET
            site_code = EXCLUDED.site_code,
            site_name = EXCLUDED.site_name,
            site_type = EXCLUDED.site_type,
            timezone = EXCLUDED.timezone,
            description = EXCLUDED.description
        """,
        (site_id,),
    )

# Upsert distinct real scanners detected from BIDS JSON sidecars
    scanner_id_map: dict[tuple[str, str], str] = {}
    for b in bundles:
        sm = b["scanner_meta"]
        key = (sm["vendor"], sm["model_name"])
        if key in scanner_id_map:
            sm["scanner_id"] = scanner_id_map[key]
            continue
        row = conn.execute(
            """
            INSERT INTO scanner (scanner_id, site_id, vendor, model_name, field_strength, protocol_config)
            VALUES (%s, %s, %s, %s, %s, %s::jsonb)
            ON CONFLICT (site_id, vendor, model_name) DO UPDATE SET
                field_strength = EXCLUDED.field_strength,
                protocol_config = EXCLUDED.protocol_config
            RETURNING scanner_id::text
            """,
            (
                sm["scanner_id"],
                site_id,
                sm["vendor"],
                sm["model_name"],
                sm["field_strength"],
                json.dumps({"sequences": ["DWI", "ADC", "FLAIR"], "dataset": "ISLES-2022"}),
            ),
        ).fetchone()
        actual_scanner_id = row[0] if row else sm["scanner_id"]
        scanner_id_map[key] = actual_scanner_id
        sm["scanner_id"] = actual_scanner_id

    for role_name, role_code, access_level, perms in ROLES:
        conn.execute(
            """
            INSERT INTO role (role_name, role_code, access_level, permissions)
            VALUES (%s, %s, %s, %s::jsonb)
            ON CONFLICT (role_name) DO UPDATE SET
                role_code = EXCLUDED.role_code,
                access_level = EXCLUDED.access_level,
                permissions = EXCLUDED.permissions
            """,
            (role_name, role_code, access_level, json.dumps(perms)),
        )

    for uid, username, email, full_name, dept, org, emp_id, role_name in USERS:
        conn.execute(
            """
            INSERT INTO app_user (user_id, username, email, full_name, department, organization, employee_id, is_active)
            VALUES (%s, %s, %s, %s, %s, %s, %s, true)
            ON CONFLICT (user_id) DO UPDATE SET
                username = EXCLUDED.username,
                email = EXCLUDED.email,
                full_name = EXCLUDED.full_name,
                department = EXCLUDED.department,
                organization = EXCLUDED.organization,
                employee_id = EXCLUDED.employee_id,
                is_active = true,
                updated_at = now()
            """,
            (uid, username, email, full_name, dept, org, emp_id),
        )
        conn.execute(
            """
            INSERT INTO user_role (user_id, role_id)
            SELECT %s, role_id FROM role WHERE role_name = %s
            ON CONFLICT DO NOTHING
            """,
            (uid, role_name),
        )

    for b in bundles:
        cfg = b["cfg"]
        m = b["metrics"]
        pmeta = b["patient_meta"]
        sm = b["scanner_meta"]
        missing_inputs = b.get("missing_inputs", [])
        qc_status = "PARTIAL" if missing_inputs else "PASSED"
        available_seqs = [s["sequence_type"] for s in b["series"]] + (["MASK"] if b.get("mask") else [])
        study_id = cfg["study_id"]
        sub = cfg["subject"]
        acquired_at = now - timedelta(hours=cfg["hours_ago"])
        onset_at = acquired_at - timedelta(hours=cfg["onset_hours"])

        conn.execute(
            """
            INSERT INTO patient (patient_id, external_patient_ref)
            VALUES (%s, %s)
            ON CONFLICT (patient_id) DO UPDATE SET external_patient_ref = EXCLUDED.external_patient_ref
            """,
            (cfg["patient_id"], sub),
        )

        clinical_data = {
            "patient": cfg["patient_ref"],
            "isles_subject": sub,
            "age": pmeta["age"],
            "sex": pmeta["sex"],
            "weight_kg": pmeta.get("weight_kg"),
            "center": pmeta.get("center"),
            "onset": cfg["onset_str"],
            "received": cfg["received_str"],
            "sla": cfg["sla"],
            "case_state": "AwaitingReview",
            "volume": round(m["volume_ml"], 2),
            "side": m["laterality"],
            "territory": m["vascular_territory"],
            "nihss": cfg["nihss"],
            "mrs": cfg["mrs"],
            "clusters": m["cluster_count"],
            "missing_inputs": missing_inputs,
            "assignee": cfg["assignee_name"],
            "progress": cfg["progress"],
            "mask_version": "ISLES-2022 reference" if b.get("mask") else "No mask",
            "surface_area_mm2": m["surface_area_mm2"],
            "diameter_mm": m["diameter_mm"],
            "scanner": f"{sm['vendor']} {sm['model_name']} ({sm['field_strength']}T)",
            "synthetic_fields": b["synthetic_fields"],
        }
        qc_details = {
            "source": "ISLES-2022",
            "subject": sub,
            "modalities_verified": available_seqs,
            "missing_inputs": missing_inputs,
            "synthetic_fields": b["synthetic_fields"],
        }
        diagnosis = (
            f"Acute ischemic infarct in {m['laterality'].lower()} ({m['vascular_territory']} territory, {round(m['volume_ml'], 2)} mL)"
            if m["volume_ml"] > 0
            else "No lesion labeled in the available dataset reference mask" if b.get("mask") else None
        )

        conn.execute(
            """
            INSERT INTO study (
                study_id, external_id, patient_id, site_id, scanner_id,
                accession_number, accession_no, study_instance_uid,
                acquired_at, symptom_onset_time, time_from_onset_hours,
                status, stroke_type, clinical_diagnosis,
                baseline_nihss, pre_stroke_mrs,
                qc_status, qc_details, assigned_user_id, clinical_data
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'AIS', %s, %s, %s, %s, %s::jsonb, %s, %s::jsonb)
            ON CONFLICT (study_id) DO UPDATE SET
                external_id = EXCLUDED.external_id,
                site_id = EXCLUDED.site_id,
                scanner_id = EXCLUDED.scanner_id,
                accession_number = EXCLUDED.accession_number,
                accession_no = EXCLUDED.accession_no,
                time_from_onset_hours = EXCLUDED.time_from_onset_hours,
                clinical_diagnosis = EXCLUDED.clinical_diagnosis,
                baseline_nihss = EXCLUDED.baseline_nihss,
                pre_stroke_mrs = EXCLUDED.pre_stroke_mrs,
                qc_status = EXCLUDED.qc_status,
                qc_details = EXCLUDED.qc_details,
                assigned_user_id = EXCLUDED.assigned_user_id,
                clinical_data = CASE WHEN study.status = 'SignedOff' THEN study.clinical_data
                                     ELSE EXCLUDED.clinical_data END,
                updated_at = now()
            """,
            (
                study_id,
                cfg["external_id"],
                cfg["patient_id"],
                site_id,
                sm["scanner_id"],
                cfg["accession"],
                cfg["accession"],
                f"1.2.840.113619.2.55.2022.{cfg['idx']:04d}",
                acquired_at,
                onset_at,
                cfg["onset_hours"],
                cfg["status"],
                diagnosis,
                cfg["nihss"],
                cfg["mrs"],
                qc_status,
                json.dumps(qc_details),
                cfg["assignee_id"],
                json.dumps(clinical_data),
            ),
        )

        for ser in b["series"]:
            conn.execute(
                """
                INSERT INTO series (
                    series_id, study_id, series_instance_uid, modality, series_number,
                    sequence_type, slice_thickness, file_count, metadata,
                    affine_matrix, repetition_time_tr, echo_time_te, pixel_spacing, voxel_spacing
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s::jsonb, %s, %s, %s::jsonb, %s::jsonb)
                ON CONFLICT (series_id) DO UPDATE SET
                    slice_thickness = EXCLUDED.slice_thickness,
                    file_count = EXCLUDED.file_count,
                    metadata = EXCLUDED.metadata,
                    affine_matrix = EXCLUDED.affine_matrix,
                    repetition_time_tr = EXCLUDED.repetition_time_tr,
                    echo_time_te = EXCLUDED.echo_time_te,
                    pixel_spacing = EXCLUDED.pixel_spacing,
                    voxel_spacing = EXCLUDED.voxel_spacing
                """,
                (
                    ser["series_id"],
                    study_id,
                    ser["series_instance_uid"],
                    ser["modality"],
                    ser["series_number"],
                    ser["sequence_type"],
                    ser["slice_thickness"],
                    ser["file_count"],
                    json.dumps(ser["nifti_meta"]),
                    json.dumps(ser["affine_matrix"]),
                    ser["repetition_time_tr"],
                    ser["echo_time_te"],
                    json.dumps(ser["pixel_spacing"]),
                    json.dumps(ser["voxel_spacing"]),
                ),
            )
            conn.execute(
                """
                INSERT INTO storage_object (
                    storage_object_id, series_id, bucket, object_key, file_size,
                    file_hash, mime_type, location, file_url, file_type
                )
                VALUES (%s, %s, %s, %s, %s, %s, 'application/gzip', %s::jsonb, %s, 'NIfTI-1 (.nii.gz)')
                ON CONFLICT (object_key) DO UPDATE SET
                    series_id = EXCLUDED.series_id,
                    bucket = EXCLUDED.bucket,
                    file_size = EXCLUDED.file_size,
                    file_hash = EXCLUDED.file_hash,
                    location = EXCLUDED.location,
                    file_url = EXCLUDED.file_url,
                    file_type = EXCLUDED.file_type
                """,
                (
                    ser["storage_id"],
                    ser["series_id"],
                    bucket_name,
                    ser["object_key"],
                    ser["file_size"],
                    ser["file_hash"],
                    json.dumps({"provider": "supabase-storage", "bucket": bucket_name, "voxel_spacing": ser["voxel_spacing"]}),
                    ser["file_url"],
                ),
            )

        if b.get("mask") is not None:
            # Keep the existing UUID so imported measurements and references remain linked.
            mask_id = det_uuid(f"mask:{sub}:AI_DRAFT:1")
            actual_mask_id = conn.execute(
                """
                INSERT INTO segmentation_mask (
                    mask_id, study_id, mask_type, version_no, object_key, approval_status
                )
                VALUES (%s, %s, 'DATASET_REFERENCE', 1, %s, 'REFERENCE')
                ON CONFLICT (mask_id) DO UPDATE SET
                    mask_type = EXCLUDED.mask_type,
                    approval_status = EXCLUDED.approval_status,
                    object_key = EXCLUDED.object_key,
                    task_id = NULL, version_id = NULL, dice_score = NULL, created_by = NULL
                RETURNING mask_id
                """,
                (mask_id, study_id, b["mask"]["key"]),
            ).fetchone()[0]

            meas_id = det_uuid(f"measurement:{sub}:1")
            conn.execute(
                """
                INSERT INTO lesion_measurement (
                    measurement_id, mask_id, measurement_no, lesion_volume, diameter, surface_area,
                    cluster_count, laterality, vascular_territory, severity_score, severity_grade, position
                )
                VALUES (%s, %s, 1, %s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb)
                ON CONFLICT (measurement_id) DO UPDATE SET
                    mask_id = EXCLUDED.mask_id,
                    measurement_no = EXCLUDED.measurement_no,
                    lesion_volume = EXCLUDED.lesion_volume,
                    diameter = EXCLUDED.diameter,
                    surface_area = EXCLUDED.surface_area,
                    cluster_count = EXCLUDED.cluster_count,
                    laterality = EXCLUDED.laterality,
                    vascular_territory = EXCLUDED.vascular_territory,
                    severity_score = EXCLUDED.severity_score,
                    severity_grade = EXCLUDED.severity_grade,
                    position = EXCLUDED.position
                """,
                (
                    meas_id,
                    actual_mask_id,
                    m["volume_ml"],
                    m["diameter_mm"],
                    m["surface_area_mm2"],
                    m["cluster_count"],
                    m["laterality"],
                    m["vascular_territory"],
                    m["severity_score"],
                    m["severity_grade"],
                    json.dumps(m["position"]),
                ),
            )

def main() -> int:
    env = load_env_defaults()
    parser = argparse.ArgumentParser(description="Ingest ISLES-2022 cases into PostgreSQL.")
    parser.add_argument("--database-url", default=env.get("UDA_DATABASE_URL", ""))
    parser.add_argument("--base-url", default=env.get("ISLES_BASE_URL", "https://bikgvqxqrgaioudpekvk.supabase.co/storage/v1/object/public/isles-2022"))
    parser.add_argument("--local-dir", type=pathlib.Path, default=None, help="Optional local ISLES-2022 directory instead of HTTP fetch")
    parser.add_argument("--participants", type=pathlib.Path, default=REPO_ROOT / "participants.tsv")
    parser.add_argument("--start", type=int, default=1, help="Start subject index (1..219)")
    parser.add_argument("--end", type=int, default=219, help="End subject index (1..219)")
    parser.add_argument("--workers", type=int, default=8, help="Concurrent HTTP workers")
    parser.add_argument("--init-schema", action="store_true", help="Apply schema SQL only; do not ingest cases or seed demo data")
    parser.add_argument("--purge-synthetic", action="store_true", help="Truncate legacy synthetic records before ingesting")
    parser.add_argument("--dry-run", action="store_true", help="Parse headers & compute lesion metrics without writing to PostgreSQL")
    args = parser.parse_args()

    if args.init_schema:
        if not args.database_url:
            print("ERROR: UDA_DATABASE_URL is not set.", file=sys.stderr)
            return 2
        with psycopg.connect(normalize_dsn(args.database_url), connect_timeout=15) as conn:
            init_schema_sql(conn)
        return 0

    participants = load_participants_tsv(args.participants)
    configs = build_case_configs(args.start, args.end, participants)
    print(f"Reading sub-strokecase{args.start:04d}..{args.end:04d} ({len(configs)} cases) from {'local dir ' + str(args.local_dir) if args.local_dir else args.base_url}...")
    bundles = build_case_bundles(configs, args.base_url, args.local_dir, args.workers)

    for b in bundles[:5]:
        cfg = b["cfg"]
        m = b["metrics"]
        print(
            f"  Sample {cfg['subject']} ({cfg['external_id']}): "
            f"vol={m['volume_ml']} mL, clusters={m['cluster_count']}, side={m['laterality']}, "
            f"territory={m['vascular_territory']}, scanner={b['scanner_meta']['vendor']} {b['scanner_meta']['model_name']}"
        )

    if args.dry_run:
        print("Dry-run complete (no DB writes).")
        return 0

    if not args.database_url:
        print("ERROR: UDA_DATABASE_URL is not set.", file=sys.stderr)
        return 2

    dsn = normalize_dsn(args.database_url)
    bucket_name = args.base_url.rstrip("/").split("/")[-1] or "isles-2022"
    with psycopg.connect(dsn, connect_timeout=15) as conn:
        conn.execute("SET LOCAL search_path = app_runtime, public")
        if args.purge_synthetic:
            if conn.execute("SELECT to_regnamespace('app_runtime') IS NOT NULL").fetchone()[0]:
                raise RuntimeError("Bulk purge requires a disposable pre-cutover database.")
            print("Purging legacy synthetic records...")
            conn.execute("""
                TRUNCATE TABLE
                    lesion_measurement, clinical_feedback, segmentation_mask, inference_task,
                    consultation_minutes, consultation_artifact, consultation_member, consultation_session,
                    study_report_link, report, quarantine_log, study_audit_link, audit_log,
                    study_responsibility, storage_object, series, study, patient
                RESTART IDENTITY CASCADE;
                DELETE FROM app_state WHERE state_key = 'demo';
            """)
        print(f"Upserting {len(bundles)} real ISLES-2022 cases into PostgreSQL...")
        ingest_snake_erd(conn, bundles, bucket_name)
        conn.commit()
    print(f"Successfully ingested {len(bundles)} ISLES-2022 cases into PostgreSQL!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
