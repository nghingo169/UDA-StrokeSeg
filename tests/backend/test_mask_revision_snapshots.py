import base64
import gzip
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.schemas.mask_schema import MaskFindingsReview, MaskRevisionRequest
from app.services.critical_findings import revise_findings
from app.services.mask_service import _decode_snapshot


def revision_request(mask: bytes, dimensions: tuple[int, int, int]) -> MaskRevisionRequest:
    return MaskRevisionRequest(
        expected_parent_mask_id=uuid4(),
        expected_parent_version_no=1,
        tool="Brush",
        revision_reason="Correct lesion boundary",
        gzip_base64=base64.b64encode(gzip.compress(mask)).decode("ascii"),
        dimensions=dimensions,
        voxel_spacing_mm=(1.0, 1.0, 1.0),
        dwi_grid={
            "series_id": uuid4(), "storage_object_id": uuid4(), "file_hash": "a" * 64,
            "affine": (1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1),
        },
    )


def test_decode_snapshot_checks_geometry_and_computes_volume() -> None:
    compressed, mask, measurements = _decode_snapshot(revision_request(b"\x00\x01", (2, 1, 1)))

    assert gzip.decompress(compressed) == b"\x00\x01"
    assert mask == b"\x00\x01"
    assert measurements == {"volume_ml": 0.001, "clusters": 1, "foreground_voxels": 1}


def test_decode_snapshot_rejects_wrong_binary_length() -> None:
    with pytest.raises(HTTPException) as exc_info:
        _decode_snapshot(revision_request(b"\x01", (2, 1, 1)))
    assert exc_info.value.status_code == 422
    assert "length does not match" in str(exc_info.value.detail)


def test_decode_snapshot_rejects_non_binary_values() -> None:
    with pytest.raises(HTTPException) as exc_info:
        _decode_snapshot(revision_request(b"\x00\x02", (2, 1, 1)))
    assert exc_info.value.status_code == 422
    assert "only binary values" in str(exc_info.value.detail)


@pytest.mark.parametrize("hemorrhage", [
    {"present": True, "type": "primary_ich"},
    {"present": True, "type": "hemorrhagic_transformation"},
    {"ecass_grade": "HI1"},
    {"ecass_grade": "HI2"},
    {"ecass_grade": "PH1"},
    {"ecass_grade": "PH2"},
    {"ecass_grade": "transformation_ungraded"},
])
def test_revised_empty_outline_preserves_recorded_critical_findings(hemorrhage) -> None:
    stored = {
        "ischemic_lesion": {
            "present": True,
            "signal_characteristics": {"dwi": "hyperintense", "adc": "hypointense", "flair": "isointense"},
            "volume_ml": 4.0,
        },
        "hemorrhage": hemorrhage,
        "vascular_status": {"lvo_detected": True},
        "mass_effect": {"midline_shift_mm": 5.0},
    }
    findings, alerts = revise_findings(stored, None, 0, has_stroke_sequences=True)
    assert findings["ischemic_lesion"]["volume_ml"] == 0
    assert stored["ischemic_lesion"]["volume_ml"] == 4
    assert findings["hemorrhage"]["present"] is True
    assert [alert.code for alert in alerts] == ["DWI_FLAIR_MISMATCH", "LVO", "HEMORRHAGE", "MIDLINE_SHIFT"]
    _, incomplete_alerts = revise_findings(stored, None, 0, has_stroke_sequences=False)
    assert [alert.code for alert in incomplete_alerts] == ["LVO", "HEMORRHAGE", "MIDLINE_SHIFT"]


def test_reviewed_observations_clear_critical_alerts_without_dropping_unedited_fields() -> None:
    stored = {
        "ischemic_lesion": {"present": True, "dwi_flair_mismatch": True,
                           "signal_characteristics": {"dwi": "hyperintense", "adc": "hypointense"}},
        "hemorrhage": {"present": True, "ecass_grade": "HI1"},
        "vascular_status": {"lvo_detected": True, "mra_performed": True},
        "mass_effect": {"midline_shift_mm": 5.0},
    }
    reviewed = MaskFindingsReview.model_validate({
        "ischemic_lesion": {"dwi_flair_mismatch": None, "signal_characteristics": {"flair": "hyperintense"}},
        "hemorrhage": {"present": False, "ecass_grade": None},
        "vascular_status": {"lvo_detected": False},
        "mass_effect": {"midline_shift_mm": 4.99},
    })
    findings, alerts = revise_findings(stored, reviewed, 0.024, has_stroke_sequences=True)
    assert alerts == []
    assert findings["ischemic_lesion"]["signal_characteristics"]["adc"] == "hypointense"
    assert findings["ischemic_lesion"]["volume_ml"] == 0.024
    assert findings["vascular_status"]["mra_performed"]
