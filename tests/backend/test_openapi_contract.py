from fastapi.testclient import TestClient

from app.main import app


def test_openapi_security_and_response_shapes():
    client = TestClient(app)
    spec = client.get("/openapi.json").json()
    scheme = spec["components"]["securitySchemes"]["HTTPBearer"]
    assert (scheme["type"], scheme["scheme"]) == ("http", "bearer")
    paths = spec["paths"]
    assert "/api/v1/reports/{study_id}" in paths
    assert not any("/Report/" in path for path in paths)
    for path, methods in paths.items():
        for method, operation in methods.items():
            assert operation["summary"] and operation["description"] and operation["tags"]
            assert all(p["name"].lower() != "authorization" for p in operation.get("parameters", []))
            responses = operation["responses"]
            if operation.get("security"):
                assert operation["security"] == [{"HTTPBearer": []}]
                assert "401" in responses
            for code, response in responses.items():
                if code == "204":
                    assert not response.get("content"), (path, method)
                    continue
                for content in response["content"].values():
                    assert content["schema"], (path, method)
    assert "security" not in paths["/api/v1/auth/login"]["post"]
    assert "security" in paths["/api/v1/studies"]["get"]
    assert "200" not in paths["/api/v1/audit"]["delete"]["responses"]
    assert "405" in paths["/api/v1/audit"]["delete"]["responses"]
    assert "501" in paths["/api/v1/reports/{study_id}/pdf"]["get"]["responses"]
    for path in ("masks/{study_id}/revisions", "sign-offs/{study_id}/corrections"):
        assert "409" in paths[f"/api/v1/{path}"]["post"]["responses"]
    for path in ("inference", "critical-alerts"):
        assert "202" in paths["/api/v1/studies/{study_id}/" + path]["post"]["responses"]
    schemas = spec["components"]["schemas"]
    for name in ("LoginRequest", "StepUpRequest", "SignOffRequest", "SignOffCorrectionRequest"):
        assert schemas[name]["properties"]["password"]["writeOnly"] is True
    assert schemas["MaskRevisionRequest"]["properties"]["gzip_base64"]["maxLength"] == 45_000_000


def test_public_errors_and_legacy_route_protection():
    client = TestClient(app)
    assert client.delete("/api/v1/audit").status_code == 405
    for prefix in ("Report", "reports"):
        for suffix in ("", "/draft", "/pdf"):
            assert client.get(f"/api/v1/{prefix}/example{suffix}").status_code == 401
    assert client.get("/api/v1/studies", headers={"Authorization": "Basic abc"}).status_code == 401
    response = client.post("/api/v1/auth/login", json={"password": "never-echo"})
    assert response.status_code == 422
    assert "never-echo" not in response.text


def test_intake_status_and_report_links(seeded_db):
    client = TestClient(app)
    login = client.post("/api/v1/auth/login", json={"username": "lena.morgan", "password": "Pass@123"})
    client.headers["Authorization"] = "Bearer " + login.json()["access_token"]
    body = {"accession": "CONTRACT-TEST", "series": ["ADC", "DWI", "FLAIR"]}
    for expected in (201, 200):
        result = client.post("/api/v1/study-intake", json=body)
        assert result.status_code == expected, result.text
        assert result.json() == {"status": "validated", **body}
    quarantine = client.post("/api/v1/study-intake", json={**body, "series": ["ADC"]})
    assert quarantine.status_code == 201
    assert quarantine.json()["status"] == "quarantined"
    draft = client.get("/api/v1/reports/CONTRACT-TEST/draft")
    assert draft.status_code == 200
    assert draft.json()["download_url"].startswith("/api/v1/reports/")
    assert client.get("/api/v1/Report/CONTRACT-TEST/draft").json() == draft.json()
    assert client.get("/api/v1/reports/CONTRACT-TEST/pdf").status_code == 501
    assert client.get("/api/v1/audit").status_code == 403
    invalid = client.post("/api/v1/sign-offs/CONTRACT-TEST", json={
        "password": "never-echo", "initial_mask_base64": "private-mask",
        "initial_suggested_text": "", "final_clinical_note": "test",
    })
    assert invalid.status_code == 422
    assert "never-echo" not in invalid.text and "private-mask" not in invalid.text


def test_dashboard_and_role_specific_responses(seeded_db):
    client = TestClient(app)
    for username, paths in (
        ("alex.nguyen", ["pacs/nodes", "model-registry", "operations/dashboard", "quarantine", "audit"]),
        ("thomas.nguyen", ["governance/overview", "governance/roster"]),
        ("maya.harris", ["studies", "studies/signed"]),
    ):
        login = client.post("/api/v1/auth/login", json={"username": username, "password": "Pass@123"})
        client.headers["Authorization"] = "Bearer " + login.json()["access_token"]
        for path in paths:
            result = client.get("/api/v1/" + path)
            assert result.status_code == 200, path
            if path == "studies":
                assert result.json()
                assert all(set(item) == {"id", "status"} for item in result.json())
