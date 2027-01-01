from __future__ import annotations

import re
from difflib import SequenceMatcher

from app.services.mask_snapshot import validate_binary, validate_geometry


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
    expected_voxels = validate_geometry(dimensions, voxel_spacing_mm)
    validate_binary(initial_mask, expected_voxels)
    validate_binary(final_mask, expected_voxels)
    return mask_agreement(initial_mask, final_mask, voxel_spacing_mm[0] * voxel_spacing_mm[1] * voxel_spacing_mm[2] / 1000)


def mask_agreement(initial_mask: bytes, final_mask: bytes, voxel_ml: float) -> dict[str, float]:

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
    return {
        "mask_dice_score": dice,
        "mask_volume_delta_ml": (final_count - initial_count) * voxel_ml,
    }
