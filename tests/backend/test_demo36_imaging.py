from datetime import datetime, timezone

import pytest

from ops.scripts.demo36.assets import stage, verify_assets
from ops.scripts.demo36.manifest import build, uid
from ops.scripts.ingest_isles_2022 import parse_nifti_gz


def test_imaging(tmp_path):
    plan = build(datetime(2026, 12, 20, 2, tzinfo=timezone.utc))
    assets = stage(plan, tmp_path)
    assert len(assets) == 146
    for case in plan["cases"]:
        n = case["n"]
        for i in range(1, 4):
            row = assets[f"demo36/{uid('series', f'{n}-{i}')}.nii.gz"]
            image = parse_nifti_gz(row["path"].read_bytes())
            assert (image.cols, image.rows, image.depth) == (128, 128, 32)
            assert image.spacing == (2, 2, 4)
            assert image.sha256 == row["sha256"]
            assert (image.affine[0][0] < 0) == (n in (3, 4) and i == 3)
    masks = [row for row in assets.values() if "voxels" in row]
    assert len(masks) == 38
    for mask in masks:
        image = parse_nifti_gz(mask["path"].read_bytes())
        assert image.raw_bytes[image.vox_offset:] == mask["voxels"]
        assert mask["volume_ml"] == mask["voxels"].count(1) * 16 / 1000
    assert assets[f"demo36/{uid('mask', '10-1')}.nii.gz"]["volume_ml"] == 0
    assert assets[f"demo36/{uid('mask', '11-1')}.nii.gz"]["clusters"] == 2
    masks[0]["path"].unlink()
    with pytest.raises(ValueError, match="demo36"):
        verify_assets(assets)


def test_evidence(seeded_db, postgres_schema, tmp_path):
    import psycopg
    from psycopg import sql
    from ops.scripts.demo36.imaging import seed_imaging
    from ops.scripts.demo36.intake import seed_intake

    _, conn = postgres_schema
    plan = build(datetime(2026, 12, 20, 2, tzinfo=timezone.utc))
    assets = stage(plan, tmp_path)
    with conn.transaction():
        seed_intake(conn, plan)
        seed_imaging(conn, plan, assets)
        schema, = conn.execute("SELECT (current_schemas(false))[2]").fetchone()
        assert schema.startswith("test_workspace_")
        studies = [case["study_id"] for case in plan["cases"]]
        counts = conn.execute(sql.SQL("""
            SELECT count(*), count(*) FILTER (WHERE approval_status='APPROVED'),
                   sum((lesion_volume=0)::int)
            FROM {s}.segmentation_mask JOIN {s}.lesion_measurement USING(mask_id)
            JOIN {s}.diagnostic_suggestion USING(mask_id,measurement_no)
            WHERE study_id=ANY(%s) AND measurement_no=1
        """).format(s=sql.Identifier(schema)), (studies,)).fetchone()
        assert counts == (38, 18, 1)
        for n, delay in ((9, 0), (10, 1)):
            with pytest.raises(psycopg.errors.RaiseException, match="Parent must be an earlier mask"):
                with conn.transaction():
                    conn.execute("""
                        INSERT INTO segmentation_mask(study_id,parent_mask_id,mask_type,version_no,created_at)
                        SELECT %s,mask_id,'HUMAN_REVISION',2,created_at + make_interval(mins => %s)
                        FROM segmentation_mask WHERE mask_id=%s
                    """, (uid("study", n), delay, uid("mask", "9-1")))
