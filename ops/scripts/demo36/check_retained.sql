-- Read-only. Run as the application owner. Counts can increase after live demos.
BEGIN READ ONLY;
SET LOCAL search_path = app_runtime, public;

SELECT
    (SELECT count(*) FROM public.study) AS published,
    (SELECT count(*) FROM app_runtime.study) AS operational,
    (SELECT count(*) FROM app_runtime.study s FULL JOIN public.study p USING (study_id)
     WHERE s.study_id IS NULL OR p.study_id IS NULL) AS mismatched_keys,
    (SELECT count(*) FROM (
        SELECT p.study_id FROM public.study p LEFT JOIN public.series s USING (study_id)
        LEFT JOIN public.object_storage o USING (storage_id)
        GROUP BY p.study_id
        HAVING count(DISTINCT s.sequence_type) FILTER (WHERE s.sequence_type IN ('DWI','ADC','FLAIR')
             AND o.storage_id IS NOT NULL) <> 3
    ) incomplete) AS missing_mri,
    (SELECT count(DISTINCT study_id) FROM public.audit_log) AS audited;

SELECT * FROM (VALUES
    ('role', (SELECT count(*) FROM public.role)),
    ('app_user', (SELECT count(*) FROM public.app_user)),
    ('user_role', (SELECT count(*) FROM public.user_role)),
    ('user_session', (SELECT count(*) FROM public.user_session)),
    ('patient', (SELECT count(*) FROM public.patient)),
    ('site_source', (SELECT count(*) FROM public.site_source)),
    ('scanner', (SELECT count(*) FROM public.scanner)),
    ('study', (SELECT count(*) FROM public.study)),
    ('object_storage', (SELECT count(*) FROM public.object_storage)),
    ('series', (SELECT count(*) FROM public.series)),
    ('quarantine_log', (SELECT count(*) FROM public.quarantine_log)),
    ('reason', (SELECT count(*) FROM public.reason)),
    ('model', (SELECT count(*) FROM public.model)),
    ('model_version', (SELECT count(*) FROM public.model_version)),
    ('domain_adaptation_run', (SELECT count(*) FROM public.domain_adaptation_run)),
    ('inference_task', (SELECT count(*) FROM public.inference_task)),
    ('segmentation_mask', (SELECT count(*) FROM public.segmentation_mask)),
    ('lesion_measurement', (SELECT count(*) FROM public.lesion_measurement)),
    ('clinical_feedback', (SELECT count(*) FROM public.clinical_feedback)),
    ('diagnostic_suggestion', (SELECT count(*) FROM public.diagnostic_suggestion)),
    ('report', (SELECT count(*) FROM public.report)),
    ('consultation_session', (SELECT count(*) FROM public.consultation_session)),
    ('consultation_member', (SELECT count(*) FROM public.consultation_member)),
    ('consultation_minutes', (SELECT count(*) FROM public.consultation_minutes)),
    ('audit_log', (SELECT count(*) FROM public.audit_log))
) AS coverage(relation, records) ORDER BY records, relation;

SELECT count(*) AS signed_versions, count(DISTINCT r.study_id) AS signed_studies,
    count(*) FILTER (WHERE a.signed_mask_grid->>'file_hash'=so.file_hash
        AND a.signed_mask_grid->>'series_id'=s.series_id::text
        AND octet_length(a.final_mask_data)=a.mask_dimensions[1]*a.mask_dimensions[2]*a.mask_dimensions[3]
        AND m.approval_status='APPROVED') AS matching_evidence
FROM public.report r JOIN app_runtime.report a USING (report_id,study_id,approved_mask_id)
JOIN public.segmentation_mask m ON m.mask_id=r.approved_mask_id AND m.study_id=r.study_id
JOIN app_runtime.series s ON s.study_id=r.study_id AND s.sequence_type='DWI'
JOIN app_runtime.storage_object so ON so.series_id=s.series_id;

SELECT s.external_id, r.report_version, c.status AS consultation_status,
       (f.feedback_id IS NOT NULL) AS has_feedback
FROM app_runtime.study s LEFT JOIN app_runtime.report r USING (study_id)
LEFT JOIN app_runtime.consultation_session c ON c.study_id=s.study_id
LEFT JOIN app_runtime.clinical_feedback f ON f.mask_id=r.approved_mask_id
ORDER BY r.report_version DESC NULLS LAST, c.status, s.external_id;
ROLLBACK;
