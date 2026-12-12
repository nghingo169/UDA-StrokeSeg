import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from uuid import uuid4

from app.core.config import settings
from app.db.session import SessionLocal
from app.main import app


ACTIVE = "AIS-240913-084"
SIGNED = "AIS-240913-063"


@pytest.mark.parametrize("path", [
    f"/series/{ACTIVE}",
    f"/series/{SIGNED}/signed-mask",
    f"/masks/{ACTIVE}",
    f"/masks/{ACTIVE}/revisions/latest",
    f"/Report/{ACTIVE}/draft",
    f"/Report/{SIGNED}",
    f"/Report/{SIGNED}/pdf",
    f"/studies/{ACTIVE}",
    "/studies",
    "/studies/signed",
])
def test_clinical_reads_require_a_valid_bearer(path):
    client = TestClient(app)
    assert client.get("/api/v1" + path).status_code == 401
    assert client.get("/api/v1" + path, headers={"Authorization": "Bearer invalid"}).status_code == 401


def test_study_read_permissions_follow_release_and_consultation_membership(seeded_db, monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "demo_mode", True)
    monkeypatch.setattr(settings, "isles_data_root", tmp_path)
    monkeypatch.setattr(settings, "inference_artifact_dir", tmp_path)
    attempt_id = uuid4()
    with SessionLocal.begin() as db:
        session_id = db.execute(text("""
            INSERT INTO consultation_session(external_id, study_id, status)
            SELECT 'TEST-IMAGING-CONSULT', study_id, 'LIVE' FROM study WHERE external_id = :study
            RETURNING consultation_id
        """), {"study": ACTIVE}).scalar_one()
        db.execute(text("""
            INSERT INTO consultation_member(consultation_id, user_id, external_user_id)
            SELECT :session_id, user_id, user_id::text FROM app_user WHERE username = 'maya.harris'
        """), {"session_id": session_id})
        task_id = db.execute(text("""
            SELECT task_id FROM inference_task
            WHERE study_id = (SELECT study_id FROM study WHERE external_id = :study)
            AND status = 'COMPLETED' LIMIT 1
        """), {"study": ACTIVE}).scalar_one()
        artifact_key = f"{task_id}/{attempt_id}/mask.nii.gz"
        db.execute(text("""
            UPDATE inference_task SET output_metadata = jsonb_build_object('artifact_key', CAST(:key AS text))
            WHERE task_id = :task
        """), {"task": task_id, "key": artifact_key})
        object_key = db.execute(text("""
            SELECT so.object_key FROM storage_object so JOIN series se ON se.series_id = so.series_id
            JOIN study st ON st.study_id = se.study_id WHERE st.external_id = :study LIMIT 1
        """), {"study": ACTIVE}).scalar_one()
    for key in (artifact_key, object_key):
        file = tmp_path / key
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(b"test-imaging-file")

    with TestClient(app) as client:
        def login(username):
            response = client.post("/api/v1/auth/login", json={"username": username, "password": "Pass@123"})
            assert response.status_code == 200, response.text
            return {"Authorization": "Bearer " + response.json()["access_token"]}

        def get(path, headers, **kwargs):
            return client.get("/api/v1" + path, headers=headers, **kwargs)

        radiologist = login("lena.morgan")
        physician = login("maya.harris")
        operations = login("thomas.nguyen")
        context = {"consultation_id": "TEST-IMAGING-CONSULT"}

        series = get(f"/series/{ACTIVE}", radiologist)
        assert series.status_code == 200, series.text
        mask = next(item for item in series.json()["series"] if item["modality"] == "MASK")
        assert (mask["mask_type"], mask["approval_status"], mask["editable"]) == ("AI_DRAFT", "DRAFT", True)
        assert get(f"/Report/{ACTIVE}/draft", radiologist).status_code == 200
        assert get(f"/Report/{ACTIVE}/draft", physician).status_code == 403
        assert get(f"/Report/{SIGNED}", physician).status_code == 200
        assert get(f"/Report/{SIGNED}/pdf?draft=true", physician).status_code == 403
        assert get("/studies/signed", physician).status_code == 200
        assert get("/studies/signed", operations).status_code == 403
        assert get(f"/series/{ACTIVE}", operations).status_code == 403
        assert set(get("/studies", physician).json()[0]) == {"id", "status"}

        released = get(f"/series/{SIGNED}", physician)
        assert released.status_code == 200, released.text
        assert all(item["modality"] != "MASK" for item in released.json()["series"])
        assert get(f"/series/{ACTIVE}", physician).status_code == 403
        assert get(f"/studies/{ACTIVE}", physician).status_code == 403
        assert get(f"/series/{ACTIVE}", physician, params=context).status_code == 200
        assert get(f"/studies/{ACTIVE}", physician, params=context).status_code == 200
        assert get(f"/series/{SIGNED}", physician, params=context).status_code == 403
        assert get(f"/series/{ACTIVE}", radiologist, params=context).status_code == 403

        revision_path = f"/masks/{ACTIVE}/revisions/latest"
        assert get(revision_path, physician).status_code == 403
        assert get(revision_path, radiologist).json() == {"revision": None}
        consultation_revision = get(revision_path, physician, params=context)
        assert consultation_revision.status_code == 200
        assert consultation_revision.json() == {"revision": None}
        assert get(revision_path, physician, params={"consultation_id": "other"}).status_code == 403

        for path in (f"/series/inference-artifacts/{artifact_key}", f"/series/local-files/{object_key}"):
            assert client.get("/api/v1" + path).status_code == 401
            assert get(path, radiologist).status_code == 200
            assert get(path, physician).status_code == 403
            assert get(path, physician, params=context).content == b"test-imaging-file"
            assert get(path, physician, params={"consultation_id": "other"}).status_code == 403
