"""One-time retained synthetic note migration. Default is a full rollback rehearsal."""
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path

import psycopg
from dotenv import dotenv_values
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from .manifest import uid

os.environ["UDA_DATABASE_URL"] = dotenv_values("apps/server/.env")["UDA_DATABASE_URL"]
sys.path.insert(0, "apps/server")
from app.db import domain
from app.services.implicit_evaluation import classify_text_edits


def check(ok, message):
    if not ok:
        raise ValueError(message)


def validate(note):
    check(re.findall(r"^(\w+):$", note, re.M) == ["Technique","Findings","Impression","Recommendation"], "sections")
    check(re.findall(r"^• ([^:\n]+):", note.split("Findings:\n")[1].split("\n\nImpression:")[0], re.M)
          == ["Diffusion","FLAIR","Core & score","Hemorrhage","Mass effect","Vessels","Other findings"], "labels")
    check(not re.search(r"DEMO|[ạ-ỹĐđ]", note, re.I), "language")


def migrate(db, commit):
    db.execute("SET LOCAL search_path=app_runtime,public")
    db.execute("SET LOCAL lock_timeout='4s'")
    db.execute("SET LOCAL statement_timeout='35s'")
    db.execute("""LOCK TABLE study, report, diagnostic_suggestion, lesion_measurement,
                 segmentation_mask, public.study IN SHARE ROW EXCLUSIVE MODE""")
    db.execute("LOCK TABLE public.report, public.diagnostic_suggestion IN ACCESS EXCLUSIVE MODE")
    def guards():
        return db.execute("""SELECT count(*) n FROM pg_trigger WHERE tgname='preserve_history'
            AND tgenabled='O' AND tgrelid IN ('public.report'::regclass,'public.diagnostic_suggestion'::regclass)""").fetchone()['n']
    check(guards()==2, "history protection")
    check(db.execute("SELECT count(*) n FROM study FULL JOIN public.study USING(study_id)").fetchone()['n']==60,
          "study set changed")
    studies = {s['id']:s for s in domain.list_studies()}
    rows = db.execute("""SELECT s.external_id, s.clinical_data->>'side' side,
        s.clinical_data->>'territory' territory, d.suggestion_id, d.suggested_text,
        l.lesion_volume, l.cluster_count, r.report_id, r.content, r.report_version,
        r.correction_reason, r.signed_mask_measurements, r.signoff_request_sha256,
        r.final_clinical_note, r.initial_suggested_text,r.implicit_text_classification,
        r.final_mask_data, r.approved_mask_id, r.study_id, r.signed_by, r.signed_at
        FROM diagnostic_suggestion d JOIN study s USING(study_id)
        JOIN public.study p ON p.study_id=s.study_id
        JOIN public.diagnostic_suggestion pd ON pd.suggestion_id=d.suggestion_id AND pd.suggested_text=d.suggested_text
        JOIN lesion_measurement l ON l.mask_id=d.mask_id AND l.measurement_no=d.measurement_no
        LEFT JOIN report r ON r.suggestion_id=d.suggestion_id AND r.approved_mask_id=d.mask_id AND r.study_id=d.study_id
        ORDER BY s.external_id,r.report_version""").fetchall()
    ids = {uid("report",f"{n}-{v}") for n in range(21,37) for v in ([1,2] if n in (25,26) else [1])}
    check(len(studies)==60 and len(rows)==78 and {r["report_id"] for r in rows if r["report_id"]}==ids,
          "unexpected synthetic cohort")
    check({r['suggestion_id'] for r in rows if not r['report_id']} ==
          {uid("source-suggestion",n) for n in range(1,61)}, "unexpected suggestions")
    check(db.execute("""SELECT count(*) n FROM report r JOIN public.report p USING(report_id,study_id,
       approved_mask_id,suggestion_id,signed_at,signed_by,report_version,first_suggested_text,final_text)
       WHERE r.status='SIGNED' AND r.pdf_object_key IS NULL""").fetchone()['n']==18, "snapshot mismatch")
    records, masks = [], {}
    for row in rows:
        base = studies[row["external_id"]]
        check(row['suggested_text'].startswith("DEMO ISLES reference contour."), "already migrated or unexpected suggestion")
        v, k = float(row["lesion_volume"]), row["cluster_count"]
        rid = row["report_id"]
        if rid:
            content = row["content"]
            check(content.get("demo") is True and content["id"]==base["id"] and content["clinical_note"].startswith("DEMO ")
                  and content["clinical_note"]==row["final_clinical_note"], "not an original synthetic note")
            data = bytes(row["final_mask_data"])
            check(sha256(rid.bytes+data+content["clinical_note"].encode()).hexdigest()==row["signoff_request_sha256"],"seed digest")
            snapshot = row["signed_mask_measurements"]
            check(abs(snapshot["volume_ml"]-v)<0.001 and snapshot["clusters"]==k,"measurement mismatch")
            v = snapshot["volume_ml"]
            check(masks.setdefault(base["id"], data)==data, "changed contour")
        records.append({**base,"side":row["side"],"territory":row["territory"],"volume":v,
                        "clusters":k,"measurement_available":True,"snapshot":bool(rid),
                        "amended":row["report_version"]==2,"adcReview":"ADC reviewed." in (row["final_clinical_note"] or "")})
    output = subprocess.run(["node","ops/scripts/demo36/render_notes.cjs"],input=json.dumps(records,default=str).encode(),
                            check=True,stdout=subprocess.PIPE)
    generated = json.loads(output.stdout)
    updates, drafts = [], {}
    for r, note in zip(rows,generated,strict=True):
        key = r["external_id"]
        initial, final = note["suggestion"], note["final"]
        validate(initial)
        validate(final)
        if note.get("draft"):
            validate(note["draft"])
            drafts[key] = note["draft"]
        item = dict(id=str(r["suggestion_id"]), initial=initial)
        if r["report_id"]:
            check(f'{r["signed_mask_measurements"]["volume_ml"]:.2f} mL' in final, "missing signed volume")
            classification = classify_text_edits(initial,final)
            item.update(note=final, classification=classification,
                digest=sha256(r["report_id"].bytes+bytes(r["final_mask_data"])+final.encode()).hexdigest())
        updates.append(item)
    check(len(drafts)==4, "draft count changed")
    backup = dict(rows=[{k:v for k,v in r.items() if k!="final_mask_data"} for r in rows],
                  drafts={k:studies[k]["clinical_note_draft"] for k in drafts})
    raw = json.dumps(backup,default=str,sort_keys=True).encode()
    if commit:
        dest = Path(".cache") / ("retained-notes-"+datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")+".bak")
        dest.parent.mkdir(exist_ok=True)
        with dest.open("xb") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        check(dest.read_bytes()==raw, "backup validation")
        print("Verified original note backup",dest,sha256(raw).hexdigest(),flush=True)
    db.execute("""CREATE TEMP TABLE revised ON COMMIT DROP AS
        SELECT * FROM jsonb_to_recordset(%s) AS t(id uuid, initial text, note text, classification text, digest text)""",
        (Jsonb(updates),))
    db.execute("""UPDATE study s SET clinical_data=jsonb_set(clinical_data,'{clinical_note_draft,note}',to_jsonb(t.value))
        FROM jsonb_each_text(%s) t WHERE s.external_id=t.key AND clinical_data#>>'{clinical_note_draft,note}' IS DISTINCT FROM t.value""",
        (Jsonb(drafts),))
    check(db.execute("UPDATE diagnostic_suggestion d SET suggested_text=t.initial FROM revised t WHERE d.suggestion_id=t.id").rowcount==78,"suggestions")
    check(db.execute("""UPDATE report r SET initial_suggested_text=t.initial,final_clinical_note=t.note,
        implicit_text_classification=t.classification,signoff_request_sha256=t.digest,
        correction_reason=regexp_replace(correction_reason,'^DEMO ',''),
        content=jsonb_set(content || jsonb_build_object('mask_row_order','nifti','clinical_note',t.note,'final_clinical_note',t.note,
        'initial_suggested_text',t.initial),'{implicit_evaluation,text_classification}',to_jsonb(t.classification))
        FROM revised t WHERE t.id=r.suggestion_id AND t.note IS NOT NULL""").rowcount==18,"reports")
    # Exclusive locks remain held through COMMIT/ROLLBACK. Evidence checks and audit stay enabled.
    db.execute("ALTER TABLE public.diagnostic_suggestion DISABLE TRIGGER preserve_history")
    check(db.execute("""UPDATE public.diagnostic_suggestion p SET suggested_text=t.initial
                        FROM revised t WHERE p.suggestion_id=t.id""").rowcount==78,"published suggestions")
    db.execute("ALTER TABLE public.diagnostic_suggestion ENABLE TRIGGER preserve_history")
    db.execute("ALTER TABLE public.report DISABLE TRIGGER preserve_history")
    check(db.execute("""UPDATE public.report p SET first_suggested_text=r.first_suggested_text,
        final_text=r.final_text,implicit_evaluation=r.implicit_evaluation, edit_class=r.edit_class
        FROM report r JOIN revised t ON t.id=r.suggestion_id WHERE p.report_id=r.report_id""").rowcount==18,"published reports")
    db.execute("ALTER TABLE public.report ENABLE TRIGGER preserve_history")
    check(guards()==2,"history protection not restored")
    check(db.execute("""SELECT count(*) n FROM public.report p JOIN report r USING(report_id,study_id,
        signed_by,signed_at,approved_mask_id,report_version,suggestion_id,first_suggested_text,final_text,implicit_evaluation)
        JOIN revised t ON t.id=r.suggestion_id WHERE r.content->>'clinical_note'=t.note AND p.final_text=t.note
        AND p.first_suggested_text=t.initial""").fetchone()["n"]==18, "readback mismatch")
    print("Verified 78 suggestions, 18 report versions, 4 drafts and 2 history triggers", flush=True)
    if not commit:
        db.rollback()


if __name__ == "__main__":
    with psycopg.connect(os.environ["UDA_DATABASE_URL"].replace("+psycopg",""),sslmode="require",row_factory=dict_row) as conn:
        apply = sys.argv[1:]==["--apply-retained-synthetic"]
        migrate(conn,apply)
    print("Committed" if apply else "Rolled back")
