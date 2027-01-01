"""Read the existing public cohort's registered ISLES images from disk only."""
import math
from pathlib import Path

import numpy as np

from ops.scripts.ingest_isles_2022 import parse_nifti_gz


ROOT = (Path(__file__).resolve().parents[3] / "src/data/ISLES-2022").resolve()


def _read(key):
    if not key or Path(key).anchor or ":" in key or not key.endswith(".nii.gz"):
        raise ValueError("Expected a registered relative NIfTI key")
    path = (ROOT / key).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        raise ValueError("Registered image missing from local ISLES directory")
    return parse_nifti_gz(path.read_bytes())


def _check_grid(image, dims, spacing, affine):
    if ([image.cols, image.rows, image.depth] != dims
            or list(image.spacing) != spacing or image.affine != affine):
        raise ValueError("Image geometry differs from its registered grid")


def _binary(image, count):
    # ISLES masks include signed int16 data scaled to [0, 1].
    dtype = {4: "i2", 512: "u2", 64: "f8"}.get(image.datatype)
    if not dtype or image.bitpix != int(dtype[1]) * 8:
        raise ValueError("Unexpected ISLES mask datatype")
    values = np.frombuffer(image.raw_bytes, image.endian + dtype, offset=image.vox_offset)
    if values.size != count:
        raise ValueError("Mask payload length differs from DWI")
    scaled = values.astype(np.float64) * image.scl_slope + image.scl_inter
    binary = (scaled >= 0.5).astype(np.uint8)
    if not np.allclose(scaled, binary, atol=1e-6, rtol=0):
        raise ValueError("ISLES mask contains nonbinary values")
    return binary.tobytes()


def load_images(conn):
    """Validate each MRI in its own grid and the AI_DRAFT mask on DWI."""
    studies = {study: {} for study, in conn.execute("""
        SELECT study_id FROM public.study JOIN app_runtime.study USING (study_id)
    """)}
    if len(studies) != 60:
        raise ValueError("Expected 60 existing public studies in app_runtime")
    for study, seq, series, storage, key, size, digest, dims, spacing, affine in conn.execute("""
        SELECT s.study_id, s.sequence_type, s.series_id, o.storage_object_id,
               o.object_key, o.file_size, o.file_hash, s.metadata->'dims',
               s.voxel_spacing, s.affine_matrix
        FROM app_runtime.series s JOIN app_runtime.storage_object o USING (series_id)
        WHERE s.study_id = ANY(%s) AND s.sequence_type IN ('DWI','ADC','FLAIR')
    """, (list(studies),)):
        case = studies[study]
        if seq in case:
            raise ValueError("Ambiguous MRI registration")
        image = _read(key)
        if image.sha256 != digest or image.compressed_size != size:
            raise ValueError("MRI file differs from registered size or SHA-256")
        _check_grid(image, dims, spacing, affine)
        case[seq] = key
        if seq == "DWI":
            grid = dict(series_id=str(series), storage_object_id=str(storage),
                        file_hash=digest, affine=sum(affine, []))
            case.update(grid=grid, dims=dims, spacing=spacing, affine=affine)

    images = {}
    for study, mask_id, key in conn.execute("""
        SELECT study_id, mask_id, object_key FROM app_runtime.segmentation_mask
        WHERE study_id = ANY(%s) AND mask_type = 'AI_DRAFT'
    """, (list(studies),)):
        case = studies[study]
        if study in images or not {"DWI", "ADC", "FLAIR"} <= case.keys():
            raise ValueError("Duplicate AI draft or incomplete MRI registration")
        # The mask table has no digest. Require the matching BIDS derivative.
        subject = case["DWI"].split("/")[0]
        if (key != f"derivatives/{subject}/ses-0001/{subject}_ses-0001_msk.nii.gz"
                or any(not case[seq].startswith(subject + "/") for seq in ("ADC", "FLAIR"))):
            raise ValueError("Inconsistent ISLES subject across registered files")
        mask = _read(key)
        _check_grid(mask, case["dims"], case["spacing"], case["affine"])
        images[study] = dict(mask_id=mask_id, grid=case["grid"], dims=case["dims"],
                             spacing=case["spacing"], voxels=_binary(mask, math.prod(case["dims"])))
    if images.keys() != studies.keys():
        raise ValueError("Missing AI draft for existing public study")
    return images
