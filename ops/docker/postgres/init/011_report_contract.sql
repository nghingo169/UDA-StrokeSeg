-- Reconcile installations that applied only part of the report migrations.
-- All columns remain nullable so historic signed reports keep their original data.
ALTER TABLE app_user ADD COLUMN IF NOT EXISTS password_hash text;

ALTER TABLE report
    ADD COLUMN IF NOT EXISTS initial_suggested_text text,
    ADD COLUMN IF NOT EXISTS final_clinical_note text,
    ADD COLUMN IF NOT EXISTS implicit_text_classification varchar(16),
    ADD COLUMN IF NOT EXISTS initial_mask_data bytea,
    ADD COLUMN IF NOT EXISTS final_mask_data bytea,
    ADD COLUMN IF NOT EXISTS mask_dimensions integer[],
    ADD COLUMN IF NOT EXISTS mask_voxel_spacing_mm numeric[],
    ADD COLUMN IF NOT EXISTS mask_dice_score numeric(8,6),
    ADD COLUMN IF NOT EXISTS mask_volume_delta_ml numeric(12,6),
    ADD COLUMN IF NOT EXISTS signed_mask_measurements jsonb,
    ADD COLUMN IF NOT EXISTS signed_mask_grid jsonb,
    ADD COLUMN IF NOT EXISTS signoff_request_sha256 varchar(64),
    ADD COLUMN IF NOT EXISTS supersedes_report_id uuid,
    ADD COLUMN IF NOT EXISTS correction_reason text;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'report'::regclass AND conname = 'report_supersedes_report_id_fkey'
    ) THEN
        ALTER TABLE report ADD CONSTRAINT report_supersedes_report_id_fkey
            FOREIGN KEY (supersedes_report_id) REFERENCES report(report_id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'report'::regclass AND conname = 'ck_report_implicit_text_classification'
    ) THEN
        ALTER TABLE report ADD CONSTRAINT ck_report_implicit_text_classification
            CHECK (implicit_text_classification IS NULL OR
                   implicit_text_classification IN ('ACCEPTED', 'REFINED', 'OVERRIDDEN'));
    END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS ux_report_signoff_request
    ON report (study_id, signoff_request_sha256)
    WHERE signoff_request_sha256 IS NOT NULL;

-- ERD entities missing from the ordered schema on older installations.
CREATE TABLE IF NOT EXISTS user_session (
    session_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES app_user(user_id) ON DELETE CASCADE,
    token_hash varchar(64) NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    status varchar(40) NOT NULL DEFAULT 'ACTIVE',
    last_state jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS diagnostic_suggestion (
    suggestion_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    study_id uuid NOT NULL REFERENCES study(study_id) ON DELETE CASCADE,
    mask_id uuid REFERENCES segmentation_mask(mask_id) ON DELETE SET NULL,
    suggested_text text NOT NULL,
    generated_at timestamptz NOT NULL DEFAULT now(),
    generated_version varchar(80)
);

CREATE INDEX IF NOT EXISTS ix_user_session_user_expires ON user_session(user_id, expires_at DESC);
CREATE INDEX IF NOT EXISTS ix_diagnostic_suggestion_study ON diagnostic_suggestion(study_id, generated_at DESC);
CREATE INDEX IF NOT EXISTS ix_diagnostic_suggestion_mask ON diagnostic_suggestion(mask_id);
