"""Runtime-only clinical assignments and simulated operations history."""

from datetime import timedelta, timezone
from hashlib import sha256

from .manifest import uid


def seed_operations(conn, plan: dict) -> None:
    anchor = plan["anchor"]
    studies = [case["study_id"] for case in plan["cases"]]
    users = dict(conn.execute("""
        SELECT username, user_id FROM app_user WHERE is_active AND username = ANY(%s)
    """, (["thomas.nguyen", "alex.nguyen", "maya.harris", "lena.morgan",
           "noah.williams", "priya.shah"],)).fetchall())
    hod, it = users["thomas.nguyen"], users["alex.nguyen"]

    conn.execute("""
        INSERT INTO study_responsibility(study_id,user_id,responsibility,assigned_at)
        SELECT study_id,%s,'ORDERING_PHYSICIAN',created_at FROM study WHERE study_id = ANY(%s)
    """, (users["maya.harris"], studies))
    conn.execute("""
        INSERT INTO study_report_link(study_id,report_id,linked_at)
        SELECT study_id,report_id,signed_at FROM report WHERE study_id = ANY(%s) AND status='SIGNED'
    """, (studies,))
    conn.execute("""
        INSERT INTO study_audit_link(study_id,log_id)
        SELECT study_id,log_id FROM audit_log WHERE study_id = ANY(%s)
    """, (studies,))

    # A shared installation must never activate a policy, alter staff availability
    # or advertise a fictitious restore point as a side effect of importing studies.
    if plan.get("shared"):
        return
    # Preserve the effective settings and round-robin cursor on a populated clone.
    conn.execute("SELECT pg_advisory_xact_lock(hashtext('hod-assignment'))")
    revision, = conn.execute("""
        INSERT INTO hod_policy(revision,method,minutes,routine,last_reader,activated_by,activated_at)
        SELECT coalesce(revision,0)+1,coalesce(method,'Least workload'),coalesce(minutes,10),
               coalesce(routine,false),last_reader,%s,%s
        FROM (VALUES (1)) AS seed(x)
        LEFT JOIN (SELECT * FROM hod_policy ORDER BY revision DESC LIMIT 1) p ON true
        RETURNING revision
    """, (hod, min(case["at"] for case in plan["cases"]) - timedelta(days=1))).fetchone()
    assigned = conn.execute("""
        INSERT INTO hod_assignment(study_id,revision,reader_id)
        SELECT study_id,%s,assigned_user_id FROM study
        WHERE study_id = ANY(%s) AND assigned_user_id IS NOT NULL
        ORDER BY created_at,study_id LIMIT 6
    """, (revision, studies))
    if assigned.rowcount != 6:
        raise ValueError("Demo requires six studies with assigned readers")

    local = timezone(timedelta(hours=7))
    last_day = max([anchor, *(case["at"] for case in plan["cases"])]).astimezone(local).date()
    for offset, (name, status, kind) in enumerate([
        ("noah.williams", "Approved", "Annual leave"),
        ("priya.shah", "Pending", "Conference"),
        ("lena.morgan", "Rejected", "Other"),
    ], start=1):
        day = last_day + timedelta(days=offset)
        conn.execute("""
            INSERT INTO hod_leave(id,staff_id,starts,ends,kind,status,revision,changed_by,changed_at)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
        """, (uid("hod_leave", status), users[name], day, day, kind, status,
              1 if status == "Pending" else 2, hod, anchor - timedelta(hours=offset)))

    for n, title in enumerate(("Storage check", "Network check", "Audit review"), start=1):
        conn.execute("""
            INSERT INTO maintenance_task(task_id,owner_id,title,starts_at,hours,status)
            VALUES (%s,%s,%s,%s,1,'Completed')
        """, (uid("maintenance_task", n), it, f"DEMO · {title}", anchor - timedelta(days=n)))

    # No dump files. The runtime schema exposes verification time, no failure column.
    for n in (1, 2):
        backup = uid("database_backup", n)
        created = anchor - timedelta(days=n, hours=4)
        payload = f"DEMO simulated backup {backup}".encode() if n == 1 else b""
        conn.execute("""
            INSERT INTO database_backup(backup_id,created_at,sha256,bytes,verified_at)
            VALUES (%s,%s,%s,%s,%s)
        """, (backup, created, sha256(payload).hexdigest(), len(payload),
              created + timedelta(minutes=2) if payload else None))
        conn.execute("""
            INSERT INTO audit_log(log_id,user_id,action,entity_type,entity_id,payload_snapshot,created_at)
            VALUES (%s,%s,%s,'DEMO backup',%s,jsonb_build_object('result',%s::text,'simulated',true),%s)
        """, (uid("backup_event", n), it, "DEMO_BACKUP_VERIFIED" if payload else "DEMO_BACKUP_FAILED",
              backup, "Simulated verification" if payload else "Simulated failure", created + timedelta(minutes=2)))
