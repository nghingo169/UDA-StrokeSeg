import base64
import gzip

import pytest
from fastapi.testclient import TestClient

from app.db import domain
from app.db.session import SessionLocal
from sqlalchemy import text
from app.main import app
from app.schemas.clinical_schema import SignOffRequest
from app.services import sign_off_service
from app.services.implicit_evaluation import classify_text_edits, compute_mask_metrics


def test_classifies_unedited_or_lightly_edited_note():
    initial = "Acute infarct in left MCA territory."

    assert classify_text_edits(initial, initial) == "ACCEPTED"
    assert (
        classify_text_edits(initial, "Acute infarct in the left MCA territory.")
        == "REFINED"
    )


def test_classifies_replacement_and_divergent_note_as_overridden():
    initial = "Acute infarct in left MCA territory."

    assert (
        classify_text_edits(
            initial,
            "No acute infarct. Chronic microvascular change.",
        )
        == "OVERRIDDEN"
    )
    assert (
        classify_text_edits(initial, initial, replace_dictation_used=True)
        == "OVERRIDDEN"
    )


def test_computes_dice_and_signed_volume_delta():
    metrics = compute_mask_metrics(
        b"\x01\x01\x00\x00",
        b"\x01\x00\x01\x00",
        (2, 2, 1),
        (2.0, 3.0, 4.0),
    )

    assert metrics["mask_dice_score"] == 0.5
    assert metrics["mask_volume_delta_ml"] == 0

    expanded = compute_mask_metrics(
        b"\x01\x00\x00\x00",
        b"\x01\x01\x00\x00",
        (2, 2, 1),
        (2.0, 3.0, 4.0),
    )
    assert expanded["mask_volume_delta_ml"] == pytest.approx(0.024)


def test_rejects_mask_geometry_that_does_not_match_data():
    with pytest.raises(ValueError, match="length"):
        compute_mask_metrics(b"\x01", b"\x01", (2, 1, 1), (1.0, 1.0, 1.0))


def test_rejects_nonbinary_sign_off_masks():
    with pytest.raises(ValueError, match="only binary"):
        compute_mask_metrics(b"\x02", b"\x01", (1, 1, 1), (1.0, 1.0, 1.0))


def test_sign_off_persists_implicit_text_and_mask_evaluation(registered_grid, monkeypatch):
    monkeypatch.setattr(sign_off_service, "verify_step_up", lambda *_args: None)
    monkeypatch.setattr(sign_off_service, "publish", lambda *_args, **_kwargs: None)
    grid = registered_grid("AIS-240913-084")
    source = domain.get_study("AIS-240913-084")["mask_id"]
    request = SignOffRequest.model_validate(
        {
            "password": "test",
            "initial_suggested_text": "Acute infarct in left MCA territory.",
            "final_clinical_note": "Acute infarct in the left MCA territory.",
            "initial_mask_base64": "AQEAAA==",
            "final_mask_base64": "AQABAA==",
            "mask_dimensions": [2, 2, 1],
            "mask_voxel_spacing_mm": [2, 3, 4],
            "mask_source_id": source,
            "mask_source_version_no": 1,
            "mask_baseline_id": source,
            "dwi_grid": grid,
            "attest": True,
        }
    )

    signed = sign_off_service.sign_off(
        "AIS-240913-084",
        request,
        "lena.morgan",
        "Dr. Lena Morgan",
    )
    with SessionLocal() as db:
        saved = db.execute(text("""
            SELECT r.initial_suggested_text, r.final_clinical_note, r.initial_mask_data, r.final_mask_data
            FROM report r JOIN study s ON s.study_id = r.study_id
            WHERE s.external_id = 'AIS-240913-084'
        """)).mappings().one()

    assert signed["implicit_evaluation"]["text_classification"] == "REFINED"
    assert signed["implicit_evaluation"]["mask_dice_score"] == pytest.approx(0.5)
    assert saved["initial_suggested_text"] == request.initial_suggested_text
    assert saved["final_clinical_note"] == request.final_clinical_note
    assert saved["initial_mask_data"] == b"\x01\x01\x00\x00"
    assert saved["final_mask_data"] == b"\x01\x00\x01\x00"


def test_physician_receives_the_signed_mask_and_older_reports_have_no_overlay(registered_grid, monkeypatch):
    study_id = "AIS-240913-084"
    grid = registered_grid(study_id)
    old_report_id = domain.list_studies("SignedOff")[0]["id"]
    initial = b"\x01\x00\x00\x00"
    final = b"\x00\x01\x01\x00"

    with SessionLocal.begin() as db:
        db.execute(text("""
            UPDATE segmentation_mask SET mask_type = 'DATASET_REFERENCE', approval_status = 'REFERENCE'
            WHERE study_id = (SELECT study_id FROM study WHERE external_id = :id)
        """), {"id": study_id})

    with TestClient(app) as client:
        def login(username):
            response = client.post("/api/v1/auth/login", json={"username": username, "password": "Pass@123"})
            assert response.status_code == 200
            return {"Authorization": f"Bearer {response.json()['access_token']}"}

        radiologist = login("lena.morgan")
        reference = domain.get_study(study_id)["mask_id"]
        request = {
            "password": "Pass@123",
            "initial_suggested_text": "",
            "final_clinical_note": "Reviewed the supplied image series.",
            "initial_mask_base64": base64.b64encode(gzip.compress(initial)).decode("ascii"),
            "final_mask_base64": base64.b64encode(gzip.compress(final)).decode("ascii"),
            "mask_encoding": "gzip",
            "mask_dimensions": [2, 2, 1],
            "mask_voxel_spacing_mm": [2, 3, 4],
            "mask_baseline_id": reference,
            "mask_source_id": reference,
            "mask_source_version_no": 1,
            "dwi_grid": grid,
        }
        sign_url = f"/api/v1/sign-offs/{study_id}"
        assert client.post(sign_url, headers=radiologist, json=request).status_code == 409
        revision_url = f"/api/v1/masks/{study_id}/revisions"
        revision_request = {
            "expected_parent_mask_id": reference,
            "expected_parent_version_no": 1,
            "tool": "Brush",
            "revision_reason": "Explicit working copy from the reference",
            "gzip_base64": request["final_mask_base64"],
            "dimensions": request["mask_dimensions"],
            "voxel_spacing_mm": request["mask_voxel_spacing_mm"],
            "dwi_grid": grid,
        }
        assert client.post(revision_url, headers=radiologist, json=revision_request).status_code == 409
        revision = client.post(revision_url, headers=radiologist, json={**revision_request, "create_working_copy": True})
        assert revision.status_code == 200, revision.text
        assert revision.json()["parent_mask_id"] == reference
        assert revision.json()["parent_mask_type"] == "DATASET_REFERENCE"
        assert revision.json()["mask_type"] == "HUMAN_REVISION"
        with SessionLocal() as db:
            origin = db.execute(text("SELECT mask_type, approval_status FROM segmentation_mask WHERE mask_id = :id"),
                                {"id": reference}).one()
            assert tuple(origin) == ("DATASET_REFERENCE", "REFERENCE")

        assert client.post(sign_url, headers=radiologist, json=request).status_code == 409
        request["mask_source_id"] = revision.json()["mask_id"]
        request["mask_source_version_no"] = revision.json()["version_no"]
        signed = client.post(sign_url, headers=radiologist, json=request)
        assert signed.status_code == 200, signed.text
        assert signed.json()["implicit_evaluation"]["mask_comparison_baseline"] == "DATASET_REFERENCE"
        assert signed.json()["implicit_evaluation"]["mask_baseline_id"] == reference
        assert signed.json()["implicit_evaluation"]["mask_source_id"] == revision.json()["mask_id"]
        assert signed.json()["implicit_evaluation"]["text_classification"] is None

        physician = login("maya.harris")
        url = f"/api/v1/series/{study_id}/signed-mask"
        response = client.get(url, headers=physician)
        assert response.status_code == 200
        assert response.headers["Cache-Control"] == "no-store"
        mask = response.json()["mask"]
        assert mask["dimensions"] == [2, 2, 1]
        assert mask["voxel_spacing_mm"] == [2, 3, 4]
        assert gzip.decompress(base64.b64decode(mask["gzip_base64"])) == final
        assert client.get(f"/api/v1/series/{old_report_id}/signed-mask", headers=physician).json() == {"mask": None}
        assert client.get(url).status_code == 401
