-- Correct reference provenance while preserving mask IDs and any signed report snapshots.
WITH imported_masks AS (
    SELECT m.mask_id, m.task_id
    FROM segmentation_mask m
    JOIN study s ON s.study_id = m.study_id
    WHERE m.mask_type = 'AI_DRAFT'
      AND m.object_key = format('derivatives/%s/ses-0001/%s_ses-0001_msk.nii.gz',
                               s.clinical_data->>'isles_subject', s.clinical_data->>'isles_subject')
), reclassified_tasks AS (
    UPDATE inference_task t
    SET status = 'REFERENCE_IMPORT', execution_status = 'REFERENCE_IMPORT',
        execution_queue = NULL, execution_time = NULL, started_at = NULL, completed_at = NULL,
        version_id = NULL, output_metadata = (t.output_metadata - 'confidence') ||
            '{"source":"ISLES-2022 reference"}'::jsonb
    FROM imported_masks m
    WHERE t.task_id = m.task_id AND t.output_metadata ? 'mask_url'
    RETURNING t.task_id
)
UPDATE segmentation_mask m
SET mask_type = 'DATASET_REFERENCE', approval_status = 'REFERENCE',
    task_id = NULL, version_id = NULL, dice_score = NULL, created_by = NULL
FROM imported_masks imported
WHERE m.mask_id = imported.mask_id;

UPDATE study
SET clinical_data = (clinical_data - ARRAY['confidence', 'dice_score', 'threshold', 'model_version']) ||
    jsonb_build_object('mask_version', CASE WHEN clinical_data->>'mask_version' = 'Ground Truth / AI v1'
                                           THEN 'ISLES-2022 reference' ELSE 'No mask' END)
WHERE clinical_data ? 'isles_subject'
  AND (clinical_data->>'mask_version' = 'Ground Truth / AI v1'
       OR (clinical_data->>'mask_version' = 'No mask' AND clinical_data ? 'model_version'));

UPDATE report r
SET content = (r.content - ARRAY['confidence', 'dice_score', 'threshold', 'model_version']) ||
    '{"mask_version":"ISLES-2022 reference","mask_type":"DATASET_REFERENCE"}'::jsonb
FROM study s
WHERE r.study_id = s.study_id AND s.clinical_data ? 'isles_subject'
  AND r.content->>'mask_version' = 'Ground Truth / AI v1';
