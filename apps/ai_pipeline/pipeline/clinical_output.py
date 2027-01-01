"""Native-space measurements and an unsigned English draft from a binary mask."""

from itertools import product
from pathlib import Path

import nibabel as nib
import numpy as np
from scipy import ndimage
from scipy.spatial import ConvexHull, distance


UNKNOWN = "Undetermined"


def _laterality(mask, image):
    # Stage 7 fallback: split at the image midpoint, correcting native axis order/sign.
    if not (image.header["sform_code"] or image.header["qform_code"]):
        return UNKNOWN
    codes = nib.aff2axcodes(image.affine)
    axis = next(i for i, code in enumerate(codes) if code in ("L", "R"))
    counts = mask.sum(axis=tuple(i for i in range(3) if i != axis))
    if codes[axis] == "L":
        counts = counts[::-1]
    half = len(counts) // 2
    left, right = counts[:half].sum(), counts[len(counts) - half:].sum()
    if left + right == 0:
        return UNKNOWN
    if max(left, right) >= 0.7 * counts.sum():
        return "Left hemisphere" if left > right else "Right hemisphere"
    return "Bilateral" if left and right else UNKNOWN


def _territory(mask, image, registered_atlas_path, details=None):
    # Only accept the case-specific Stage 7 Liu level-1 atlas already registered
    # to this native grid. A template in MNI space cannot be overlaid directly.
    if registered_atlas_path is None:
        return UNKNOWN
    atlas = nib.load(registered_atlas_path)
    if atlas.shape != image.shape or not np.allclose(atlas.affine, image.affine, atol=1e-4):
        return UNKNOWN
    labels = np.asanyarray(atlas.dataobj)[mask]
    if not np.isin(labels, np.arange(33)).all():
        return UNKNOWN
    counts = np.bincount(labels.astype(int), minlength=33)
    # Liu level 1 -> bilateral level 2. Medial lenticulostriate labels 3/4
    # belong to ACA in the source table. Retain notebook grouping for comparison.
    totals = {
        "ACA": counts[1:5].sum(),
        "MCA": counts[5:17].sum(),
        "PCA": counts[17:25].sum(),
        "Vertebrobasilar": counts[25:31].sum(),
    }
    def dominant(votes):
        peak = max(votes.values())
        return max(votes, key=votes.get) if peak and list(votes.values()).count(peak) == 1 else UNKNOWN

    assigned = int(sum(totals.values()))
    if details is not None:
        previous = {**totals, "ACA": counts[1:3].sum(), "MCA": counts[3:17].sum()}
        details.update(territory_voxels={k: int(v) for k, v in totals.items()},
                       notebook_territory=dominant(previous), assigned_voxels=assigned,
                       excluded_voxels=int(labels.size - assigned), label_table="Liu_182_level1_to_level2")
    if not assigned or 2 * max(totals.values()) <= labels.size:
        if details is not None:
            details["reason"] = "no_majority" if assigned else "no_arterial_label"
        return UNKNOWN
    return dominant(totals)


def _surface(mask, basis):
    # Each transition along one axis exposes a face spanned by the other two.
    area = 0.0
    for i in range(3):
        faces = np.count_nonzero(np.diff(mask, axis=i, prepend=False, append=False))
        area += faces * np.linalg.norm(np.cross(basis[:, i - 1], basis[:, i - 2]))
    return float(area)


def _diameter(mask, basis):
    """3-D Feret diameter of the largest six-connected focus, including voxel extents."""
    labels, _ = ndimage.label(mask)
    largest = np.bincount(labels.ravel())[1:].argmax() + 1
    focus = labels == largest
    # Interior points on a voxel row cannot be endpoints of a maximum chord.
    x, y = np.nonzero(focus.any(axis=2))
    start = focus.argmax(axis=2)[x, y]
    end = focus.shape[2] - 1 - focus[:, :, ::-1].argmax(axis=2)[x, y]
    endpoints = np.vstack([np.column_stack((x, y, z)) for z in (start, end)])
    corners = (endpoints[:, None, :] + np.array(list(product((0, 1), repeat=3)))).reshape(-1, 3)
    vertices = corners[ConvexHull(corners).vertices] @ basis.T
    # Bound temporary distance matrices even for a finely sampled contour.
    return float(max(distance.cdist(vertices[i:i + 128], vertices[i:]).max()
                     for i in range(0, len(vertices), 128)))


def _draft(data, revised):
    technique = "Human-revised segmentation on the native DWI grid" if revised else "Automated UDA-StrokeSeg segmentation in native MRI space"
    side, territory = data["laterality"], data["vascular_territory"]
    if data["lesion_voxels"]:
        location = f"Estimated side by image midpoint: {side.lower()}."
        if side == UNKNOWN:
            location = "Laterality undetermined."
        size = (f"Mask volume {data['lesion_volume_ml']:.3f} mL. "
                f"Connected components: {data['cluster_count']}. "
                f"Largest component diameter {data['diameter_mm']:.2f} mm. "
                f"Total voxel surface area {data['surface_area_mm2']:.2f} mm².")
        impression = f"Candidate lesion mask requires confirmation. {location}"
    else:
        size = "Empty mask (0 mL)."
        impression = "No lesion segmented. An empty mask does not exclude pathology."
    auto = data["automated_measurements"]
    signals = auto.get("signals", {})

    def ratio(key):
        item = signals.get(key, {})
        return f"{key.upper()} {item['ratio']:.2f}×" if "ratio" in item else f"{key.upper()} unavailable"

    reason = {
        "empty_mask": "Empty mask",
        "sources_unavailable": "Source images unavailable",
        "invalid_sources": "Invalid source geometry or image data",
        "dwi_grid_mismatch": "DWI grid mismatch",
    }.get(auto["status"], "No paired samples")
    diffusion = f"{reason}. Review DWI and ADC."
    flair = "No paired FLAIR comparison. Review DWI–FLAIR mismatch."
    if signals:
        diffusion = f"Mask vs mirrored control (median signal): {ratio('dwi')}, {ratio('adc')}. Verify alignment and restriction."
        flair = f"{ratio('flair')} vs mirrored control. Review DWI–FLAIR mismatch."
        if auto.get("mismatch_review") == "dwi_higher_adc_lower_flair_not_higher":
            flair += " Higher DWI, lower ADC and no higher FLAIR signal in paired samples. Confirm visually."
    mapping = f"Candidate territory: {territory}." if territory != UNKNOWN else "Territory requires image review."
    mapping = {
        "unavailable": "No registered arterial atlas.",
        "empty_mask": "No segmented region to localize.",
        "registration_failed": "Atlas registration unavailable.",
        "registration_needs_review": "Atlas alignment requires review.",
        "unresolved": "No majority arterial territory in the mask.",
    }.get(auto["atlas"]["status"], mapping)
    score = ("DWI-ASPECTS pending region-by-region review." if territory == "MCA"
             else "DWI-ASPECTS pending territory review." if territory == UNKNOWN
             else "Verify ASPECTS applicability against the candidate territory.")
    return (
        f"Technique:\n• {technique}.\n\n"
        "Findings:\n"
        f"• Diffusion: {diffusion}\n"
        f"• FLAIR: {flair}\n"
        f"• Core & score: {size} {score}\n"
        "• Hemorrhage: Review susceptibility images if available. The mask cannot exclude bleeding.\n"
        "• Mass effect: Review source images for displacement and midline shift.\n"
        f"• Vessels: {mapping} Review vessel patency separately.\n"
        "• Other findings: Review areas outside the segmentation.\n\n"
        f"Impression:\n• {impression}\n\n"
        "Recommendation:\n• Review the source images and verify the segmentation before signing."
    )


def enrich(mask_path: Path, metrics: dict, *, registered_atlas_path: Path | None = None, source_paths=None) -> dict:
    return _enrich_image(nib.load(mask_path), metrics, registered_atlas_path, revised=False, source_paths=source_paths)


def enrich_revision(mask_data: bytes, dimensions, affine, measurements: dict, *, source_paths=None) -> dict:
    """Undo niftiDataset.ts's display row reversal before applying the native DWI affine."""
    display = np.frombuffer(mask_data, dtype=np.uint8).reshape(dimensions, order="F")
    raw = display[:, ::-1, :]
    image = nib.Nifti1Image(raw, np.asarray(affine, dtype=float).reshape(4, 4))
    return _enrich_image(image, {
        "lesion_voxels": measurements["foreground_voxels"],
        "lesion_volume_ml": measurements["volume_ml"],
        "cluster_count": measurements["clusters"],
    }, None, revised=True, source_paths=source_paths)


def _enrich_image(image, metrics, registered_atlas_path, *, revised, source_paths):
    raw = np.asanyarray(image.dataobj)
    if raw.ndim != 3 or not ((raw == 0) | (raw == 1)).all():
        raise ValueError("Expected a binary 3-D segmentation mask")
    mask = raw.astype(bool)
    if int(mask.sum()) != metrics["lesion_voxels"]:
        raise ValueError("Segmentation differs from inference voxel count")
    if image.header.get_xyzt_units()[0] not in ("unknown", "mm"):
        raise ValueError("Expected native MRI coordinates in millimetres")
    basis = image.affine[:3, :3]
    if not np.isfinite(basis).all() or np.linalg.matrix_rank(basis) != 3:
        raise ValueError("Invalid voxel geometry")
    from .stage7 import analyze
    present = bool(metrics["lesion_voxels"])
    automated, territory = analyze(image, source_paths, registered_atlas_path)
    side = _laterality(mask, image) if present else UNKNOWN
    result = {
        **metrics,
        "laterality": side,
        "vascular_territory": territory,
        "automated_measurements": {**automated, "volume_ml": metrics["lesion_volume_ml"],
                                   "clusters": metrics["cluster_count"], "side": side,
                                   "territory": territory},
        "diameter_mm": round(_diameter(mask, basis), 6) if present else 0.0,
        "surface_area_mm2": round(_surface(mask, basis), 6) if present else 0.0,
    }
    result["suggested_text"] = _draft(result, revised)
    return result
