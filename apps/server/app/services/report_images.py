"""Freeze aligned, local reference slices at sign-off. Never retrieve live images at export."""
import base64
import hashlib
import logging
from io import BytesIO

from sqlalchemy import text

from app.services.imaging_sources import local_isles_file

log = logging.getLogger(__name__)


def _thumbnail(plane, mask, spacing):
    import numpy as np
    from PIL import Image

    data = np.nan_to_num(plane.astype(float))
    lo, hi = np.percentile(data, (1, 99.8))
    if hi <= lo:
        return None
    gray = np.clip((data - lo) * 255 / (hi - lo), 0, 255)
    rgb = np.repeat(gray[..., None], 3, axis=2)
    rgb[mask] = rgb[mask] * 0.55 + np.array([87, 206, 198]) * 0.45
    image = Image.fromarray(rgb.astype("uint8"))
    ratio = image.width * spacing[0] / (image.height * spacing[1])
    if not 0.2 <= ratio <= 5:
        return None
    image = image.resize((round(384 * min(1, ratio)), round(384 / max(1, ratio))))
    out = BytesIO()
    image.save(out, format="PNG")
    return base64.b64encode(out.getvalue()).decode("ascii")


def freeze_images(db, study_id, snapshot):
    grid = snapshot.get("signed_mask_grid")
    if not grid or snapshot.get("final_mask_data") is None:
        return {}
    sources = db.execute(text("""
        SELECT upper(btrim(coalesce(nullif(btrim(se.sequence_type), ''), se.modality))) AS modality,
               so.object_key, so.file_hash, so.storage_object_id
        FROM series se JOIN storage_object so ON so.series_id = se.series_id
        WHERE se.study_id = :study AND so.bucket = 'isles-2022'
        ORDER BY se.series_number NULLS LAST, se.series_id, so.storage_object_id
    """), {"study": study_id}).mappings()
    return render_slices(sources, snapshot)


def render_slices(sources, snapshot):
    import numpy as np

    grid = snapshot["signed_mask_grid"]
    shape = tuple(snapshot["mask_dimensions"])
    masks = np.frombuffer(snapshot["final_mask_data"], dtype=np.uint8).reshape(shape[::-1])
    counts = masks.sum(axis=(1, 2))
    if not counts.max():
        return {}
    indices = np.argsort(-counts.astype(float), kind="stable")
    main = int(indices[0])
    result = {}
    for row in sources:
        name = row["modality"]
        if name not in ("DWI", "ADC", "FLAIR") or name in result:
            continue
        if name == "DWI" and str(row["storage_object_id"]) != str(grid["storage_object_id"]):
            continue
        try:
            path = local_isles_file(row["object_key"])
            if not path:
                continue
            with path.open("rb") as stream:
                digest = hashlib.file_digest(stream, "sha256").hexdigest()
            if digest != str(row["file_hash"]).lower() or (name == "DWI" and digest != grid["file_hash"]):
                continue
            import nibabel as nib
            scan = nib.load(str(path))
            if tuple(scan.shape) != shape or not np.allclose(scan.affine, np.array(grid["affine"]).reshape(4, 4), atol=1e-4, rtol=0):
                continue
            for z in ([main, int(indices[1])] if name == "DWI" and len(indices)>1 and counts[indices[1]] else [main]):
                png = _thumbnail(np.asarray(scan.dataobj[:, :, z]).T[::-1], masks[z].astype(bool), snapshot["mask_voxel_spacing_mm"])
                if png:
                    result[name if z == main else "Second DWI"] = {"png": png, "slice": z + 1}
        except Exception:
            # Optional illustrations must not make a valid release dependent on a local file.
            log.warning("Unable to freeze %s report thumbnail", name)
    return result if "DWI" in result else {}
