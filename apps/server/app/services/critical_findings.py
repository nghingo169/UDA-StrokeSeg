from math import isfinite
from typing import Any

from app.schemas.mask_schema import CriticalFinding, MaskFindingsReview


def _group(value: Any) -> dict:
    return value.copy() if isinstance(value, dict) else {}


def revise_findings(
    stored: Any,
    reviewed: MaskFindingsReview | None,
    volume_ml: float,
    *,
    has_stroke_sequences: bool,
) -> tuple[dict, list[CriticalFinding]]:
    findings = _group(stored)
    if reviewed is not None:
        for name, changes in reviewed.model_dump(exclude_unset=True).items():
            if changes is None:
                continue
            group = _group(findings.get(name))
            if isinstance(changes.get("signal_characteristics"), dict):
                changes["signal_characteristics"] = {
                    **_group(group.get("signal_characteristics")),
                    **changes["signal_characteristics"],
                }
            findings[name] = {**group, **changes}

    lesion = _group(findings.get("ischemic_lesion"))
    # A contour changes the volume measurement. The presence and signal fields
    # come from the scan review, including when the edited outline is empty.
    lesion["volume_ml"] = volume_ml
    findings["ischemic_lesion"] = lesion
    signals = _group(lesion.get("signal_characteristics"))
    dwi, adc, flair = (signals.get(sequence) for sequence in ("dwi", "adc", "flair"))
    mismatch = lesion.get("dwi_flair_mismatch")
    unspecified = (None, "", "unknown", "unavailable")
    reported_mismatch = (
        mismatch is True
        and dwi in ("hyperintense", *unspecified)
        and adc in ("hypointense", *unspecified)
        and flair in ("isointense", *unspecified)
    )
    signal_mismatch = lesion.get("present") is True and mismatch is not False and (
        dwi, adc, flair
    ) == ("hyperintense", "hypointense", "isointense")

    alerts = []
    if has_stroke_sequences and lesion.get("present") is not False and (reported_mismatch or signal_mismatch):
        alerts.append(CriticalFinding(code="DWI_FLAIR_MISMATCH", message="DWI–FLAIR mismatch"))
    if _group(findings.get("vascular_status")).get("lvo_detected") is True:
        alerts.append(CriticalFinding(code="LVO", message="Large vessel occlusion"))

    hemorrhage = _group(findings.get("hemorrhage"))
    hemorrhage_present = hemorrhage.get("present")
    classified = (
        hemorrhage.get("type") in ("primary_ich", "hemorrhagic_transformation")
        or hemorrhage.get("ecass_grade") in ("HI1", "HI2", "PH1", "PH2", "transformation_ungraded")
    )
    if hemorrhage_present is True or (hemorrhage_present is None and classified):
        hemorrhage["present"] = True
        findings["hemorrhage"] = hemorrhage
        alerts.append(CriticalFinding(code="HEMORRHAGE", message="Hemorrhage"))

    shift = _group(findings.get("mass_effect")).get("midline_shift_mm")
    if type(shift) in (float, int) and isfinite(shift) and shift >= 5.0:
        alerts.append(CriticalFinding(code="MIDLINE_SHIFT", message=f"Midline shift {shift:g} mm"))
    return findings, alerts
