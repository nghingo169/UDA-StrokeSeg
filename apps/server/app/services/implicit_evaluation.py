from __future__ import annotations

import math
import re
from difflib import SequenceMatcher


_WORD = re.compile(r"[a-z0-9]+")


def classify_text_edits(
    initial_suggested_text: str,
    final_clinical_note: str,
    *,
    replace_dictation_used: bool = False,
) -> str:
    initial = " ".join(_WORD.findall(initial_suggested_text.casefold()))
    final = " ".join(_WORD.findall(final_clinical_note.casefold()))

    if replace_dictation_used:
        return "OVERRIDDEN"
    if initial == final:
        return "ACCEPTED"

    initial_terms = set(initial.split())
    final_terms = set(final.split())
    preserved_terms = len(initial_terms & final_terms) / max(len(initial_terms), 1)
    similarity = SequenceMatcher(None, initial, final, autojunk=False).ratio()
    if similarity >= 0.72 and preserved_terms >= 0.65:
        return "REFINED"
    return "OVERRIDDEN"


def compute_mask_metrics(
    initial_mask: bytes,
    final_mask: bytes,
    dimensions: tuple[int, int, int],
    voxel_spacing_mm: tuple[float, float, float],
) -> dict[str, float]:
    expected_voxels = math.prod(dimensions)
    if expected_voxels < 1 or len(initial_mask) != expected_voxels or len(final_mask) != expected_voxels:
        raise ValueError("Mask data length must match the supplied dimensions.")
    if any(not math.isfinite(spacing) or spacing <= 0 for spacing in voxel_spacing_mm):
        raise ValueError("Voxel spacing must contain three positive finite values.")
    if any(mask.count(0) + mask.count(1) != expected_voxels for mask in (initial_mask, final_mask)):
        raise ValueError("Mask snapshots must contain only binary values 0 and 1.")

    initial_count = 0
    final_count = 0
    intersection = 0
    for initial, final in zip(initial_mask, final_mask):
        initial_foreground = initial > 0
        final_foreground = final > 0
        initial_count += initial_foreground
        final_count += final_foreground
        intersection += initial_foreground and final_foreground

    total = initial_count + final_count
    dice = 1.0 if total == 0 else (2 * intersection) / total
    voxel_volume_ml = math.prod(voxel_spacing_mm) / 1000
    return {
        "mask_dice_score": dice,
        "mask_volume_delta_ml": (final_count - initial_count) * voxel_volume_ml,
    }
