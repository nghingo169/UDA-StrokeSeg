"""Apply only additive rows, with a single transaction for data and images."""
import base64
import tempfile
from pathlib import Path
from psycopg import sql
from psycopg.types.json import Jsonb

from .assets import stage
from .clinical import seed_clinical
from .imaging import seed_imaging
from .intake import seed_intake
from .inventory import inventory
from .manifest import build
from .operations import seed_operations
from .verify import verify


def prior_rows(conn, schemas):
    """Compare every pre-existing row in both schemas, without exporting row contents."""
    tables = conn.execute("""SELECT schemaname,tablename FROM pg_tables
        WHERE schemaname=ANY(%s)""", (schemas,))
    parts = [sql.SQL("""SELECT {},count(*),md5(string_agg(md5(to_jsonb(t)::text),'' ORDER BY t.ctid))
                FROM {} t WHERE t.xmin::text <> pg_current_xact_id()::text""").format(
        sql.Literal(f"{s}.{t}"),sql.Identifier(s,t)) for s,t in tables]
    return sorted(conn.execute(sql.SQL(" UNION ALL ").join(parts)))


def _store(conn, assets):
    keys = dict(conn.execute("""SELECT object_key, 'imaging:series:'||storage_object_id
        FROM storage_object WHERE object_key=ANY(%s)
        UNION ALL SELECT object_key, 'imaging:mask:'||mask_id FROM segmentation_mask
        WHERE object_key=ANY(%s)""", (list(assets),list(assets))))
    if set(keys)!=set(assets):
        raise ValueError("Unregistered image")
    with conn.cursor() as cur:
        payloads = [
            (keys[key],Jsonb(dict(key=key,sha256=item["sha256"],
             gzip=base64.b64encode(item["path"].read_bytes()).decode("ascii"))))
            for key,item in assets.items()]
        for offset in range(0,len(payloads),3):
            cur.executemany("INSERT INTO app_state(state_key,state) VALUES (%s,%s)",payloads[offset:offset+3])


def run(conn, anchor, root: Path, mode: str, *, shared: bool = False) -> dict:
    if mode not in ("inventory","apply","verify","trial"):
        raise ValueError("Unexpected mode")
    plan = build(anchor)
    plan["shared"] = shared
    with conn.transaction(force_rollback=mode=="trial"):
        if shared:
            conn.execute("SET LOCAL search_path=app_runtime,public")
        conn.execute("SET LOCAL TIME ZONE 'UTC'")
        conn.execute("SET LOCAL statement_timeout='90s'")
        conn.execute("SET LOCAL lock_timeout='5s'")
        schemas = conn.execute("SELECT (current_schemas(false))[1:2]").fetchone()[0]
        if len(schemas)!=2 or not (schemas==["app_runtime","public"] or
                (schemas[1].startswith("test_workspace_") and schemas[0]==schemas[1]+"_runtime")):
            raise ValueError("Unexpected schema search path")
        if mode in ("apply","trial"):
            conn.execute("SELECT pg_advisory_xact_lock(hashtext('demo36-v1'))")
        baseline = inventory(conn,*schemas)
        if mode=="inventory":
            return baseline
        saved = conn.execute("SELECT state FROM app_state WHERE state_key='demo36:v1'").fetchone()
        if saved:
            if saved[0]["anchor"]!=anchor.isoformat():
                raise ValueError("Anchor drift")
            counts = verify(conn,plan,root)
            if counts!=saved[0]["counts"] or saved[0]["signature"]!=signature(conn,plan):
                raise ValueError("Dataset drift")
            return dict(counts=counts,inserted=0)
        if mode=="verify":
            raise ValueError("No demo manifest")
        if conn.execute("""SELECT 1 FROM study WHERE external_id LIKE 'SYN36-%'
                OR accession_number LIKE 'SYN36-%' OR accession_no LIKE 'SYN36-%' LIMIT 1""").fetchone():
            raise ValueError("Partial dataset or accession collision")
        before = prior_rows(conn,schemas)
        root.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory(dir=root) as folder:
            assets = stage(plan,Path(folder))
            with conn.pipeline():
                seed_intake(conn,plan)
                seed_imaging(conn,plan,assets)
                seed_clinical(conn,plan,assets)
            seed_operations(conn,plan)
            _store(conn,assets)
        counts = verify(conn,plan,root)
        saved = dict(anchor=anchor.isoformat(),counts=counts,signature=signature(conn,plan))
        conn.execute("INSERT INTO app_state(state_key,state) VALUES ('demo36:v1',%s)",(Jsonb(saved),))
        after = prior_rows(conn,schemas)
        if before!=after:
            changed = [row[0] for row in after if row not in before]
            raise ValueError(f"Existing rows changed in {changed}. Refusing to commit.")
        return dict(counts=counts,inserted=36,unchanged_tables=len(before))


def signature(conn, plan):
    return conn.execute("""
        WITH cases AS (SELECT * FROM study WHERE study_id=ANY(%s)),
        rooms AS (SELECT * FROM consultation_session WHERE study_id IN (SELECT study_id FROM cases)),
        reports AS (SELECT * FROM report WHERE study_id IN (SELECT study_id FROM cases)),
        records AS (
          SELECT to_jsonb(s) doc FROM cases s
          UNION ALL SELECT to_jsonb(r) FROM reports r
          UNION ALL SELECT to_jsonb(m) FROM report_message m WHERE report_id IN (SELECT report_id FROM reports)
          UNION ALL SELECT to_jsonb(c) FROM rooms c
          UNION ALL SELECT to_jsonb(m) FROM consultation_member m WHERE consultation_id IN (SELECT consultation_id FROM rooms)
          UNION ALL SELECT to_jsonb(f) FROM clinical_feedback f WHERE study_id IN (SELECT study_id FROM cases)
        ) SELECT md5(string_agg(md5(doc::text),'' ORDER BY md5(doc::text))) FROM records
        """,([c["study_id"] for c in plan["cases"]],)).fetchone()[0]
