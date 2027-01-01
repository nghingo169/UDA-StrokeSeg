ALTER TABLE report
    ADD COLUMN IF NOT EXISTS signed_mask_measurements jsonb,
    ADD COLUMN IF NOT EXISTS signed_mask_grid jsonb,
    ADD COLUMN IF NOT EXISTS signoff_request_sha256 varchar(64),
    ADD COLUMN IF NOT EXISTS supersedes_report_id uuid REFERENCES report(report_id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS correction_reason text;

CREATE UNIQUE INDEX IF NOT EXISTS ux_report_signoff_request
    ON report (study_id, signoff_request_sha256) WHERE signoff_request_sha256 IS NOT NULL;

ALTER TABLE mask_revision_snapshot ADD COLUMN IF NOT EXISTS dwi_grid jsonb;
