"""One-time cleanup of the locked, backed-up 219-study runtime."""
from psycopg.pq import TransactionStatus
from psycopg.types.json import Jsonb


def prune(conn) -> dict:
    """Caller owns the transaction and locks. Refuse unexpected dependencies."""
    if conn.info.transaction_status != TransactionStatus.INTRANS:
        raise ValueError("Cleanup requires an active transaction")
    if conn.execute("SELECT (current_schemas(false))[1:2]").fetchone()[0] != ["app_runtime", "public"]:
        raise ValueError("Unexpected cleanup schemas")
    counts = conn.execute("""
        SELECT (SELECT count(*) FROM study), (SELECT count(*) FROM public.study),
               (SELECT count(*) FROM study JOIN public.study USING (study_id))
    """).fetchone()
    if counts != (219, 60, 60):
        raise ValueError(f"Unexpected study baseline {counts}")
    rows = conn.execute("""
        SELECT study_id, external_id, patient_id FROM study
        WHERE study_id NOT IN (SELECT study_id FROM public.study)
    """).fetchall()
    ids = [row[0] for row in rows]
    refs = {str(value) for row in rows for value in row[:2] if value is not None}
    patients = [row[2] for row in rows]
    if len(ids) != 159 or len(refs) != 318:
        raise ValueError("Unexpected excluded study identifiers")

    # Abort on new clinical work, audit references or cross-study cascade paths.
    unexpected = conn.execute("""
        WITH excluded AS (SELECT study_id FROM study WHERE study_id = ANY(%s)),
        masks AS (SELECT mask_id FROM segmentation_mask JOIN excluded USING (study_id)),
        rooms AS (SELECT consultation_id FROM consultation_session JOIN excluded USING (study_id))
        SELECT EXISTS (
            SELECT FROM audit_log JOIN excluded USING (study_id)
            UNION ALL SELECT FROM study_audit_link JOIN excluded USING (study_id)
            UNION ALL SELECT FROM quarantine_log JOIN excluded USING (study_id)
            UNION ALL SELECT FROM report JOIN excluded USING (study_id)
            UNION ALL SELECT FROM diagnostic_suggestion JOIN excluded USING (study_id)
            UNION ALL SELECT FROM clinical_feedback JOIN excluded USING (study_id)
            UNION ALL SELECT FROM clinical_feedback JOIN masks USING (mask_id)
            UNION ALL SELECT FROM diagnostic_suggestion JOIN masks USING (mask_id)
            UNION ALL SELECT FROM report WHERE approved_consultation_id IN (SELECT * FROM rooms)
            UNION ALL SELECT FROM consultation_session JOIN public.study USING (study_id)
                WHERE consensus_mask_id IN (SELECT * FROM masks)
            UNION ALL SELECT FROM series s JOIN public.study USING (study_id)
                WHERE s.storage_id IN (SELECT storage_object_id FROM storage_object
                    JOIN series USING (series_id) JOIN excluded USING (study_id))
            UNION ALL SELECT FROM study s JOIN public.study k USING (study_id)
                WHERE s.external_id = ANY(%s)
        )
    """, (ids, list(refs))).fetchone()[0]
    if unexpected:
        raise ValueError("Excluded studies have new or shared dependencies")

    rooms = conn.execute("""
        SELECT consultation_id, external_id FROM consultation_session WHERE study_id = ANY(%s)
    """, (ids,)).fetchall()
    room_refs = {str(value) for row in rooms for value in row if value is not None}
    state = conn.execute("SELECT state FROM app_state WHERE state_key='workspace' FOR UPDATE").fetchone()[0]
    retained = []
    for room in state["Consultation"]:
        if room["study_id"] in refs:
            room_refs.add(room["id"])
        elif room["id"] in room_refs:
            raise ValueError("Conflicting workspace consultation reference")
        else:
            retained.append(room)
    notifications = [item for item in state["notifications"]
                     if item.get("consultation_id") not in room_refs and item.get("study_id") not in refs]
    addenda = {key: value for key, value in state["chart_addenda"].items() if key not in refs}
    result = dict(workspace_rooms=len(state["Consultation"]) - len(retained),
                  notifications=len(state["notifications"]) - len(notifications),
                  addenda=len(state["chart_addenda"]) - len(addenda))
    if any(result.values()):
        state.update(Consultation=retained, notifications=notifications, chart_addenda=addenda)
        conn.execute("UPDATE app_state SET state=%s, updated_at=now() WHERE state_key='workspace'",
                     (Jsonb(state),))

    result["consultations"] = conn.execute(
        "DELETE FROM consultation_session WHERE study_id = ANY(%s)", (ids,)).rowcount
    # FKs cascade to series, runtime storage metadata, masks, measurements and tasks.
    result["studies"] = conn.execute(
        "DELETE FROM study WHERE study_id = ANY(%s)", (ids,)).rowcount
    result["patients"] = conn.execute("""
        DELETE FROM patient p WHERE p.patient_id = ANY(%s)
        AND NOT EXISTS (SELECT FROM study s WHERE s.patient_id=p.patient_id)
        AND NOT EXISTS (SELECT FROM public.patient k WHERE k.patient_id=p.patient_id)
    """, (patients,)).rowcount
    remaining = conn.execute("""
        SELECT count(*), count(s.study_id), count(k.study_id)
        FROM study s FULL JOIN public.study k USING (study_id)
    """).fetchone()
    if result["studies"] != 159 or remaining != (60, 60, 60):
        raise ValueError("Cleanup did not preserve the published study set")
    return result
