from fastapi.testclient import TestClient

from app.db.signed_reports import signed_snapshot_fields
from app.db.session import SessionLocal
from app.db.study_lookup import resolve_study_uuid
from app.core.security import hash_password
from app.main import app
from app.services.sign_off_service import get_signed_mask
from ops.scripts.ingest_isles_2022 import init_schema_sql


def test_get_studies_returns_200_from_relational_schema(postgres_schema):
    _, db = postgres_schema
    init_schema_sql(db, db.execute("SELECT current_schema()").fetchone()[0])
    db.execute(
        """INSERT INTO app_user(username, full_name, password_hash)
           VALUES ('reader.integration', 'Reader Integration', %s)""",
        (hash_password("integration-password"),),
    )
    db.execute("""
        INSERT INTO user_role(user_id, role_id)
        SELECT u.user_id, r.role_id FROM app_user u CROSS JOIN role r
        WHERE u.username = 'reader.integration' AND r.role_name = 'radiologist'
    """)
    db.execute("INSERT INTO patient(external_patient_ref) VALUES ('ISLES-INTEGRATION')")
    db.execute("""
        INSERT INTO study(external_id, patient_id, accession_number, accession_no, status)
        SELECT 'ISLES-INTEGRATION', patient_id, 'ISLES-INTEGRATION', 'ISLES-ALIAS', 'Validated'
        FROM patient WHERE external_patient_ref = 'ISLES-INTEGRATION'
    """)
    study_uuid = db.execute(
        "SELECT study_id FROM study WHERE external_id = 'ISLES-INTEGRATION'"
    ).fetchone()[0]
    with SessionLocal() as lookup_db:
        assert resolve_study_uuid(lookup_db, str(study_uuid)) == study_uuid
        assert resolve_study_uuid(lookup_db, "ISLES-INTEGRATION") == study_uuid
        assert resolve_study_uuid(lookup_db, "ISLES-ALIAS") == study_uuid
        assert resolve_study_uuid(lookup_db, "missing-study") is None

    with TestClient(app) as client:
        login = client.post("/api/v1/auth/login", json={
            "username": "reader.integration", "password": "integration-password",
        })
        assert login.status_code == 200, login.text
        response = client.get("/api/v1/studies", headers={
            "Authorization": f"Bearer {login.json()['access_token']}",
        })
    assert response.status_code == 200, response.text
    assert [row["id"] for row in response.json()] == ["ISLES-INTEGRATION"]


def test_legacy_signed_snapshot_handles_null_measurements_and_geometry(monkeypatch):
    report = {
        "content": {}, "signed_mask_measurements": None, "signoff_request_sha256": None,
        "has_signed_mask": True, "report_version": 1, "final_mask_data": b"\x01",
        "mask_dimensions": None, "mask_voxel_spacing_mm": None, "signed_mask_grid": None,
    }
    assert signed_snapshot_fields(report)["signed_mask_status"] == "LEGACY_MASK"
    monkeypatch.setattr("app.services.sign_off_service.domain.get_signed_report", lambda *_args, **_kwargs: report)
    assert get_signed_mask("old-report")["voxel_spacing_mm"] is None
