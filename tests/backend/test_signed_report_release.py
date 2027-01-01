import base64
import gzip
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.db import domain
from app.db.session import SessionLocal
from app.main import app
from app.services.mask_snapshot import measure_mask


STUDY = "AIS-240913-084"
LEGACY = "AIS-240913-063"
SIGN_URL = f"/api/v1/sign-offs/{STUDY}"


def test_positive_zeros_and_face_connected_measurements():
    assert measure_mask(bytes(4), (2, 2, 1), 0.024) == {
        "volume_ml": 0, "clusters": 0, "foreground_voxels": 0,
    }
    assert measure_mask(bytes([1, 0, 0, 1]), (2, 2, 1), 0.024) == {
        "volume_ml": 0.048, "clusters": 2, "foreground_voxels": 2,
    }


def login(client, username):
    response = client.post("/api/v1/auth/login", json={"username": username, "password": "Pass@123"})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def note_payload(note="Reviewed the images and signed the report."):
    return {"password": "Pass@123", "initial_suggested_text": "", "final_clinical_note": note, "attest": True}


def mask_payload(grid, final=bytes([1, 0, 0, 1])):
    source = domain.get_study(STUDY)["mask_id"]
    return {
        **note_payload(),
        "initial_mask_base64": base64.b64encode(bytes([1, 1, 0, 0])).decode(),
        "final_mask_base64": base64.b64encode(final).decode(),
        "mask_source_id": source, "mask_baseline_id": source, "mask_source_version_no": 1,
        "mask_dimensions": [2, 2, 1], "mask_voxel_spacing_mm": [2, 3, 4], "dwi_grid": grid,
    }


def test_retries_and_corrections_keep_earlier_versions(registered_grid):
    payload = mask_payload(registered_grid(STUDY))
    with TestClient(app) as client:
        auth = login(client, "lena.morgan")
        reviewer = login(client, "priya.shah")
        # Both requests can reach the server before either has committed.
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda _: client.post(SIGN_URL, headers=auth, json=payload), range(2)))
        assert all(response.status_code == 200 for response in results), [response.text for response in results]
        first, retry = sorted((response.json() for response in results), key=lambda value: value["replayed"])
        assert first["replayed"] is False and retry["replayed"] is True
        assert retry["signed"] == first["signed"]
        assert retry["report_version"] == first["report_version"] == "RPT-01"
        recompressed = {
            key: base64.b64encode(gzip.compress(base64.b64decode(payload[key]))).decode()
            for key in ("initial_mask_base64", "final_mask_base64")
        }
        alternate_transport = client.post(SIGN_URL, headers=auth, json={**payload, **recompressed, "mask_encoding": "gzip"})
        assert alternate_transport.status_code == 200 and alternate_transport.json()["replayed"]
        assert client.post(SIGN_URL, headers=auth, json={**payload, "final_clinical_note": "Changed"}).status_code == 409

        correction_url = SIGN_URL + "/corrections"
        correction = {
            **payload, "final_clinical_note": "Corrected report.", "expected_report_version": 1,
            "correction_reason": "Correct the signed segmentation.",
            "final_mask_base64": base64.b64encode(bytes([1, 1, 1, 0])).decode(),
        }
        assert client.post(correction_url, headers=reviewer, json=correction).status_code == 403
        corrected = client.post(correction_url, headers=auth, json=correction)
        assert corrected.status_code == 200, corrected.text
        assert corrected.json()["report_version"] == "RPT-02"
        assert client.post(correction_url, headers=auth, json=correction).json()["replayed"]
        assert client.post(correction_url, headers=auth, json={**correction, "correction_reason": "Stale"}).status_code == 409

        physician = login(client, "maya.harris")
        for version, expected, expected_volume in ((1, bytes([1, 0, 0, 1]), 0.048), (2, bytes([1, 1, 1, 0]), 0.072)):
            args = {"headers": physician, "params": {"report_version": version}}
            mask = client.get(f"/api/v1/series/{STUDY}/signed-mask", **args).json()["mask"]
            report = client.get(f"/api/v1/reports/{STUDY}", **args).json()
            assert mask["report_version"] == report["report_version_no"] == version
            assert gzip.decompress(base64.b64decode(mask["gzip_base64"])) == expected
            assert mask["measurements"] == report["signed_mask_measurements"]
            assert report["volume"] == expected_volume
        assert client.get(f"/api/v1/series/{STUDY}/signed-mask?report_version=9", headers=physician).status_code == 404

        replay_after_correction = client.post(SIGN_URL, headers=auth, json=payload)
        assert replay_after_correction.json()["report_version"] == "RPT-01"
        assert replay_after_correction.json()["replayed"]
        note_correction = client.post(correction_url, headers=auth, json={
            **note_payload("Corrected note with the same overlay."),
            "expected_report_version": 2, "correction_reason": "Fix a typo.",
        })
        assert note_correction.status_code == 200, note_correction.text
        assert note_correction.json()["signed_mask_measurements"] == corrected.json()["signed_mask_measurements"]

    with SessionLocal() as db:
        releases = db.execute(text("""
            SELECT r.report_version, r.report_id, r.supersedes_report_id
            FROM report r JOIN study s USING (study_id)
            WHERE s.external_id = :study ORDER BY r.report_version
        """), {"study": STUDY}).all()
        assert [row.report_version for row in releases] == [1, 2, 3]
        assert releases[1].supersedes_report_id == releases[0].report_id
        assert releases[2].supersedes_report_id == releases[1].report_id
        assert db.execute(text("""
            SELECT count(*) FROM audit_log WHERE entity_id IN (:first, :second, :third)
        """), dict(zip(("first", "second", "third"), (row.report_id for row in releases)))).scalar_one() == 3


def test_signed_measurements_follow_edited_snapshot_and_validate_the_source(registered_grid):
    grid = registered_grid(STUDY)
    payload = mask_payload(grid, final=bytes(4))
    with TestClient(app) as client:
        auth = login(client, "lena.morgan")
        assert client.post(SIGN_URL, headers=auth, json=note_payload()).status_code == 409
        assert client.post(SIGN_URL, headers=auth, json={**payload, "mask_source_version_no": 2}).status_code == 409
        wrong_affine = {**grid, "affine": list(grid["affine"])}
        wrong_affine["affine"][3] = 1
        assert client.post(SIGN_URL, headers=auth, json={**payload, "dwi_grid": wrong_affine}).status_code == 409
        assert client.post(SIGN_URL, headers=auth, json={**payload, "mask_dimensions": [4, 1, 1]}).status_code == 409
        bad_hash = {**grid, "file_hash": "b" * 64}
        assert client.post(SIGN_URL, headers=auth, json={**payload, "dwi_grid": bad_hash}).status_code == 409
        incomplete = dict(payload)
        del incomplete["mask_source_id"]
        assert client.post(SIGN_URL, headers=auth, json=incomplete).status_code == 422
        with SessionLocal.begin() as db:
            db.execute(text("""
                UPDATE inference_task SET output_metadata = output_metadata || '{"shape":[4,1,1]}'::jsonb
                WHERE task_id = (SELECT task_id FROM segmentation_mask WHERE mask_id = :mask)
            """), {"mask": payload["mask_source_id"]})
        assert client.post(SIGN_URL, headers=auth, json=payload).status_code == 409
        with SessionLocal.begin() as db:
            db.execute(text("""
                UPDATE inference_task SET output_metadata = output_metadata || '{"shape":[2,2,1]}'::jsonb
                WHERE task_id = (SELECT task_id FROM segmentation_mask WHERE mask_id = :mask)
            """), {"mask": payload["mask_source_id"]})

        signed = client.post(SIGN_URL, headers=auth, json=payload)
        assert signed.status_code == 200, signed.text
        assert signed.json()["signed_mask_measurements"] == {"volume_ml": 0, "foreground_voxels": 0, "clusters": 0}
        with SessionLocal.begin() as db:
            db.execute(text("UPDATE lesion_measurement SET lesion_volume = 999 WHERE mask_id = :id"),
                       {"id": payload["mask_source_id"]})
        physician = login(client, "maya.harris")
        cases = client.get("/api/v1/studies/signed", headers=physician).json()
        item = next(row for row in cases if row["id"] == STUDY)
        assert item["measurement_available"] and item["has_signed_mask"]
        assert item["volume"] == item["clusters"] == 0
        signed_mask = client.get(f"/api/v1/series/{STUDY}/signed-mask", headers=physician).json()["mask"]
        assert signed_mask["measurements"] == item["signed_mask_measurements"]
        assert signed_mask["dwi_grid"] == grid
        assert gzip.decompress(base64.b64decode(signed_mask["gzip_base64"])) == bytes(4)


def test_reports_without_snapshots_do_not_fall_back_to_working_measurements(seeded_db):
    with SessionLocal.begin() as db:
        db.execute(text("""
            UPDATE segmentation_mask SET object_key = NULL WHERE study_id =
                (SELECT study_id FROM study WHERE external_id = :study)
        """), {"study": STUDY})
    with TestClient(app) as client:
        radiologist = login(client, "lena.morgan")
        signed = client.post(SIGN_URL, headers=radiologist, json=note_payload())
        assert signed.status_code == 200, signed.text
        assert signed.json()["signed_mask_status"] == "NO_MASK"
        physician = login(client, "maya.harris")
        studies = {row["id"]: row for row in client.get("/api/v1/studies/signed", headers=physician).json()}
        for study_id, status in ((STUDY, "NO_MASK"), (LEGACY, "LEGACY_NO_SNAPSHOT")):
            report = client.get(f"/api/v1/reports/{study_id}", headers=physician).json()
            assert studies[study_id]["signed_mask_status"] == report["signed_mask_status"] == status
            assert studies[study_id]["volume"] is None and report["volume"] is None
            assert not studies[study_id]["measurement_available"]
            assert client.get(f"/api/v1/series/{study_id}/signed-mask", headers=physician).json() == {"mask": None}
