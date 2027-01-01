from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.config import settings
from app.db.session import SessionLocal
from app.main import app


def login(client, username):
    response = client.post("/api/v1/auth/login", json={"username": username, "password": "Pass@123"})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_directory_contract_is_distinct_from_the_signed_in_profile(seeded_db):
    with SessionLocal.begin() as db:
        db.execute(text("INSERT INTO app_user(username, full_name) VALUES ('no.role', 'Directory Only')"))
    with TestClient(app) as client:
        headers = login(client, "thomas.nguyen")
        profile = client.get("/api/v1/auth/me", headers=headers).json()
        directory = client.get("/api/v1/users", headers=headers)
        assert directory.status_code == 200, directory.text
        assert "is_active" not in profile
        match = next(user for user in directory.json() if user["id"] == profile["id"])
        assert match["is_active"] is True and match["role"] == profile["role"]
        unassigned = client.get("/api/v1/users/no.role", headers=headers).json()
        assert unassigned["role"] is unassigned["email"] is unassigned["department"] is None
        assert unassigned["employee_id"] == ""


def test_worklist_and_viewer_resolve_the_same_mri_modalities(seeded_db, monkeypatch):
    study = "AIS-240913-084"
    with SessionLocal.begin() as db:
        db.execute(text("""
            UPDATE storage_object so SET file_url = CASE WHEN se.sequence_type IN ('DWI', 'ADC')
                THEN 'https://test.example/' || lower(se.sequence_type) || '.nii.gz' END
            FROM series se JOIN study s USING (study_id)
            WHERE so.series_id = se.series_id AND s.external_id = :study
        """), {"study": study})

    with TestClient(app) as client:
        headers = login(client, "lena.morgan")
        for base, registered, expected in (
            ("", False, {"dwi", "adc"}),
            ("https://test.example/imaging", False, {"dwi", "adc"}),
            ("https://test.example/imaging", True, {"dwi", "adc", "flair"}),
        ):
            if registered:
                # Synthetic seed keys never resolve, even with a bucket URL.
                with SessionLocal.begin() as db:
                    db.execute(text("""
                        UPDATE storage_object so SET object_key = 'registered/test-flair.nii.gz'
                        FROM series se JOIN study s USING (study_id)
                        WHERE so.series_id = se.series_id AND s.external_id = :study
                          AND se.sequence_type = 'FLAIR'
                    """), {"study": study})
            monkeypatch.setattr(settings, "isles_base_url", base)
            record = client.get(f"/api/v1/studies/{study}", headers=headers)
            viewer = client.get(f"/api/v1/series/{study}", headers=headers)
            assert record.status_code == viewer.status_code == 200
            paths = {item["modality"].lower(): item["file_url"] for item in viewer.json()["series"]
                     if item["modality"] in {"DWI", "ADC", "FLAIR"} and item["file_url"]}
            assert set(paths) == expected
            assert record.json()["series_urls"] == paths
