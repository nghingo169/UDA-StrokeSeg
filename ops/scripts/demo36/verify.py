import base64
import gzip
import hashlib

from psycopg import sql
from .manifest import uid
from .inventory import TABLES


def verify(conn, plan: dict, root=None) -> dict:
    ids = [case["study_id"] for case in plan["cases"]]
    canonical = conn.execute("SELECT (current_schemas(false))[2]").fetchone()[0]
    # Resolve all children via the actual FK graph, including weak entities.
    filters = dict.fromkeys(TABLES,"study_id IN (SELECT study_id FROM cohort)")
    filters.update(role="true", app_user="true", user_role="true",
        user_session="session_id=ANY(%(sessions)s)",
        patient="patient_id IN (SELECT patient_id FROM cohort)",
        site_source="site_id IN (SELECT site_id FROM {s}.scanner WHERE scanner_id IN (SELECT scanner_id FROM cohort))",
        scanner="scanner_id IN (SELECT scanner_id FROM cohort)",
        object_storage="storage_id IN (SELECT storage_id FROM {s}.series WHERE study_id IN (SELECT study_id FROM cohort))",
        model="model_id=%(model)s",model_version="model_id=%(model)s",
        domain_adaptation_run="source_version_id IN (SELECT version_id FROM {s}.model_version WHERE model_id=%(model)s)",
        audit_log="study_id IN (SELECT study_id FROM cohort)")
    for table in ("lesion_measurement","clinical_feedback","diagnostic_suggestion"):
        filters[table] = "mask_id IN (SELECT mask_id FROM {s}.segmentation_mask WHERE study_id IN (SELECT study_id FROM cohort))"
    for table in ("consultation_member","consultation_minutes"):
        filters[table] = "consultation_id IN (SELECT consultation_id FROM {s}.consultation_session WHERE study_id IN (SELECT study_id FROM cohort))"
    queries = [sql.SQL("SELECT {name},count(*) FROM {s}.{t} WHERE "+where).format(
        name=sql.Literal(t),s=sql.Identifier(canonical),t=sql.Identifier(t)) for t,where in filters.items()]
    query = sql.SQL("WITH cohort AS (SELECT * FROM {} WHERE study_id=ANY(%(ids)s)) ").format(
        sql.Identifier(canonical,"study"))+sql.SQL(" UNION ALL ").join(queries)
    counts = dict(conn.execute(query,dict(ids=ids,model=uid("model",1),
        sessions=[uid("session",name+status) for name in ("lena.morgan","maya.harris","thomas.nguyen","alex.nguyen")
                  for status in ("EXPIRED","REVOKED")])))
    expected = dict(zip(TABLES,[4,7,9,8,30,2,4,36,108,108,7,7,1,3,2,30,38,38,12,38,18,6,18,4,36],strict=True))
    wrong = {t:(n,expected[t]) for t,n in counts.items() if n<expected[t] or
             (n!=expected[t] and t not in ("role","app_user","user_role","audit_log"))}
    if wrong:
        raise ValueError(f"ERD coverage mismatch (actual, expected): {wrong}")
    traced = conn.execute(sql.SQL("SELECT count(distinct study_id) FROM {} WHERE study_id=ANY(%s)").format(
        sql.Identifier(canonical,"audit_log")), (ids,)).fetchone()[0]
    if traced!=36:
        raise ValueError("Missing study audit")
    keys = dict(conn.execute("""SELECT 'imaging:series:'||so.storage_object_id,so.object_key
        FROM storage_object so JOIN series se USING(series_id) WHERE se.study_id=ANY(%s)
        UNION ALL SELECT 'imaging:mask:'||mask_id,object_key FROM segmentation_mask WHERE study_id=ANY(%s)""",(ids,ids)))
    registered = {k:(digest,size,url) for k,digest,size,url in conn.execute("""
        SELECT 'imaging:series:'||so.storage_object_id,so.file_hash,so.file_size,so.file_url
        FROM storage_object so JOIN series se USING(series_id) WHERE se.study_id=ANY(%s)
    """,(ids,))}
    if len(registered)!=108:
        raise ValueError("Expected 108 registered MRI files")
    rows = []
    for i in range(0,len(keys),6):
        rows.extend(conn.execute("SELECT state_key,state FROM app_state WHERE state_key=ANY(%s)",
                                (list(keys)[i:i+6],)).fetchall())
    if len(rows)!=146:
        raise ValueError("Missing database imaging objects")
    for key,row in rows:
        data = base64.b64decode(row["gzip"],validate=True)
        if key in registered:
            endpoint = "/api/v1/series/local-files/series/" + key.split(":")[-1]
            if registered[key] != (row["sha256"],len(data),endpoint):
                raise ValueError(f"Storage mismatch for {key}")
        if (keys[key]!=row["key"] or hashlib.sha256(data).hexdigest()!=row["sha256"]
                or gzip.decompress(data)[344:348]!=b"n+1\x00"):
            raise ValueError(f"Invalid image {key}")
    return counts
