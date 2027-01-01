-- Expand the running schema toward the Chapter 5 ERD. Keep the current
-- application's identifiers, write paths and historical records.
BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE role ADD COLUMN IF NOT EXISTS permission varchar(100);

ALTER TABLE patient
    ADD COLUMN IF NOT EXISTS patient_name varchar(200),
    ADD COLUMN IF NOT EXISTS gender varchar(32),
    ADD COLUMN IF NOT EXISTS dob date,
    ADD COLUMN IF NOT EXISTS citizen_id varchar(64),
    ADD COLUMN IF NOT EXISTS phone varchar(32),
    ADD COLUMN IF NOT EXISTS email varchar(254),
    ADD COLUMN IF NOT EXISTS address text,
    ADD COLUMN IF NOT EXISTS medical_record_no varchar(80),
    ADD COLUMN IF NOT EXISTS current_status varchar(64),
    ADD COLUMN IF NOT EXISTS allergies text,
    ADD COLUMN IF NOT EXISTS blood_group varchar(16);

ALTER TABLE study
    ADD COLUMN IF NOT EXISTS responsible_user_id uuid GENERATED ALWAYS AS (assigned_user_id) STORED,
    ADD COLUMN IF NOT EXISTS admission_at timestamptz,
    ADD COLUMN IF NOT EXISTS ward_bed varchar(48),
    ADD COLUMN IF NOT EXISTS ward_room varchar(48),
    ADD COLUMN IF NOT EXISTS ward_block varchar(48);
UPDATE study SET accession_no = accession_number WHERE accession_no IS NULL;

-- The application already uses StorageObject IDs for DWI provenance. Expose
-- those same records under the ERD name without copying the storage catalog.
ALTER TABLE storage_object ADD COLUMN IF NOT EXISTS voxel_spacing numeric[]
    CHECK (cardinality(voxel_spacing) = 3 AND array_ndims(voxel_spacing) = 1
           AND array_position(voxel_spacing, NULL) IS NULL AND 0 < ALL(voxel_spacing));
ALTER TABLE series ADD COLUMN IF NOT EXISTS storage_id uuid
    REFERENCES storage_object(storage_object_id) ON DELETE SET NULL;

UPDATE series AS s
SET storage_id = single_object.storage_id
FROM (
    SELECT series_id, min(storage_object_id::text)::uuid AS storage_id
    FROM storage_object
    WHERE series_id IS NOT NULL
    GROUP BY series_id
    HAVING count(*) = 1
) AS single_object
WHERE s.series_id = single_object.series_id AND s.storage_id IS NULL;

CREATE OR REPLACE VIEW object_storage WITH (security_invoker = true) AS
SELECT o.storage_object_id AS storage_id, o.file_url, o.bucket::varchar(255) AS location,
       o.file_type, o.file_size, o.file_hash::varchar(160) AS checksum,
       coalesce(o.voxel_spacing, legacy.spacing) AS voxel_spacing
FROM storage_object AS o
LEFT JOIN series AS s USING (series_id)
LEFT JOIN LATERAL (
    SELECT array_agg(value ORDER BY ordinal) AS spacing
    FROM (
        SELECT ordinal, CASE WHEN jsonb_typeof(item) = 'number' THEN item::numeric END AS value
        FROM jsonb_array_elements(
            CASE WHEN jsonb_typeof(s.voxel_spacing) = 'array' THEN s.voxel_spacing END
        ) WITH ORDINALITY AS elements(item, ordinal)
    ) AS coordinates
    HAVING count(*) = 3 AND count(value) = 3 AND min(value) > 0
) AS legacy ON o.voxel_spacing IS NULL;

CREATE OR REPLACE VIEW study_timing WITH (security_invoker = true) AS
SELECT s.study_id,
       CASE WHEN p.dob <= (s.acquired_at AT TIME ZONE site.timezone)::date
            THEN extract(year FROM age((s.acquired_at AT TIME ZONE site.timezone)::date::timestamp,
                                       p.dob::timestamp))::integer END AS age,
       CASE WHEN s.symptom_onset_time <= s.acquired_at
            THEN extract(epoch FROM (s.acquired_at - s.symptom_onset_time)) / 3600
       END AS time_from_onset_hours
FROM study AS s
JOIN patient AS p USING (patient_id)
LEFT JOIN scanner AS sc USING (scanner_id)
LEFT JOIN site_source AS site ON site.site_id = sc.site_id;

REVOKE ALL ON object_storage, study_timing FROM PUBLIC;
DO $$
DECLARE client name;
BEGIN
    FOR client IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')
    LOOP
        EXECUTE format('REVOKE ALL ON object_storage, study_timing FROM %I', client);
    END LOOP;
END $$;

-- Legacy ingestion registers the series before it stores its first artifact.
CREATE OR REPLACE FUNCTION ch05_link_series_storage() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.series_id IS DISTINCT FROM NEW.series_id THEN
        UPDATE series SET storage_id = NULL
        WHERE series_id = OLD.series_id AND storage_id = OLD.storage_object_id;
    END IF;
    IF NEW.series_id IS NOT NULL THEN
        UPDATE series SET storage_id = NEW.storage_object_id
        WHERE series_id = NEW.series_id AND storage_id IS NULL;
    END IF;
    RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER ch05_link_series_storage
AFTER INSERT OR UPDATE OF series_id ON storage_object
FOR EACH ROW EXECUTE FUNCTION ch05_link_series_storage();

ALTER TABLE quarantine_log
    ADD COLUMN IF NOT EXISTS log_number integer CHECK (log_number > 0),
    ADD COLUMN IF NOT EXISTS qc_details jsonb GENERATED ALWAYS AS (details) STORED,
    ADD COLUMN IF NOT EXISTS quarantine_at timestamptz GENERATED ALWAYS AS (created_at) STORED;
WITH numbered AS (
    SELECT quarantine_id,
           row_number() OVER (PARTITION BY study_id ORDER BY created_at, quarantine_id)::integer AS ordinal
    FROM quarantine_log
    WHERE study_id IS NOT NULL
)
UPDATE quarantine_log AS q SET log_number = numbered.ordinal
FROM numbered WHERE q.quarantine_id = numbered.quarantine_id AND q.log_number IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ch05_quarantine_study_log ON quarantine_log(study_id, log_number);

CREATE OR REPLACE FUNCTION ch05_number_quarantine_log() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN
    IF NEW.study_id IS NOT NULL AND NEW.log_number IS NULL THEN
        PERFORM 1 FROM study WHERE study_id = NEW.study_id FOR NO KEY UPDATE;
        SELECT coalesce(max(log_number), 0) + 1 INTO NEW.log_number
        FROM quarantine_log WHERE study_id = NEW.study_id;
    END IF;
    RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER ch05_number_quarantine_log
BEFORE INSERT ON quarantine_log FOR EACH ROW EXECUTE FUNCTION ch05_number_quarantine_log();

ALTER TABLE reason
    ADD COLUMN IF NOT EXISTS study_id uuid,
    ADD COLUMN IF NOT EXISTS log_number integer;

ALTER TABLE domain_adaptation_run
    ADD COLUMN IF NOT EXISTS source_version_id uuid GENERATED ALWAYS AS (source_model_version_id) STORED,
    ADD COLUMN IF NOT EXISTS target_version_id uuid GENERATED ALWAYS AS (target_model_version_id) STORED,
    ADD COLUMN IF NOT EXISTS adapted_at timestamptz;

-- All current measurement writers can omit the ordinal. Serialize allocation
-- by mask so repeated measurements keep each row and receive distinct keys.
ALTER TABLE lesion_measurement ALTER COLUMN measurement_no DROP DEFAULT;
WITH ranked AS (
    SELECT measurement_id, mask_id,
           row_number() OVER (
               PARTITION BY mask_id, measurement_no ORDER BY measured_at, measurement_id
           ) AS duplicate_number,
           max(measurement_no) OVER (PARTITION BY mask_id) AS last_number
    FROM lesion_measurement
), duplicates AS (
    SELECT measurement_id, last_number + row_number() OVER (
        PARTITION BY mask_id ORDER BY measurement_id
    ) AS new_number
    FROM ranked WHERE duplicate_number > 1
)
UPDATE lesion_measurement AS m SET measurement_no = duplicates.new_number
FROM duplicates WHERE m.measurement_id = duplicates.measurement_id;
CREATE UNIQUE INDEX IF NOT EXISTS ch05_measurement_mask_number ON lesion_measurement(mask_id, measurement_no);

CREATE OR REPLACE FUNCTION ch05_number_measurement() RETURNS trigger
LANGUAGE plpgsql SET search_path FROM CURRENT AS $$
BEGIN
    IF NEW.measurement_no IS NULL THEN
        PERFORM 1 FROM segmentation_mask WHERE mask_id = NEW.mask_id FOR NO KEY UPDATE;
        SELECT coalesce(max(measurement_no), 0) + 1 INTO NEW.measurement_no
        FROM lesion_measurement WHERE mask_id = NEW.mask_id;
    END IF;
    RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER ch05_number_measurement
BEFORE INSERT ON lesion_measurement FOR EACH ROW EXECUTE FUNCTION ch05_number_measurement();

ALTER TABLE clinical_feedback
    ADD COLUMN IF NOT EXISTS user_id uuid GENERATED ALWAYS AS (author_id) STORED,
    ADD COLUMN IF NOT EXISTS mask_dice_delta numeric(8,6) CHECK (mask_dice_delta BETWEEN -1 AND 1);
ALTER TABLE diagnostic_suggestion ADD COLUMN IF NOT EXISTS measurement_no integer;
CREATE UNIQUE INDEX IF NOT EXISTS ch05_suggestion_measurement ON diagnostic_suggestion(mask_id, measurement_no);

ALTER TABLE report
    ADD COLUMN IF NOT EXISTS approved_mask_id uuid,
    ADD COLUMN IF NOT EXISTS suggestion_id uuid REFERENCES diagnostic_suggestion(suggestion_id),
    ADD COLUMN IF NOT EXISTS first_suggested_text text GENERATED ALWAYS AS (initial_suggested_text) STORED,
    ADD COLUMN IF NOT EXISTS final_text text GENERATED ALWAYS AS (
        coalesce(final_clinical_note, content->>'final_clinical_note', content->>'clinical_note', content->>'impression')
    ) STORED,
    ADD COLUMN IF NOT EXISTS implicit_evaluation jsonb GENERATED ALWAYS AS (content->'implicit_evaluation') STORED,
    ADD COLUMN IF NOT EXISTS implicit_action_type varchar(64),
    ADD COLUMN IF NOT EXISTS edit_class varchar(48) GENERATED ALWAYS AS (implicit_text_classification) STORED,
    ADD COLUMN IF NOT EXISTS text_edit_ratio numeric(12,6) CHECK (text_edit_ratio >= 0);
CREATE UNIQUE INDEX IF NOT EXISTS ch05_mask_study_id ON segmentation_mask(study_id, mask_id);
CREATE UNIQUE INDEX IF NOT EXISTS ch05_report_approved_mask ON report(approved_mask_id);

DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'reason'::regclass AND conname = 'ch05_reason_quarantine') THEN
        ALTER TABLE reason ADD CONSTRAINT ch05_reason_quarantine
            FOREIGN KEY (study_id, log_number) REFERENCES quarantine_log(study_id, log_number) MATCH FULL;
    END IF;
    IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'diagnostic_suggestion'::regclass AND conname = 'ch05_suggestion_evidence') THEN
        ALTER TABLE diagnostic_suggestion ADD CONSTRAINT ch05_suggestion_measurement_has_mask
            CHECK (measurement_no IS NULL OR mask_id IS NOT NULL);
        ALTER TABLE diagnostic_suggestion ADD CONSTRAINT ch05_suggestion_evidence
            FOREIGN KEY (mask_id, measurement_no) REFERENCES lesion_measurement(mask_id, measurement_no);
    END IF;
    IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'report'::regclass AND conname = 'ch05_report_study_mask') THEN
        ALTER TABLE report ADD CONSTRAINT ch05_report_study_mask
            FOREIGN KEY (study_id, approved_mask_id) REFERENCES segmentation_mask(study_id, mask_id);
    END IF;
END $$;

ALTER TABLE consultation_member
    ADD COLUMN IF NOT EXISTS member_id uuid NOT NULL DEFAULT gen_random_uuid(),
    ADD COLUMN IF NOT EXISTS comments text GENERATED ALWAYS AS (member_metadata->>'comments') STORED,
    ADD COLUMN IF NOT EXISTS digital_signature bytea,
    ADD COLUMN IF NOT EXISTS signed_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS ch05_consultation_member_key ON consultation_member(consultation_id, member_id);
CREATE UNIQUE INDEX IF NOT EXISTS ch05_consultation_member_user ON consultation_member(consultation_id, user_id);

ALTER TABLE consultation_minutes
    ADD COLUMN IF NOT EXISTS consultation_scope text,
    ADD COLUMN IF NOT EXISTS discussion_summary text,
    ADD COLUMN IF NOT EXISTS treatment_plan text;
UPDATE consultation_minutes SET consultation_scope = scope WHERE consultation_scope IS NULL;

ALTER TABLE audit_log
    ADD COLUMN IF NOT EXISTS "timestamp" timestamptz GENERATED ALWAYS AS (created_at) STORED;

CREATE INDEX IF NOT EXISTS ch05_study_responsible_worklist
    ON study(responsible_user_id, qc_status, acquired_at DESC);
CREATE INDEX IF NOT EXISTS ch05_series_storage ON series(storage_id);
CREATE INDEX IF NOT EXISTS ch05_reason_quarantine ON reason(study_id, log_number);
CREATE INDEX IF NOT EXISTS ch05_audit_study_timeline ON audit_log(study_id, "timestamp" DESC, log_id);
COMMIT;
