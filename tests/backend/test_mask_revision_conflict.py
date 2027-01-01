"""Concurrent mask revision => 409 Conflict"""

import base64
import gzip

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.db import domain
from app.db.session import SessionLocal
from app.main import app
from app.core.config import settings


def test_mask_revision_conflict(registered_grid, monkeypatch):
    study_id = "AIS-240913-084"
    grid = registered_grid(study_id)
    parent_id = str(domain.get_study(study_id)["mask_id"])
    monkeypatch.setattr("app.services.mask_service.publish", lambda *_: None)

    payload = {
        "expected_parent_mask_id": parent_id,
        "expected_parent_version_no": 1,
        "tool": "Brush",
        "revision_reason": "Correct lesion boundary",
        "gzip_base64": base64.b64encode(gzip.compress(b"\x01\x00\x00\x00")).decode("ascii"),
        "dimensions": [2, 2, 1],
        "voxel_spacing_mm": [2, 3, 4],
        "dwi_grid": grid,
    }
    url = f"/api/v1/masks/{study_id}/revisions"

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={
            "username": "lena.morgan",
            "password": "Pass@123",  # postgres_schema đặt mật khẩu demo này
        })
        assert login.status_code == 200, login.text
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

        first = client.post(url, headers=headers, json=payload)
        assert first.status_code == 200, first.text
        assert first.json()["parent_mask_id"] == parent_id
        assert first.json()["version_no"] == 2

        stale = client.post(url, headers=headers, json=payload)
        assert stale.status_code == 409, stale.text
        assert stale.json()["detail"] == "The mask changed in another session. Reload the study."

    with SessionLocal() as db:
        children = db.execute(text("""
            SELECT mask_id FROM segmentation_mask WHERE parent_mask_id = :parent
        """), {"parent": parent_id}).scalars().all()

    assert [str(mask_id) for mask_id in children] == [first.json()["mask_id"]]


def test_mask_revision_stores_and_returns_updated_critical_findings(registered_grid, monkeypatch):
    study_id = "AIS-240913-084"
    grid = registered_grid(study_id)
    parent_id = str(domain.get_study(study_id)["mask_id"])
    monkeypatch.setattr(settings, "isles_base_url", "https://fixture.invalid/series")
    payload = {
        "expected_parent_mask_id": parent_id,
        "expected_parent_version_no": 1,
        "tool": "Brush",
        "revision_reason": "Review outline and imaging findings",
        "gzip_base64": base64.b64encode(gzip.compress(b"\x01\x00\x00\x00")).decode("ascii"),
        "dimensions": [2, 2, 1],
        "voxel_spacing_mm": [2, 3, 4],
        "dwi_grid": grid,
        "reviewed_findings": {
            "ischemic_lesion": {"present": True, "dwi_flair_mismatch": True},
            "hemorrhage": {"present": True, "type": "hemorrhagic_transformation", "ecass_grade": "HI2"},
            "vascular_status": {"lvo_detected": True, "occluded_vessel": "Left MCA"},
            "mass_effect": {"midline_shift_mm": 5.0},
        },
    }
    url = f"/api/v1/masks/{study_id}/revisions"
    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={"username": "lena.morgan", "password": "Pass@123"})
        assert login.status_code == 200, login.text
        headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
        first = client.post(url, headers=headers, json=payload)
        assert first.status_code == 200, first.text
        result = first.json()
        assert result["findings"]["ischemic_lesion"]["volume_ml"] == result["volume_ml"] == 0.024
        assert {item["code"] for item in result["clinical_alerts"]} == {
            "DWI_FLAIR_MISMATCH", "LVO", "HEMORRHAGE", "MIDLINE_SHIFT",
        }
        detail = client.get(f"/api/v1/studies/{study_id}", headers=headers)
        assert detail.status_code == 200, detail.text
        assert detail.json()["findings"] == result["findings"]

        payload.update(
            expected_parent_mask_id=result["mask_id"], expected_parent_version_no=result["version_no"],
            reviewed_findings={
                "ischemic_lesion": {"dwi_flair_mismatch": False},
                "hemorrhage": {"present": False, "type": "none", "ecass_grade": None},
                "vascular_status": {"lvo_detected": False, "occluded_vessel": None},
                "mass_effect": {"midline_shift_mm": 4.99},
            },
        )
        second = client.post(url, headers=headers, json=payload)
        assert second.status_code == 200, second.text
        assert second.json()["clinical_alerts"] == []
        detail = client.get(f"/api/v1/studies/{study_id}", headers=headers)
        assert detail.json()["clinical_alerts"] == []
