"""Populate workflow history on the selected, pre-existing ISLES studies only."""
from datetime import timedelta
from math import prod
from secrets import token_hex

from psycopg import sql
from psycopg.types.json import Jsonb

from app.services.mask_snapshot import measure_mask
from .assets import key
from .cleanup import prune
from .clinical import seed_clinical
from .inventory import TABLES, inventory
from .manifest import uid
from .operations import seed_operations


def fingerprint(conn):
    """Stable across pg_dump/restore. Never return row contents or credentials."""
    tables = conn.execute("""SELECT schemaname,tablename FROM pg_tables
        WHERE schemaname IN ('app_runtime','public') ORDER BY 1,2""").fetchall()
    statements = [sql.SQL("""SELECT {},count(*),md5(string_agg(digest,'' ORDER BY digest COLLATE "C"))
        FROM (SELECT md5(to_jsonb(t)::text) digest FROM {} t) x""").format(
            sql.Literal(f"{s}.{t}"),sql.Identifier(s,t)) for s,t in tables]
    return sorted(conn.execute(sql.SQL(" UNION ALL ").join(statements)))


def _history(conn, cases, anchor, users):
    for name in ("lena.morgan","maya.harris","thomas.nguyen","alex.nguyen"):
        for status in ("EXPIRED","REVOKED"):
            conn.execute("""INSERT INTO user_session(session_id,user_id,token_hash,expires_at,status,last_state)
                         VALUES (%s,%s,%s,%s,%s,%s)""",
                         (uid("session", name+status), users[name], token_hex(32),
                          anchor-timedelta(days=2), status, Jsonb({"status":status})))
    for code in ("DEMO_PROTOCOL", "DEMO_ORIENTATION"):
        conn.execute("""INSERT INTO reason(reason_id,reason_code,reason_type,description)
                        VALUES (%s,%s,'QC',%s)""", (uid("reason",code),code,code.replace("_"," ")))
    for case in cases:
        sid, n, at = case["study_id"],case["n"],case["at"]
        conn.execute("""INSERT INTO audit_log(log_id,study_id,user_id,action,entity_type,created_at,payload_snapshot)
                     VALUES (%s,%s,%s,'DEMO_REVIEW',%s,%s,%s)""",
                     (uid("audit",n),sid,users["lena.morgan"],case["key"],at,Jsonb({"synthetic":True})))
        if n<=6:
            # Historical QA events only. All six already have completed inference.
            for i in range(2 if n==1 else 1):
                code = "DEMO_PROTOCOL" if (n+i)%2 else "DEMO_ORIENTATION"
                start = at - timedelta(minutes=5-i*2)
                conn.execute("""INSERT INTO quarantine_log(quarantine_id,study_id,reason_code,reason_id,
                    details,created_at,resolved_at,resolved_by) VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
                    (uid("hold",f"{n}-{i}"),sid,code,uid("reason",code),
                     Jsonb({"reason":code,"synthetic":True}),start,start+timedelta(minutes=1),users["alex.nguyen"]))


def _evidence(conn, case, image, assets, signer):
    sid,n,source = case["study_id"],case["n"],case["source_mask"]
    at = case["at"]
    measurement = measure_mask(image["voxels"], image["dims"],prod(image["spacing"])/1000)
    volume,clusters = measurement["volume_ml"],measurement["clusters"]
    text = f"DEMO ISLES reference contour. Volume {volume} mL across {clusters} connected regions."
    conn.execute("""INSERT INTO diagnostic_suggestion(suggestion_id,study_id,mask_id,measurement_no,
                    suggested_text,generated_at)
                    SELECT %s,%s,mask_id,measurement_no,%s,%s FROM lesion_measurement
                    WHERE mask_id=%s ORDER BY measurement_no LIMIT 1""",
                 (uid("source-suggestion",n),sid,text,at,source))
    if not 21<=n<=36:
        return
    assets[key(source)]=image
    parent = source
    for version in range(1,3 if n in (25,26) else 2):
        # Keep existing drafts immutable. A separate snapshot freezes each signed version.
        v = version+1 if 25<=n<=30 else 1
        code = f"{n}-{v}"
        mask = uid("mask",code)
        created = at+timedelta(minutes=11 if version==1 else 21,seconds=30)
        conn.execute("""INSERT INTO segmentation_mask(mask_id,study_id,parent_mask_id,mask_type,
                        version_no,approval_status,created_by,created_at)
                        VALUES (%s,%s,%s,'SIGNED_SNAPSHOT',%s,'APPROVED',%s,%s)""",
                     (mask,sid,parent,version,signer,created))
        conn.execute("""INSERT INTO lesion_measurement(measurement_id,mask_id,measurement_no,
                        lesion_volume,cluster_count,measured_at) VALUES (%s,%s,1,%s,%s,%s)""",
                     (uid("measurement",code),mask,volume,clusters,created))
        conn.execute("""INSERT INTO diagnostic_suggestion(suggestion_id,study_id,mask_id,
                        measurement_no,suggested_text,generated_at) VALUES (%s,%s,%s,1,%s,%s)""",
                     (uid("suggestion",code),sid,mask,text,created))
        parent=mask
        assets[key(mask)]=image


def verify_retained(conn, images):
    counts = inventory(conn,"app_runtime","public")
    if len(counts)!=25 or any(counts[t]["public"]<1 for t in TABLES):
        raise ValueError("Incomplete ERD coverage")
    for schema in ("public","app_runtime"):
        if set(images)!={row[0] for row in conn.execute(sql.SQL("SELECT study_id FROM {}.study").format(sql.Identifier(schema)))}:
            raise ValueError("Cohort changed")
    for table,expected in dict(patient=60,study=60,series=180,object_storage=180,inference_task=60,
                               report=18,clinical_feedback=12,consultation_session=6,
                               consultation_member=18,consultation_minutes=4,quarantine_log=7).items():
        if counts[table]["public"]!=expected or counts[table]["runtime"]!=expected:
            raise ValueError(f"Unexpected count for {table}")
    n,studies = conn.execute("""SELECT count(*),count(DISTINCT r.study_id)
        FROM report r JOIN public.report p USING(report_id,study_id,approved_mask_id)
        JOIN public.segmentation_mask m ON m.mask_id=r.approved_mask_id AND m.study_id=r.study_id
        JOIN public.diagnostic_suggestion d ON d.suggestion_id=p.suggestion_id AND d.mask_id=m.mask_id
        JOIN public.lesion_measurement l ON l.mask_id=d.mask_id AND l.measurement_no=d.measurement_no
        WHERE m.approval_status='APPROVED' AND r.final_mask_data IS NOT NULL""").fetchone()
    if (n,studies)!=(18,16):
        raise ValueError("Incomplete signed evidence")
    if conn.execute("SELECT count(distinct study_id) FROM public.audit_log").fetchone()[0]!=60:
        raise ValueError("Missing audit history")
    if conn.execute("""SELECT count(*) FROM clinical_feedback f JOIN report r
        ON r.approved_mask_id=f.mask_id AND f.study_id=r.study_id
        WHERE NOT EXISTS (SELECT FROM report newer WHERE newer.study_id=r.study_id
                          AND newer.report_version>r.report_version)""").fetchone()[0]!=12:
        raise ValueError("Feedback does not match latest release")
    return {t:v["public"] for t,v in counts.items()}


def apply_retained(conn, images, backup, *, trial=True):
    """Explicit single transaction. Require a verified, matching restore before pruning."""
    with conn.transaction(force_rollback=trial):
        conn.execute("SET LOCAL search_path=app_runtime,public")
        conn.execute("SET LOCAL TIME ZONE 'UTC'")
        conn.execute("SET LOCAL lock_timeout='5s'")
        conn.execute("SET LOCAL statement_timeout='90s'")
        conn.execute("SELECT pg_advisory_xact_lock(hashtext('retain-published-studies'))")
        tables = conn.execute("""SELECT schemaname,tablename FROM pg_tables
                               WHERE schemaname IN ('app_runtime','public') ORDER BY 1,2""").fetchall()
        conn.execute(sql.SQL("LOCK TABLE {} IN SHARE ROW EXCLUSIVE MODE").format(
            sql.SQL(",").join(sql.Identifier(s,t) for s,t in tables)))
        if conn.execute("SELECT 1 FROM app_state WHERE state_key='retained:v1'").fetchone():
            return dict(removed=0, counts=verify_retained(conn,images))
        current = fingerprint(conn)
        # New login/logout entries never participate in the cleanup. prune separately
        # rejects any audit entry that actually belongs to an excluded study.
        auth = {"app_runtime.audit_log","app_runtime.user_session","public.user_session"}
        changed = {row[0] for row in set(current)^set(backup)}
        if changed-auth:
            raise ValueError(f"Backup mismatch: {sorted(changed-auth)}")
        inventory(conn,"app_runtime","public")
        rows=conn.execute("""SELECT s.study_id,s.external_id,max(m.created_at)
            FROM public.study p JOIN study s USING(study_id) JOIN segmentation_mask m USING(study_id)
            GROUP BY s.study_id,s.external_id ORDER BY count(*) DESC,s.external_id""").fetchall()
        if len(images)!=60 or set(images)!={row[0] for row in rows}:
            raise ValueError("Unverified cohort")
        removed=prune(conn)
        anchor=conn.execute("SELECT date_trunc('minute',now())").fetchone()[0]
        users=dict(conn.execute("SELECT username,user_id FROM app_user WHERE is_active"))
        cases=[]
        for n,(sid,label,last) in enumerate(rows,1):
            at=anchor-timedelta(minutes=14 if n in (17,18) else 65+3*n)
            if last>=at-timedelta(minutes=6):
                raise ValueError("Recent clinical activity")
            cases.append(dict(n=n,study_id=sid,key=label,at=at,source_mask=images[sid]["mask_id"]))
        assets={}
        with conn.pipeline():
            _history(conn,cases,anchor,users)
            for case in cases:
                _evidence(conn,case,images[case["study_id"]],assets,users["lena.morgan"])
        signed = [c for c in cases if 17<=c["n"]<=36]
        seed_clinical(conn,dict(cases=signed),assets)
        conn.execute("""UPDATE study SET status='SignedOff',clinical_data=clinical_data ||
                        '{"case_state":"SignedOff"}'::jsonb, updated_at=now()
                        WHERE study_id=ANY(%s)""",([c["study_id"] for c in signed if c["n"]>=21],))
        seed_operations(conn,dict(anchor=anchor,cases=cases,shared=True))
        counts=verify_retained(conn,images)
        conn.execute("INSERT INTO app_state(state_key,state) VALUES ('retained:v1',%s)",
                     (Jsonb({"anchor":anchor.isoformat(),"counts":counts}),))
        return dict(removed=removed,counts=counts)
