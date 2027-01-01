"""Read-only enrichment of original, unreviewed ISLES drafts in local development."""
import json
from functools import lru_cache
from pathlib import Path

from app.core.config import settings

_INDEX = Path(__file__).resolve().parents[4] / "artifacts/stage7-check/measurements.json"


@lru_cache(maxsize=1)
def _load(path, stamp):
    return json.loads(path.read_text(encoding="utf-8"))


def attach_measurements(study, row):
    if (settings.cloud_api or study.get("mask_type") != "AI_DRAFT" or not study.get("mask_id")
            or study.get("mask_approval_status") != "DRAFT" or study.get("report_version") is not None
            or study.get("signed") or study.get("clinical_note") or study.get("clinical_note_draft")
            or study.get("inference_mode") != "primary" or study.get("inference_status") != "COMPLETED"
            or (study.get("findings") or {}).get("automated_measurements")
            or not row.get("current_inference_mask") or not row.get("artifact_digest")):
        return
    try:
        index = _load(_INDEX, _INDEX.stat().st_mtime_ns)
        record = index.get(row["artifact_digest"])
        if (not record or record["checkpoint"] != study["inference_checkpoint"]
                or record["inputs"] != row.get("inference_inputs")):
            return
        auto = record["measurements"]
        if abs(auto["volume_ml"] - study["volume"]) >= .005 or auto["clusters"] != study["clusters"]:
            return
        if study.get("territory") not in ("Undetermined", "-", None, auto["territory"]):
            return
        if study.get("side") not in ("Undetermined", "-", None, auto["side"]):
            return
        note = record["suggestion"]
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        return
    study["findings"] = {**(study.get("findings") or {}),
                         "automated_measurements": {**auto, "mask_id": study["mask_id"]}}
    study["side"] = auto["side"]
    study["territory"] = auto["territory"]
    study["suggested_note"] = note
