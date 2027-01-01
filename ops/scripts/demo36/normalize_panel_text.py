"""Remove legacy seed prefixes only from the retained cohort's clinical text."""
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import psycopg
from dotenv import dotenv_values
from psycopg import sql

from .manifest import uid


def require(condition):
    if not condition:
        raise ValueError("Unexpected cohort, text, or history protection")


def run(db, apply):
    db.execute("SET LOCAL lock_timeout='4s'")
    db.execute("SET LOCAL search_path=app_runtime,public")
    db.execute("""LOCK TABLE consultation_session,consultation_minutes,consultation_artifact,
        clinical_feedback,report_message,public.consultation_session,public.consultation_minutes,
        public.clinical_feedback IN ACCESS EXCLUSIVE MODE""")
    require(db.execute("SELECT count(*) FROM study").fetchone()[0] == 60)
    require(db.execute("SELECT count(*) FROM report WHERE content->>'demo'='true' AND final_text LIKE 'Technique:%'").fetchone()[0]==18)
    targets = [
        ("consultation_session","consultation_id",["trigger_reason","consensus_notes"],
         [uid("consultation",i) for i in (17,18,21,22,23,24)],"protect_session"),
        ("consultation_minutes","minutes_id",["discussion_summary"],
         [uid("minutes",i) for i in range(21,25)],"preserve_history"),
        ("clinical_feedback","feedback_id",["comments"],[uid("feedback",i) for i in range(21,33)],None),
        ("consultation_artifact","artifact_id",["scope"],[uid("artifact",i) for i in range(21,25)],None),
        ("report_message","message_id",["body"],
         [uid("message",f"{i}-{kind}") for i in range(21,24) for kind in ("feedback","reply")],None),
    ]
    def protected():
        return db.execute("""SELECT count(*) FROM pg_trigger WHERE tgenabled='O' AND
            ((tgrelid='public.consultation_session'::regclass AND tgname='protect_session') OR
             (tgrelid='public.consultation_minutes'::regclass AND tgname='preserve_history'))""").fetchone()[0]==2

    require(protected())
    original = {}
    tasks = []
    for table,key,fields,ids,guard in targets:
        for schema in (["app_runtime","public"] if table in ("consultation_session","consultation_minutes","clinical_feedback") else ["app_runtime"]):
            name = sql.Identifier(schema,table)
            select = sql.SQL("SELECT {} FROM {} WHERE {}=ANY(%s) ORDER BY 1").format(
                sql.SQL(",").join(map(sql.Identifier,[key,*fields])),name,sql.Identifier(key))
            rows = db.execute(select,(ids,)).fetchall()
            require(len(rows)==len(ids))
            cleaned = []
            for ident,*values in rows:
                require(all(v is None or v.startswith("DEMO ") for v in values))
                cleaned.append((ident,*(v[5].upper()+v[6:] if v else None for v in values)))
            original[schema+"."+table]=rows
            tasks.append((name,key,fields,ids,guard if schema=="public" else None,select,cleaned))
    if apply:
        dest=Path(".cache")/("retained-panel-"+datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")+".bak")
        data=json.dumps(original,default=str).encode()
        with dest.open("xb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        require(dest.read_bytes()==data)
        print(dest)
    for name,key,fields,ids,guard,select,cleaned in tasks:
        # Some runtime tables publish updates as well as inserts.
        current=db.execute(select,(ids,)).fetchall()
        if current==cleaned:
            continue
        require(all(row[1].startswith("DEMO ") for row in current))
        if guard:
            db.execute(sql.SQL("ALTER TABLE {} DISABLE TRIGGER {}").format(name,sql.Identifier(guard)))
        assignments=sql.SQL(",").join(sql.SQL("{0}=upper(substr({0},6,1))||substr({0},7)").format(sql.Identifier(col)) for col in fields)
        db.execute(sql.SQL("UPDATE {} SET {} WHERE {}=ANY(%s)").format(name,assignments,sql.Identifier(key)),(ids,))
        if guard:
            db.execute(sql.SQL("ALTER TABLE {} ENABLE TRIGGER {}").format(name,sql.Identifier(guard)))
        if db.execute(select,(ids,)).fetchall()!=cleaned:
            raise ValueError(f"Readback mismatch for {name}")
    require(protected())
    if not apply:
        db.rollback()


if __name__=="__main__":
    url=dotenv_values("apps/server/.env")["UDA_DATABASE_URL"].replace("+psycopg","")
    with psycopg.connect(url,sslmode="require") as db:
        run(db,False)
        print("Rollback verified")
        if sys.argv[1:]==["--apply-retained-synthetic"]:
            run(db,True)
    print("Complete")
