import json
from copy import deepcopy

import pytest

from app.services import retained_measurements as service


@pytest.fixture
def match(tmp_path, monkeypatch):
    monkeypatch.setattr(service.settings, "cloud_api", False)
    path = tmp_path / "index.json"
    monkeypatch.setattr(service, "_INDEX", path)
    signals = dict(volume_ml=2.3, clusters=3, side="Left hemisphere", territory="MCA")
    path.write_text(json.dumps({"sha": dict(checkpoint="ck", inputs={"DWI":"x"},
                                             measurements=signals, suggestion="new draft")}))
    study = dict(mask_type="AI_DRAFT", mask_approval_status="DRAFT", mask_id="first",
                 inference_mode="primary", inference_status="COMPLETED", inference_checkpoint="ck",
                 volume=2.3, clusters=3, findings={"hemorrhage": {"present": True}})
    row = dict(current_inference_mask=True, artifact_digest="sha", inference_inputs={"DWI":"x"})
    return study, row


def test_auto_fields_do_not_replace_reviewed_fields(match):
    study, row = match
    service.attach_measurements(study, row)
    assert study["findings"]["automated_measurements"]["mask_id"] == "first"
    assert study["findings"]["hemorrhage"]["present"]
    assert study["territory"] == "MCA"


@pytest.mark.parametrize("change", [
    {"signed": True}, {"report_version": 1}, {"clinical_note_draft": "manually edited"},
    {"mask_type": "HUMAN_REVISION"}, {"inference_mode": "comparison"}, {"volume": 4},
    {"inference_checkpoint": "another"}, {"mask_approval_status": "APPROVED"},
])
def test_protected_or_unmatched_record_unchanged(match, change):
    study, row = match
    study.update(change)
    before = deepcopy(study)
    service.attach_measurements(study, row)
    assert study == before


@pytest.mark.parametrize("change", [
    {"current_inference_mask": False}, {"artifact_digest": "other"}, {"inference_inputs": {"DWI":"y"}},
])
def test_no_cross_case_reuse(match, change):
    study, row = match
    before = deepcopy(study)
    service.attach_measurements(study, {**row, **change})
    assert study == before
