import base64
import gzip
import hashlib
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from app.main import app
from ops.scripts.demo36.runner import run
from ops.scripts.demo36.manifest import build
from test_signed_report_release import login, note_payload


def test_manifest_inventory_repeat_drift(demo36,postgres_schema,tmp_path):
    c=postgres_schema[1]
    anchor=demo36["anchor"]
    assert build(anchor)==demo36
    assert len({case["patient_id"] for case in demo36["cases"]})==30
    assert len(run(c,anchor,tmp_path,"inventory"))==25
    repeated=run(c,anchor,tmp_path,"apply")
    assert repeated["inserted"]==0 and min(repeated["counts"].values())>0
    with pytest.raises(ValueError,match="Anchor drift"):
        run(c,anchor+timedelta(days=1),tmp_path,"apply")
    c.execute("UPDATE study SET status='Changed' WHERE external_id='SYN36-009'")
    with pytest.raises(ValueError,match="Dataset drift"):
        run(c,anchor,tmp_path,"apply")


def test_rollback(seeded_db,postgres_schema,monkeypatch,tmp_path):
    from datetime import datetime,timezone
    from ops.scripts.demo36 import runner
    c=postgres_schema[1]
    def fail(*args):
        raise RuntimeError("signing failed")
    monkeypatch.setattr(runner,"seed_clinical",fail)
    with pytest.raises(RuntimeError,match="signing failed"):
        run(c,datetime.now(timezone.utc),tmp_path,"apply")
    assert not c.execute("SELECT 1 FROM study WHERE external_id LIKE 'SYN36-%'").fetchone()
    assert not list(tmp_path.iterdir())


def test_read_edit_sign_feedback(demo36):
    key="SYN36-009"
    with TestClient(app) as client:
        rad=login(client,"lena.morgan")
        physician=login(client,"maya.harris")
        listing=client.get("/api/v1/series/"+key,headers=rad)
        assert listing.status_code==200,listing.text
        rows={r["modality"]:r for r in listing.json()["series"]}
        assert set(rows)=={"DWI","ADC","FLAIR","MASK"}
        for kind,row in rows.items():
            response=client.get(row["file_url"],headers=rad)
            assert response.status_code==200
            raw=gzip.decompress(response.content)
            assert raw[344:348]==b"n+1\0"
            if kind=="MASK":
                assert client.get(row["file_url"],headers=physician).status_code==403
                mask=raw[352:]
            else:
                assert hashlib.sha256(response.content).hexdigest()==row["file_hash"]
        dwi=rows["DWI"]
        grid=dict(series_id=dwi["series_id"],storage_object_id=dwi["storage_object_id"],
                  file_hash=dwi["file_hash"],affine=sum(dwi["affine_matrix"],[]))
        edited=bytearray(mask)
        edited[len(mask)//2+64*128+64]=1-edited[len(mask)//2+64*128+64]
        source=rows["MASK"]["mask_id"]
        data=dict(**note_payload(),initial_mask_base64=base64.b64encode(mask).decode(),
            final_mask_base64=base64.b64encode(edited).decode(),mask_source_id=source,
            mask_baseline_id=source,mask_source_version_no=1,mask_dimensions=dwi["metadata"]["dims"],
            mask_voxel_spacing_mm=dwi["voxel_spacing"],dwi_grid=grid)
        suggestion=client.get("/api/v1/studies/"+key,headers=rad).json()["suggested_note"]
        assert suggestion
        data["initial_suggested_text"]=suggestion
        signed=client.post("/api/v1/sign-offs/"+key,headers=rad,json=data)
        assert signed.status_code==200,signed.text[:400]
        from sqlalchemy import text
        from app.db.session import SessionLocal
        with SessionLocal() as db:
            assert db.scalar(text("""SELECT d.suggested_text FROM report r JOIN study s USING(study_id)
                JOIN diagnostic_suggestion d ON d.suggestion_id=r.suggestion_id AND d.mask_id=r.approved_mask_id
                WHERE s.external_id=:key"""),{"key":key})==suggestion
        reply=client.post(f"/api/v1/feedback/{key}/treatment",headers=physician,
                          json={"treatment":"Follow-up","note":"DEMO reviewed"})
        assert reply.status_code==200,reply.text[:400]
