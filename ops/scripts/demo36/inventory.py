"""Read-only ERD inventory. Resolve test schemas explicitly, never silently fall back."""
import re
from pathlib import Path
from psycopg import sql

ROOT = Path(__file__).resolve().parents[3]
TABLES = """role app_user user_role user_session patient site_source scanner study object_storage
series quarantine_log reason model model_version domain_adaptation_run inference_task
segmentation_mask lesion_measurement clinical_feedback diagnostic_suggestion report
consultation_session consultation_member consultation_minutes audit_log""".split()


def inventory(conn, runtime: str, canonical: str) -> dict:
    source = (ROOT/"sql/ch05-schema-full.sql").read_text(encoding="utf8")
    dbml = (ROOT/"diagrams/logical/ch05-logical-overview.dbml").read_text(encoding="utf8")
    chapter = (ROOT/"notes/report/ch05-logical-database-design.md").read_text(encoding="utf8")
    if not (set(TABLES) == set(re.findall(r'^Table (\w+)', dbml, re.M))
            == set(re.findall(r'^#### `(\w+)`', chapter, re.M))
            == set(re.findall(r'^CREATE TABLE "(\w+)"', source, re.M))):
        raise ValueError("Logical schema differs from Chapter 5")
    triggers = dict(conn.execute("""SELECT tgname,count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
        JOIN pg_namespace ns ON ns.oid=c.relnamespace WHERE nspname=ANY(%s) AND tgenabled IN ('O','A')
        GROUP BY tgname""", ([runtime,canonical],)))
    if triggers.get("publish_record")!=25 or triggers.get("record_event")!=5:
        raise ValueError("Missing Chapter 5 publication triggers")
    fks = set(conn.execute("""SELECT c.relname::text, ARRAY(SELECT attname FROM unnest(k.conkey) a
        JOIN pg_attribute ON attrelid=k.conrelid AND attnum=a)::text,
        f.relname::text, ARRAY(SELECT attname FROM unnest(k.confkey) b
        JOIN pg_attribute ON attrelid=k.confrelid AND attnum=b)::text
        FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_class f ON f.oid=k.confrelid
        WHERE k.connamespace=to_regnamespace(%s) AND contype='f' AND convalidated""", (canonical,)))
    for child, cols, parent, refs in re.findall(
            r'ALTER TABLE "(\w+)" ADD CONSTRAINT \w+ FOREIGN KEY \((.*?)\) REFERENCES "(\w+)" \((.*?)\)', source):
        def names(s):
            return "{"+s.replace('"','').replace(' ','')+"}"
        if (child,names(cols),parent,names(refs)) not in fks:
            raise ValueError(f"Missing FK {child} {cols} -> {parent} {refs}")
    queries = []
    for table in TABLES:
        actual = "storage_object" if table=="object_storage" else table
        queries.append(sql.SQL("SELECT {},(SELECT count(*) FROM {}),(SELECT count(*) FROM {}),(SELECT count(*) FROM {})").format(
            sql.Literal(table),sql.Identifier(runtime,actual),sql.Identifier(canonical,table),
            sql.Identifier(runtime,"publish_"+table)))
    return {t:dict(runtime=r,public=p,eligible=v) for t,r,p,v in conn.execute(sql.SQL(" UNION ALL ").join(queries))}
