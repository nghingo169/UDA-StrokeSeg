-- Persist clinician text and mask outcomes with the signed report.
ALTER TABLE report
    ADD COLUMN IF NOT EXISTS initial_suggested_text text,
    ADD COLUMN IF NOT EXISTS final_clinical_note text,
    ADD COLUMN IF NOT EXISTS implicit_text_classification varchar(16),
    ADD COLUMN IF NOT EXISTS initial_mask_data bytea,
    ADD COLUMN IF NOT EXISTS final_mask_data bytea,
    ADD COLUMN IF NOT EXISTS mask_dimensions integer[],
    ADD COLUMN IF NOT EXISTS mask_voxel_spacing_mm numeric[],
    ADD COLUMN IF NOT EXISTS mask_dice_score numeric(8,6),
    ADD COLUMN IF NOT EXISTS mask_volume_delta_ml numeric(12,6);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'report'::regclass AND conname = 'ck_report_implicit_text_classification'
    ) THEN
        ALTER TABLE report ADD CONSTRAINT ck_report_implicit_text_classification
            CHECK (implicit_text_classification IS NULL OR
                   implicit_text_classification IN ('ACCEPTED', 'REFINED', 'OVERRIDDEN'));
    END IF;
END $$;
