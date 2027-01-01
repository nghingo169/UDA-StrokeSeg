"""Seed post-inference events in the caller's transaction."""
from datetime import timedelta
from hashlib import sha256
from math import prod

from psycopg.types.json import Jsonb

from app.services.implicit_evaluation import classify_text_edits, mask_agreement
from app.services.mask_snapshot import measure_mask
from .assets import DIMS, SPACING, key as asset_key
from .manifest import uid


def _consult(conn, case, users):
    n, key = case["n"], case["key"]
    cid, mask = uid("consultation", n), case.get("source_mask", uid("mask", f"{n}-1"))
    chair, requester = users["priya.shah"], users["lena.morgan"]
    start = case["at"] + timedelta(minutes=6)
    end = start + timedelta(minutes=5) if n >= 21 else None
    reason = "DEMO review of DWI segmentation boundaries"
    notes = f"DEMO {key} panel confirmed the DWI mask after ADC review." if end else None
    metadata = {"scheduled_at": start.isoformat(), "scheduled_end_at": (end or start + timedelta(minutes=30)).isoformat(),
                "consensus_mask_id": str(mask), "signed_at": end.isoformat() if end else None}
    conn.execute("""
        INSERT INTO consultation_session(
            consultation_id, external_id, study_id, requested_by, lead_chair_id, trigger_reason,
            consensus_mask_id, status, created_at, started_at, ended_at, finalized_at, provider_metadata,
            consensus_notes, digital_signature)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (cid, f"CON-{key}", case["study_id"], requester, chair, reason, mask, "COMPLETED" if end else "LIVE",
          start - timedelta(minutes=1), start, end, end, Jsonb(metadata), notes, f"DEMO-{key}" if end else None))
    for user, role, comment in (
        (chair, "Chair", "Confirmed the panel conclusion."),
        (requester, "Requester", "Checked the segmentation on adjacent slices."),
        (users["maya.harris"], "Member", "Reviewed the corresponding ADC series."),
    ):
        member = {"presence": "LEFT" if end else "IN_ROOM", "joined_at": start.isoformat(),
                  "comments": comment if end else "", "agreement_with_ai": "Agree" if end else ""}
        conn.execute("""
            INSERT INTO consultation_member(
                consultation_id, member_id, user_id, external_user_id, role_in_session, member_metadata,
                joined_at, left_at, agreement_with_ai, submitted_at, signed_at, digital_signature)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
        """, (cid, uid("member", f"{n}-{role}"), user, str(user), role.upper(), Jsonb(member),
              start, end, member["agreement_with_ai"] or None, end, end,
              f"DEMO-{key}-{role}".encode() if end else None))
    if end:
        conn.execute("""
            INSERT INTO consultation_minutes(minutes_id, consultation_id, mode, scheduled_at, discussion_summary)
            VALUES (%s,%s,'Virtual',%s,%s)
        """, (uid("minutes", n), cid, start, notes))
        conn.execute("""
            INSERT INTO consultation_artifact(artifact_id, consultation_id, external_id, mode, scheduled_at,
                                              created_by, created_at, scope)
            VALUES (%s,%s,%s,'Virtual',%s,%s,%s,'DEMO consensus minutes')
        """, (uid("artifact", n), cid, f"MIN-{key}", start, chair, end))
    return cid


def _release(conn, case, assets, signer, signer_name, consultation, version):
    n, key = case["n"], case["key"]
    v = version + 1 if 25 <= n <= 30 else 1
    mask, suggestion = uid("mask", f"{n}-{v}"), uid("suggestion", f"{n}-{v}")
    baseline = case.get("source_mask", uid("mask", f"{n}-1"))
    initial = assets[asset_key(baseline)]["voxels"]
    asset = assets[asset_key(mask)]
    final = asset["voxels"]
    dims, spacing = asset.get("dims", DIMS), asset.get("spacing", SPACING)
    voxel_ml = prod(spacing)/1000
    measurements = measure_mask(final, dims, voxel_ml)
    metrics = mask_agreement(initial, final, voxel_ml)
    evidence = conn.execute("""
        SELECT d.suggested_text, m.mask_type, m.version_no, d.generated_at
        FROM diagnostic_suggestion d JOIN segmentation_mask m USING(study_id,mask_id)
        JOIN lesion_measurement lm USING(mask_id,measurement_no)
        WHERE d.study_id=%s AND d.mask_id=%s AND d.suggestion_id=%s AND m.approval_status='APPROVED'
    """, (case["study_id"], mask, suggestion)).fetchone()
    if not evidence:
        raise ValueError(f"{key} missing approved evidence v{v}")
    text, mask_type, mask_version, suggested_at = evidence
    note = text
    if 27 <= n <= 32:
        note += " ADC reviewed."
    elif n > 32:
        note = f"DEMO follow-up examination {key}. See the signed contour for comparison with the prior visit."
    if "source_mask" in case:
        if n > 32:
            note = f"DEMO {key}. Review the registered ISLES contour and source MRI together."
        if version == 2:
            note += " Amended description after review of the unchanged contour."
    classification = classify_text_edits(text, note)
    evaluation = {**metrics, "text_classification": classification, "mask_comparison_baseline": "AI_DRAFT",
                  "mask_baseline_id": str(baseline), "mask_source_id": str(mask),
                  "mask_source_version_no": mask_version, "mask_source_type": mask_type}
    content = {"id": key, "case_state": "SignedOff", "status": "SignedOff", "signer": signer_name,
               "clinical_note": note, "initial_suggested_text": text, "final_clinical_note": note,
               "implicit_evaluation": evaluation, "demo": True}
    if "source_mask" in case:
        content["mask_row_order"] = "nifti"
    if version == 2:
        content["supersedes_report_version"] = 1
    generated = max(suggested_at, case["at"] + timedelta(minutes=12 if version == 1 else 22))
    signed = generated + timedelta(minutes=1)
    report = uid("report", f"{n}-{version}")
    conn.execute("""
        INSERT INTO report(report_id, study_id, approved_mask_id, suggestion_id, approved_consultation_id,
            report_version, status, content, generated_at, signed_by, signed_at,
            initial_suggested_text, final_clinical_note, implicit_text_classification,
            initial_mask_data, final_mask_data, mask_dimensions, mask_voxel_spacing_mm,
            mask_dice_score, mask_volume_delta_ml, signed_mask_measurements, signed_mask_grid,
            signoff_request_sha256, supersedes_report_id, correction_reason)
        VALUES (%s,%s,%s,%s,%s,%s,'SIGNED',%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (report, case["study_id"], mask, suggestion, consultation, version, Jsonb(content), generated, signer,
          signed, text, note, classification, initial, final, list(dims), list(spacing), metrics["mask_dice_score"],
          metrics["mask_volume_delta_ml"], Jsonb(measurements), Jsonb(asset["grid"]),
          sha256(report.bytes + final + note.encode()).hexdigest(), uid("report", f"{n}-1") if version == 2 else None,
          ("DEMO corrected report wording" if "source_mask" in case else
           "DEMO corrected contour after secondary review") if version == 2 else None))
    return report, mask, signed


def _feedback(conn, case, users, report, mask, signed):
    n = case["n"]
    physician = users["maya.harris"]
    agrees = n <= 28
    comment = "DEMO contour confirmed on review." if agrees else "DEMO please recheck the peripheral contour."
    at = signed + timedelta(minutes=4)
    conn.execute("""
        INSERT INTO clinical_feedback(feedback_id, study_id, mask_id, author_id, agreement_with_ai,
                                      clinical_utility_rating, comments, created_at)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
    """, (uid("feedback", n), case["study_id"], mask, physician, agrees, 5 if agrees else 3, comment, at))
    if n <= 23:
        for author, kind, body in ((physician, "feedback", comment),
                                   (users["lena.morgan"], "reply", "DEMO confirmed in the consultation minutes.")):
            conn.execute("""
                INSERT INTO report_message(message_id, report_id, physician_id, author_id, kind, body, created_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s)
            """, (uid("message", f"{n}-{kind}"), report, physician, author, kind, body, at))
            at += timedelta(minutes=1)


def seed_clinical(conn, plan: dict, assets: dict) -> None:
    users = dict(conn.execute("""
        SELECT username, user_id FROM app_user WHERE username IN ('lena.morgan','priya.shah','maya.harris')
    """).fetchall())
    signer = users["lena.morgan"]
    signer_name, = conn.execute("SELECT full_name FROM app_user WHERE user_id=%s", (signer,)).fetchone()
    for case in plan["cases"]:
        n = case["n"]
        consultation = _consult(conn, case, users) if n in (17, 18, 21, 22, 23, 24) else None
        if n >= 21:
            release = _release(conn, case, assets, signer, signer_name, consultation, 1)
            if n in (25, 26):
                release = _release(conn, case, assets, signer, signer_name, consultation, 2)
            if n <= 32:
                _feedback(conn, case, users, *release)
