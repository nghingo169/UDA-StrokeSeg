-- One-time cutover after 014. Run as the application owner with writers drained.
-- Object IDs, existing FKs, snapshots and incomplete intake records stay intact.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL search_path = public;
CREATE SCHEMA app_runtime;
REVOKE ALL ON SCHEMA app_runtime FROM PUBLIC;
ALTER TABLE public.role SET SCHEMA app_runtime;
ALTER TABLE public.app_user SET SCHEMA app_runtime;
ALTER TABLE public.user_role SET SCHEMA app_runtime;
ALTER TABLE public.user_session SET SCHEMA app_runtime;
ALTER TABLE public.patient SET SCHEMA app_runtime;
ALTER TABLE public.site_source SET SCHEMA app_runtime;
ALTER TABLE public.scanner SET SCHEMA app_runtime;
ALTER TABLE public.study SET SCHEMA app_runtime;
ALTER TABLE public.storage_object SET SCHEMA app_runtime;
ALTER TABLE public.series SET SCHEMA app_runtime;
ALTER TABLE public.quarantine_log SET SCHEMA app_runtime;
ALTER TABLE public.reason SET SCHEMA app_runtime;
ALTER TABLE public.model SET SCHEMA app_runtime;
ALTER TABLE public.model_version SET SCHEMA app_runtime;
ALTER TABLE public.domain_adaptation_run SET SCHEMA app_runtime;
ALTER TABLE public.inference_task SET SCHEMA app_runtime;
ALTER TABLE public.segmentation_mask SET SCHEMA app_runtime;
ALTER TABLE public.lesion_measurement SET SCHEMA app_runtime;
ALTER TABLE public.clinical_feedback SET SCHEMA app_runtime;
ALTER TABLE public.diagnostic_suggestion SET SCHEMA app_runtime;
ALTER TABLE public.report SET SCHEMA app_runtime;
ALTER TABLE public.consultation_session SET SCHEMA app_runtime;
ALTER TABLE public.consultation_member SET SCHEMA app_runtime;
ALTER TABLE public.consultation_minutes SET SCHEMA app_runtime;
ALTER TABLE public.audit_log SET SCHEMA app_runtime;
ALTER TABLE public.app_state SET SCHEMA app_runtime;
ALTER TABLE public.consultation_artifact SET SCHEMA app_runtime;
ALTER TABLE public.database_backup SET SCHEMA app_runtime;
ALTER TABLE public.hod_assignment SET SCHEMA app_runtime;
ALTER TABLE public.hod_leave SET SCHEMA app_runtime;
ALTER TABLE public.hod_policy SET SCHEMA app_runtime;
ALTER TABLE public.maintenance_task SET SCHEMA app_runtime;
ALTER TABLE public.mask_revision_snapshot SET SCHEMA app_runtime;
ALTER TABLE public.report_message SET SCHEMA app_runtime;
ALTER TABLE public.study_audit_link SET SCHEMA app_runtime;
ALTER TABLE public.study_report_link SET SCHEMA app_runtime;
ALTER TABLE public.study_responsibility SET SCHEMA app_runtime;
ALTER VIEW public.study_timing SET SCHEMA app_runtime;
ALTER VIEW public.object_storage SET SCHEMA app_runtime;
ALTER FUNCTION public.ch05_link_series_storage() SET SCHEMA app_runtime;
ALTER FUNCTION app_runtime.ch05_link_series_storage() SET search_path = pg_catalog, app_runtime;
ALTER FUNCTION public.ch05_number_measurement() SET SCHEMA app_runtime;
ALTER FUNCTION app_runtime.ch05_number_measurement() SET search_path = pg_catalog, app_runtime;
ALTER FUNCTION public.ch05_number_quarantine_log() SET SCHEMA app_runtime;
ALTER FUNCTION app_runtime.ch05_number_quarantine_log() SET search_path = pg_catalog, app_runtime;

-- sql/ch05-schema-full.sql, including all checks and RESTRICT keys.
CREATE TABLE "role" (
  "role_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "role_name" varchar(80) UNIQUE NOT NULL,
  "access_level" integer NOT NULL,
  "permission" varchar(100) NOT NULL,
  CHECK (access_level >= 0)
);

CREATE TABLE "app_user" (
  "user_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "username" varchar(128) UNIQUE NOT NULL,
  "email" varchar(254),
  "full_name" varchar(200) NOT NULL,
  "department" varchar(120),
  "organization" varchar(180),
  "is_active" boolean NOT NULL DEFAULT false
);

CREATE TABLE "user_role" (
  "user_id" uuid NOT NULL,
  "role_id" uuid NOT NULL,
  PRIMARY KEY ("user_id", "role_id")
);

CREATE TABLE "user_session" (
  "user_id" uuid NOT NULL,
  "session_id" uuid NOT NULL DEFAULT (gen_random_uuid()),
  "token_hash" varchar(256) UNIQUE NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "last_state" varchar(64),
  "status" varchar(32) NOT NULL,
  PRIMARY KEY ("user_id", "session_id")
);

CREATE TABLE "patient" (
  "patient_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "patient_name" varchar(200),
  "gender" varchar(32),
  "dob" date,
  "citizen_id" varchar(64),
  "phone" varchar(32),
  "email" varchar(254),
  "address" text,
  "medical_record_no" varchar(80),
  "current_status" varchar(64),
  "allergies" text,
  "blood_group" varchar(16)
);

CREATE TABLE "site_source" (
  "site_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "site_code" varchar(64) UNIQUE NOT NULL,
  "site_name" varchar(180) NOT NULL,
  "site_type" varchar(64),
  "timezone" varchar(80) NOT NULL,
  "description" text
);

CREATE TABLE "scanner" (
  "scanner_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "site_id" uuid NOT NULL,
  "vendor" varchar(120),
  "model_name" varchar(120),
  "field_strength" numeric(6,3),
  "protocol_config" jsonb,
  CHECK (field_strength > 0)
);

CREATE TABLE "study" (
  "study_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "patient_id" uuid NOT NULL,
  "scanner_id" uuid NOT NULL,
  "responsible_user_id" uuid NOT NULL,
  "accession_no" varchar(80) NOT NULL,
  "acquired_at" timestamptz NOT NULL,
  "admission_at" timestamptz,
  "symptom_onset_time" timestamptz,
  "clinical_diagnosis" text,
  "stroke_type" varchar(64),
  "baseline_nihss" integer,
  "pre_stroke_mrs" integer,
  "ward_bed" varchar(48),
  "ward_room" varchar(48),
  "ward_block" varchar(48),
  "qc_status" varchar(32) NOT NULL,
  "qc_details" jsonb,
  CHECK (baseline_nihss >= 0),
  CHECK (pre_stroke_mrs >= 0)
);

CREATE TABLE "object_storage" (
  "storage_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "file_url" text UNIQUE NOT NULL,
  "location" varchar(255) NOT NULL,
  "file_type" varchar(80) NOT NULL,
  "file_size" bigint NOT NULL,
  "checksum" varchar(160) NOT NULL,
  "voxel_spacing" numeric[],
  CHECK (file_size >= 0),
  CHECK (cardinality(voxel_spacing) = 3 AND array_ndims(voxel_spacing) = 1 AND array_position(voxel_spacing, NULL) IS NULL AND 0 < ALL(voxel_spacing))
);

CREATE TABLE "series" (
  "series_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "study_id" uuid NOT NULL,
  "storage_id" uuid NOT NULL,
  "series_number" integer NOT NULL,
  "sequence_type" varchar(64) NOT NULL,
  "slice_thickness" numeric(10,5),
  "echo_time_te" numeric(12,5),
  "repetition_time_tr" numeric(12,5),
  "pixel_spacing" numeric[],
  "affine_matrix" numeric[][],
  CHECK (slice_thickness > 0),
  CHECK (echo_time_te >= 0),
  CHECK (repetition_time_tr > 0),
  CHECK (cardinality(pixel_spacing) = 2 AND array_ndims(pixel_spacing) = 1 AND array_position(pixel_spacing, NULL) IS NULL AND 0 < ALL(pixel_spacing)),
  CHECK (cardinality(affine_matrix) = 16 AND array_ndims(affine_matrix) = 2 AND array_length(affine_matrix,1) = 4)
);

CREATE TABLE "quarantine_log" (
  "study_id" uuid NOT NULL,
  "log_number" integer NOT NULL,
  "qc_details" jsonb NOT NULL,
  "quarantine_at" timestamptz NOT NULL,
  "resolved_at" timestamptz,
  CHECK (log_number > 0),
  CHECK (resolved_at >= quarantine_at),
  PRIMARY KEY ("study_id", "log_number")
);

CREATE TABLE "reason" (
  "reason_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "study_id" uuid NOT NULL,
  "log_number" integer NOT NULL,
  "reason_type" varchar(100) NOT NULL
);

CREATE TABLE "model" (
  "model_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "model_name" varchar(160) NOT NULL,
  "model_description" text
);

CREATE TABLE "model_version" (
  "version_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "model_id" uuid NOT NULL,
  "version_tag" varchar(100) NOT NULL,
  "architecture" varchar(160) NOT NULL,
  "hyperparameters" jsonb NOT NULL,
  "input_modalities" text[] NOT NULL,
  "deployment_status" varchar(40) NOT NULL,
  "deployed_at" timestamptz,
  CHECK (cardinality(input_modalities) > 0 AND array_ndims(input_modalities) = 1 AND array_position(input_modalities, NULL) IS NULL)
);

CREATE TABLE "domain_adaptation_run" (
  "run_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "source_version_id" uuid NOT NULL,
  "target_version_id" uuid UNIQUE,
  "method" varchar(120) NOT NULL,
  "baseline_target_dice" numeric(7,6),
  "adapted_target_dice" numeric(7,6),
  "validation_metrics" jsonb,
  "adapted_at" timestamptz,
  CHECK (baseline_target_dice BETWEEN 0 AND 1),
  CHECK (adapted_target_dice BETWEEN 0 AND 1),
  CHECK (source_version_id <> target_version_id)
);

CREATE TABLE "inference_task" (
  "task_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "study_id" uuid UNIQUE NOT NULL,
  "version_id" uuid NOT NULL,
  "triggered_by" varchar(128),
  "execution_status" varchar(40) NOT NULL,
  "execution_queue" varchar(100),
  "started_at" timestamptz,
  "completed_at" timestamptz,
  "error_message" text,
  CHECK (completed_at IS NULL OR (started_at IS NOT NULL AND completed_at >= started_at))
);

CREATE TABLE "segmentation_mask" (
  "mask_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "study_id" uuid NOT NULL,
  "task_id" uuid,
  "parent_mask_id" uuid,
  "mask_type" varchar(48) NOT NULL,
  "approval_status" varchar(32) NOT NULL,
  "dice_score" numeric(7,6),
  "created_at" timestamptz NOT NULL,
  CHECK (dice_score BETWEEN 0 AND 1),
  CHECK (parent_mask_id <> mask_id)
);

CREATE TABLE "lesion_measurement" (
  "mask_id" uuid NOT NULL,
  "measurement_no" integer NOT NULL,
  "lesion_volume" numeric(16,6) NOT NULL,
  "diameter" numeric(14,5),
  "surface_area" numeric(16,5),
  "cluster_count" integer NOT NULL,
  "severity_grade" varchar(48),
  "vascular_territory" varchar(120),
  "position" text,
  "laterality" varchar(32),
  CHECK (measurement_no > 0),
  CHECK (lesion_volume >= 0),
  CHECK (diameter >= 0),
  CHECK (surface_area >= 0),
  CHECK (cluster_count >= 0),
  PRIMARY KEY ("mask_id", "measurement_no")
);

CREATE TABLE "clinical_feedback" (
  "feedback_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL,
  "mask_id" uuid NOT NULL,
  "mask_dice_delta" numeric(8,6),
  "comments" text,
  "treatment_decision" text,
  "created_at" timestamptz NOT NULL,
  CHECK (mask_dice_delta BETWEEN -1 AND 1)
);

CREATE TABLE "diagnostic_suggestion" (
  "suggestion_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "mask_id" uuid NOT NULL,
  "measurement_no" integer NOT NULL,
  "suggested_text" text NOT NULL,
  "generated_at" timestamptz NOT NULL
);

CREATE TABLE "report" (
  "report_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "study_id" uuid NOT NULL,
  "approved_mask_id" uuid UNIQUE NOT NULL,
  "report_version" integer NOT NULL,
  "suggestion_id" uuid,
  "signed_by" uuid NOT NULL,
  "generated_at" timestamptz NOT NULL,
  "signed_at" timestamptz NOT NULL,
  "first_suggested_text" text,
  "final_text" text NOT NULL,
  "implicit_evaluation" jsonb,
  "implicit_action_type" varchar(64),
  "edit_class" varchar(48),
  "text_edit_ratio" numeric(12,6),
  CHECK (report_version > 0),
  CHECK (signed_at >= generated_at),
  CHECK (text_edit_ratio >= 0)
);

CREATE TABLE "consultation_session" (
  "consultation_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "study_id" uuid NOT NULL,
  "trigger_reason" text NOT NULL,
  "status" varchar(40) NOT NULL,
  "consensus_mask_id" uuid NOT NULL,
  "consensus_notes" text,
  "finalized_at" timestamptz
);

CREATE TABLE "consultation_member" (
  "consultation_id" uuid NOT NULL,
  "member_id" uuid NOT NULL DEFAULT (gen_random_uuid()),
  "user_id" uuid NOT NULL,
  "role_in_session" varchar(80) NOT NULL,
  "comments" text,
  "submitted_at" timestamptz,
  "digital_signature" bytea,
  "signed_at" timestamptz,
  CHECK ((signed_at IS NULL) = (digital_signature IS NULL)),
  PRIMARY KEY ("consultation_id", "member_id")
);

CREATE TABLE "consultation_minutes" (
  "minutes_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "consultation_id" uuid NOT NULL,
  "mode" varchar(40) NOT NULL,
  "scheduled_at" timestamptz,
  "location" varchar(200),
  "consultation_scope" text,
  "discussion_summary" text,
  "treatment_plan" text
);

CREATE TABLE "audit_log" (
  "log_id" uuid PRIMARY KEY NOT NULL DEFAULT (gen_random_uuid()),
  "study_id" uuid NOT NULL,
  "action" varchar(100) NOT NULL,
  "timestamp" timestamptz NOT NULL,
  "device" varchar(200),
  "ip" varchar(45),
  "payload_snapshot" jsonb NOT NULL
);

CREATE INDEX ON "user_role" ("role_id", "user_id");

CREATE INDEX ON "user_session" ("user_id", "status", "expires_at");

CREATE INDEX ON "scanner" ("site_id", "scanner_id");

CREATE INDEX ON "study" ("responsible_user_id", "qc_status", "acquired_at" DESC);

CREATE INDEX ON "study" ("patient_id", "acquired_at" DESC);

CREATE INDEX ON "study" ("scanner_id");

CREATE INDEX ON "series" ("study_id", "series_number");

CREATE INDEX ON "series" ("storage_id");

CREATE INDEX ON "reason" ("study_id", "log_number");

CREATE UNIQUE INDEX ON "model_version" ("model_id", "version_tag");

CREATE INDEX ON "domain_adaptation_run" ("source_version_id", "adapted_at" DESC);

CREATE INDEX ON "inference_task" ("execution_queue", "execution_status", "started_at");

CREATE INDEX ON "inference_task" ("execution_status");

CREATE INDEX ON "inference_task" ("version_id");

CREATE INDEX ON "segmentation_mask" ("study_id", "created_at" DESC);

CREATE INDEX ON "segmentation_mask" ("created_at" DESC);

CREATE INDEX ON "segmentation_mask" ("task_id");

CREATE INDEX ON "segmentation_mask" ("parent_mask_id");

CREATE INDEX ON "clinical_feedback" ("mask_id", "created_at" DESC);

CREATE INDEX ON "clinical_feedback" ("created_at" DESC);

CREATE INDEX ON "clinical_feedback" ("user_id");

CREATE UNIQUE INDEX ON "diagnostic_suggestion" ("mask_id", "measurement_no");

CREATE INDEX ON "report" ("study_id", "report_id");

CREATE INDEX ON "report" ("suggestion_id");

CREATE INDEX ON "report" ("signed_by");

CREATE INDEX ON "consultation_session" ("study_id", "consultation_id");

CREATE INDEX ON "consultation_session" ("consensus_mask_id");

CREATE UNIQUE INDEX ON "consultation_member" ("consultation_id", "user_id");

CREATE INDEX ON "consultation_member" ("user_id");

CREATE INDEX ON "consultation_minutes" ("consultation_id");

CREATE INDEX ON "audit_log" ("study_id", "timestamp" DESC, "log_id");

ALTER TABLE "user_role" ADD CONSTRAINT fk_user_role_user_id FOREIGN KEY ("user_id") REFERENCES "app_user" ("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "user_role" ADD CONSTRAINT fk_user_role_role_id FOREIGN KEY ("role_id") REFERENCES "role" ("role_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "user_session" ADD CONSTRAINT fk_user_session_user_id FOREIGN KEY ("user_id") REFERENCES "app_user" ("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "scanner" ADD CONSTRAINT fk_scanner_site_id FOREIGN KEY ("site_id") REFERENCES "site_source" ("site_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "study" ADD CONSTRAINT fk_study_patient_id FOREIGN KEY ("patient_id") REFERENCES "patient" ("patient_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "study" ADD CONSTRAINT fk_study_scanner_id FOREIGN KEY ("scanner_id") REFERENCES "scanner" ("scanner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "study" ADD CONSTRAINT fk_study_responsible_user_id FOREIGN KEY ("responsible_user_id") REFERENCES "app_user" ("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "series" ADD CONSTRAINT fk_series_study_id FOREIGN KEY ("study_id") REFERENCES "study" ("study_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "series" ADD CONSTRAINT fk_series_storage_id FOREIGN KEY ("storage_id") REFERENCES "object_storage" ("storage_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "quarantine_log" ADD CONSTRAINT fk_quarantine_log_study_id FOREIGN KEY ("study_id") REFERENCES "study" ("study_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "reason" ADD CONSTRAINT fk_reason_study_id_log_number FOREIGN KEY ("study_id", "log_number") REFERENCES "quarantine_log" ("study_id", "log_number") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "model_version" ADD CONSTRAINT fk_model_version_model_id FOREIGN KEY ("model_id") REFERENCES "model" ("model_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "domain_adaptation_run" ADD CONSTRAINT fk_domain_adaptation_run_source_version_id FOREIGN KEY ("source_version_id") REFERENCES "model_version" ("version_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "domain_adaptation_run" ADD CONSTRAINT fk_domain_adaptation_run_target_version_id FOREIGN KEY ("target_version_id") REFERENCES "model_version" ("version_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "inference_task" ADD CONSTRAINT fk_inference_task_study_id FOREIGN KEY ("study_id") REFERENCES "study" ("study_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "inference_task" ADD CONSTRAINT fk_inference_task_version_id FOREIGN KEY ("version_id") REFERENCES "model_version" ("version_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "segmentation_mask" ADD CONSTRAINT fk_segmentation_mask_study_id FOREIGN KEY ("study_id") REFERENCES "study" ("study_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "segmentation_mask" ADD CONSTRAINT fk_segmentation_mask_task_id FOREIGN KEY ("task_id") REFERENCES "inference_task" ("task_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "segmentation_mask" ADD CONSTRAINT fk_segmentation_mask_parent_mask_id FOREIGN KEY ("parent_mask_id") REFERENCES "segmentation_mask" ("mask_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "lesion_measurement" ADD CONSTRAINT fk_lesion_measurement_mask_id FOREIGN KEY ("mask_id") REFERENCES "segmentation_mask" ("mask_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "clinical_feedback" ADD CONSTRAINT fk_clinical_feedback_user_id FOREIGN KEY ("user_id") REFERENCES "app_user" ("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "clinical_feedback" ADD CONSTRAINT fk_clinical_feedback_mask_id FOREIGN KEY ("mask_id") REFERENCES "segmentation_mask" ("mask_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "diagnostic_suggestion" ADD CONSTRAINT fk_diagnostic_suggestion_mask_id FOREIGN KEY ("mask_id") REFERENCES "segmentation_mask" ("mask_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "diagnostic_suggestion" ADD CONSTRAINT fk_diagnostic_suggestion_mask_id_measurement_no FOREIGN KEY ("mask_id", "measurement_no") REFERENCES "lesion_measurement" ("mask_id", "measurement_no") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "report" ADD CONSTRAINT fk_report_study_id FOREIGN KEY ("study_id") REFERENCES "study" ("study_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "report" ADD CONSTRAINT fk_report_approved_mask_id FOREIGN KEY ("approved_mask_id") REFERENCES "segmentation_mask" ("mask_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "report" ADD CONSTRAINT fk_report_suggestion_id FOREIGN KEY ("suggestion_id") REFERENCES "diagnostic_suggestion" ("suggestion_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "report" ADD CONSTRAINT fk_report_signed_by FOREIGN KEY ("signed_by") REFERENCES "app_user" ("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "consultation_session" ADD CONSTRAINT fk_consultation_session_study_id FOREIGN KEY ("study_id") REFERENCES "study" ("study_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "consultation_session" ADD CONSTRAINT fk_consultation_session_consensus_mask_id FOREIGN KEY ("consensus_mask_id") REFERENCES "segmentation_mask" ("mask_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "consultation_member" ADD CONSTRAINT fk_consultation_member_consultation_id FOREIGN KEY ("consultation_id") REFERENCES "consultation_session" ("consultation_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "consultation_member" ADD CONSTRAINT fk_consultation_member_user_id FOREIGN KEY ("user_id") REFERENCES "app_user" ("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "consultation_minutes" ADD CONSTRAINT fk_consultation_minutes_consultation_id FOREIGN KEY ("consultation_id") REFERENCES "consultation_session" ("consultation_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "audit_log" ADD CONSTRAINT fk_audit_log_study_id FOREIGN KEY ("study_id") REFERENCES "study" ("study_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX ix_open_hold ON quarantine_log (study_id, quarantine_at) WHERE resolved_at IS NULL;
CREATE INDEX ix_signed_report ON report (study_id, signed_at DESC);

CREATE VIEW study_timing WITH (security_invoker = true) AS
SELECT s.study_id,
       CASE WHEN p.dob <= (s.acquired_at AT TIME ZONE site.timezone)::date
            THEN extract(year FROM age((s.acquired_at AT TIME ZONE site.timezone)::date::timestamp, p.dob::timestamp))::integer END AS age,
       CASE WHEN s.symptom_onset_time <= s.acquired_at
            THEN extract(epoch FROM (s.acquired_at - s.symptom_onset_time)) / 3600 END AS time_from_onset_hours
FROM study s JOIN patient p USING (patient_id)
JOIN scanner sc USING (scanner_id) JOIN site_source site USING (site_id);

ALTER TABLE public.role ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_user ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_role ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_source ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scanner ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.object_storage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quarantine_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reason ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.model ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.model_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.domain_adaptation_run ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inference_task ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.segmentation_mask ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesion_measurement ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinical_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnostic_suggestion ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultation_session ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultation_member ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultation_minutes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE client name;
BEGIN
    FOR client IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')
    LOOP
        EXECUTE format('REVOKE ALL ON SCHEMA app_runtime FROM %I',client);
        EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA app_runtime FROM %I',client);
        EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I',client);
    END LOOP;
END $$;

-- One projection per entity is shared by the backfill and ongoing writes.
-- Pending records stay in the operational schema until the evidence exists.
CREATE VIEW app_runtime.publish_role WITH (security_invoker = true) AS
SELECT s.role_id,
       s.role_name,
       s.access_level,
       coalesce(s.permission, (SELECT string_agg(key, ',' ORDER BY key) FROM jsonb_each(s.permissions) WHERE value='true'::jsonb), '') AS permission
FROM app_runtime.role s;

CREATE VIEW app_runtime.publish_app_user WITH (security_invoker = true) AS
SELECT s.user_id,
       s.username,
       s.email,
       s.full_name,
       s.department,
       s.organization,
       s.is_active
FROM app_runtime.app_user s;

CREATE VIEW app_runtime.publish_user_role WITH (security_invoker = true) AS
SELECT s.user_id,
       s.role_id
FROM app_runtime.user_role s;

CREATE VIEW app_runtime.publish_user_session WITH (security_invoker = true) AS
SELECT s.user_id,
       s.session_id,
       s.token_hash,
       s.expires_at,
       s.last_state->>'status' AS last_state,
       s.status
FROM app_runtime.user_session s;

CREATE VIEW app_runtime.publish_patient WITH (security_invoker = true) AS
SELECT s.patient_id,
       s.patient_name,
       s.gender,
       s.dob,
       s.citizen_id,
       s.phone,
       s.email,
       s.address,
       s.medical_record_no,
       s.current_status,
       s.allergies,
       s.blood_group
FROM app_runtime.patient s;

CREATE VIEW app_runtime.publish_site_source WITH (security_invoker = true) AS
SELECT s.site_id,
       s.site_code,
       s.site_name,
       s.site_type,
       s.timezone,
       s.description
FROM app_runtime.site_source s;

CREATE VIEW app_runtime.publish_scanner WITH (security_invoker = true) AS
SELECT s.scanner_id,
       s.site_id,
       s.vendor,
       s.model_name,
       s.field_strength,
       s.protocol_config
FROM app_runtime.scanner s;

CREATE VIEW app_runtime.publish_study WITH (security_invoker = true) AS
SELECT s.study_id,
       s.patient_id,
       s.scanner_id,
       s.responsible_user_id,
       s.accession_no,
       s.acquired_at,
       s.admission_at,
       s.symptom_onset_time,
       s.clinical_diagnosis,
       s.stroke_type,
       s.baseline_nihss,
       s.pre_stroke_mrs,
       s.ward_bed,
       s.ward_room,
       s.ward_block,
       s.qc_status,
       s.qc_details
FROM app_runtime.study s
WHERE s.scanner_id IS NOT NULL AND s.responsible_user_id IS NOT NULL AND s.acquired_at IS NOT NULL AND s.qc_status IS NOT NULL;

CREATE VIEW app_runtime.publish_object_storage WITH (security_invoker = true) AS
SELECT s.storage_id,
       s.file_url,
       s.location,
       s.file_type,
       s.file_size,
       s.checksum,
       s.voxel_spacing
FROM app_runtime.object_storage s
WHERE s.file_url IS NOT NULL AND s.file_type IS NOT NULL AND s.checksum IS NOT NULL AND s.file_size IS NOT NULL;

CREATE VIEW app_runtime.publish_series WITH (security_invoker = true) AS
SELECT s.series_id,
       s.study_id,
       s.storage_id,
       s.series_number,
       s.sequence_type,
       s.slice_thickness,
       s.echo_time_te,
       s.repetition_time_tr,
       CASE WHEN jsonb_typeof(s.pixel_spacing)='array' THEN ARRAY(SELECT value::numeric FROM jsonb_array_elements_text(s.pixel_spacing)) END AS pixel_spacing,
       CASE WHEN jsonb_typeof(s.affine_matrix)='array' THEN ARRAY(
            SELECT ARRAY(SELECT value::numeric FROM jsonb_array_elements_text(row_data))
            FROM jsonb_array_elements(s.affine_matrix) AS rows(row_data)) END AS affine_matrix
FROM app_runtime.series s
WHERE s.sequence_type IS NOT NULL AND s.series_number IS NOT NULL AND EXISTS (SELECT FROM public.object_storage o WHERE o.storage_id=s.storage_id)
  AND EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

CREATE VIEW app_runtime.publish_quarantine_log WITH (security_invoker = true) AS
SELECT s.study_id,
       s.log_number,
       s.qc_details,
       s.quarantine_at,
       s.resolved_at
FROM app_runtime.quarantine_log s
WHERE s.log_number IS NOT NULL
  AND EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

CREATE VIEW app_runtime.publish_reason WITH (security_invoker = true) AS
SELECT s.reason_id,
       s.study_id,
       s.log_number,
       s.reason_type
FROM app_runtime.reason s
WHERE s.study_id IS NOT NULL AND s.log_number IS NOT NULL
  AND EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

CREATE VIEW app_runtime.publish_model WITH (security_invoker = true) AS
SELECT s.model_id,
       s.model_name,
       s.model_description
FROM app_runtime.model s;

CREATE VIEW app_runtime.publish_model_version WITH (security_invoker = true) AS
SELECT s.version_id,
       s.model_id,
       s.version_tag,
       s.architecture,
       s.hyperparameters,
       ARRAY(SELECT jsonb_array_elements_text(s.input_modalities)) AS input_modalities,
       s.deployment_status,
       s.deployed_at
FROM app_runtime.model_version s
WHERE s.architecture IS NOT NULL AND jsonb_array_length(s.input_modalities)>0;

CREATE VIEW app_runtime.publish_domain_adaptation_run WITH (security_invoker = true) AS
SELECT s.run_id,
       s.source_version_id,
       s.target_version_id,
       s.method,
       s.baseline_target_dice,
       s.adapted_target_dice,
       s.validation_metrics,
       s.adapted_at
FROM app_runtime.domain_adaptation_run s
WHERE s.source_version_id IS NOT NULL AND s.method IS NOT NULL;

CREATE VIEW app_runtime.publish_inference_task WITH (security_invoker = true) AS
SELECT s.task_id,
       s.study_id,
       s.version_id,
       s.triggered_by::text AS triggered_by,
       coalesce(s.execution_status,s.status) AS execution_status,
       s.execution_queue,
       s.started_at,
       CASE WHEN s.started_at IS NOT NULL THEN s.completed_at END AS completed_at,
       s.error_message
FROM app_runtime.inference_task s
WHERE s.version_id IS NOT NULL AND EXISTS (SELECT FROM public.model_version v WHERE v.version_id=s.version_id)
  AND NOT EXISTS (SELECT FROM app_runtime.inference_task earlier WHERE earlier.study_id=s.study_id
                  AND (earlier.created_at, earlier.task_id)<(s.created_at,s.task_id))
  AND EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

CREATE VIEW app_runtime.publish_segmentation_mask WITH (security_invoker = true) AS
SELECT s.mask_id,
       s.study_id,
       (SELECT canonical.task_id FROM app_runtime.inference_task attempt
        JOIN public.inference_task canonical USING (study_id,version_id)
        WHERE attempt.task_id=s.task_id AND attempt.study_id=s.study_id) AS task_id,
       s.parent_mask_id,
       s.mask_type,
       s.approval_status,
       s.dice_score,
       s.created_at
FROM app_runtime.segmentation_mask s
WHERE EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

CREATE VIEW app_runtime.publish_lesion_measurement WITH (security_invoker = true) AS
SELECT s.mask_id,
       s.measurement_no,
       s.lesion_volume,
       s.diameter,
       s.surface_area,
       s.cluster_count,
       s.severity_grade,
       s.vascular_territory,
       s.position #>> '{}' AS position,
       s.laterality
FROM app_runtime.lesion_measurement s
WHERE s.lesion_volume IS NOT NULL AND s.cluster_count IS NOT NULL
  AND EXISTS (SELECT FROM public.segmentation_mask m WHERE m.mask_id=s.mask_id);

CREATE VIEW app_runtime.publish_clinical_feedback WITH (security_invoker = true) AS
SELECT s.feedback_id,
       s.user_id,
       s.mask_id,
       s.mask_dice_delta,
       s.comments,
       s.treatment_decision,
       s.created_at
FROM app_runtime.clinical_feedback s
WHERE s.mask_id IS NOT NULL
  AND EXISTS (SELECT FROM public.segmentation_mask m WHERE m.mask_id=s.mask_id AND m.study_id=s.study_id);

CREATE VIEW app_runtime.publish_diagnostic_suggestion WITH (security_invoker = true) AS
SELECT s.suggestion_id,
       s.mask_id,
       s.measurement_no,
       s.suggested_text,
       s.generated_at
FROM app_runtime.diagnostic_suggestion s
WHERE s.measurement_no IS NOT NULL
  AND EXISTS (SELECT FROM public.segmentation_mask m WHERE m.mask_id=s.mask_id AND m.study_id=s.study_id);

CREATE VIEW app_runtime.publish_report WITH (security_invoker = true) AS
SELECT s.report_id,
       s.study_id,
       s.approved_mask_id,
       s.report_version,
       s.suggestion_id,
       s.signed_by,
       s.generated_at,
       s.signed_at,
       s.first_suggested_text,
       s.final_text,
       s.implicit_evaluation,
       s.implicit_action_type,
       s.edit_class,
       s.text_edit_ratio
FROM app_runtime.report s
WHERE s.status='SIGNED' AND s.signed_by IS NOT NULL AND s.signed_at IS NOT NULL AND s.generated_at IS NOT NULL AND s.final_text IS NOT NULL AND s.approved_mask_id IS NOT NULL
  AND EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

CREATE VIEW app_runtime.publish_consultation_session WITH (security_invoker = true) AS
SELECT s.consultation_id,
       s.study_id,
       s.trigger_reason,
       s.status,
       s.consensus_mask_id,
       s.consensus_notes,
       s.finalized_at
FROM app_runtime.consultation_session s
WHERE s.consensus_mask_id IS NOT NULL AND s.trigger_reason IS NOT NULL
  AND EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

CREATE VIEW app_runtime.publish_consultation_member WITH (security_invoker = true) AS
SELECT s.consultation_id,
       s.member_id,
       s.user_id,
       s.role_in_session,
       s.comments,
       s.submitted_at,
       s.digital_signature,
       s.signed_at
FROM app_runtime.consultation_member s
WHERE s.user_id IS NOT NULL
  AND EXISTS (SELECT FROM public.consultation_session c WHERE c.consultation_id=s.consultation_id);

CREATE VIEW app_runtime.publish_consultation_minutes WITH (security_invoker = true) AS
SELECT s.minutes_id,
       s.consultation_id,
       s.mode,
       s.scheduled_at,
       s.location,
       s.consultation_scope,
       s.discussion_summary,
       s.treatment_plan
FROM app_runtime.consultation_minutes s
WHERE s.mode IS NOT NULL
  AND EXISTS (SELECT FROM public.consultation_session c WHERE c.consultation_id=s.consultation_id);

CREATE VIEW app_runtime.publish_audit_log WITH (security_invoker = true) AS
SELECT s.log_id,
       s.study_id,
       s.action,
       s.timestamp,
       s.device,
       host(coalesce(s.ip,s.ip_address)) AS ip,
       s.payload_snapshot
FROM app_runtime.audit_log s
WHERE EXISTS (SELECT FROM public.study st WHERE st.study_id=s.study_id);

INSERT INTO public.role SELECT * FROM app_runtime.publish_role;
INSERT INTO public.app_user SELECT * FROM app_runtime.publish_app_user;
INSERT INTO public.user_role SELECT * FROM app_runtime.publish_user_role;
INSERT INTO public.user_session SELECT * FROM app_runtime.publish_user_session;
INSERT INTO public.patient SELECT * FROM app_runtime.publish_patient;
INSERT INTO public.site_source SELECT * FROM app_runtime.publish_site_source;
INSERT INTO public.scanner SELECT * FROM app_runtime.publish_scanner;
INSERT INTO public.study SELECT * FROM app_runtime.publish_study;
INSERT INTO public.object_storage SELECT * FROM app_runtime.publish_object_storage;
INSERT INTO public.series SELECT * FROM app_runtime.publish_series;
INSERT INTO public.quarantine_log SELECT * FROM app_runtime.publish_quarantine_log;
INSERT INTO public.reason SELECT * FROM app_runtime.publish_reason;
INSERT INTO public.reason(reason_id, study_id, log_number, reason_type)
SELECT q.quarantine_id, q.study_id, q.log_number, q.reason_code
FROM app_runtime.quarantine_log q
JOIN public.quarantine_log USING (study_id, log_number)
WHERE NOT EXISTS (SELECT FROM public.reason r WHERE r.study_id=q.study_id AND r.log_number=q.log_number);
INSERT INTO public.model SELECT * FROM app_runtime.publish_model;
INSERT INTO public.model_version SELECT * FROM app_runtime.publish_model_version;
INSERT INTO public.domain_adaptation_run SELECT * FROM app_runtime.publish_domain_adaptation_run;
INSERT INTO public.inference_task SELECT * FROM app_runtime.publish_inference_task;
INSERT INTO public.segmentation_mask SELECT * FROM app_runtime.publish_segmentation_mask ORDER BY created_at;
INSERT INTO public.lesion_measurement SELECT * FROM app_runtime.publish_lesion_measurement;
INSERT INTO public.clinical_feedback SELECT * FROM app_runtime.publish_clinical_feedback;
INSERT INTO public.diagnostic_suggestion SELECT * FROM app_runtime.publish_diagnostic_suggestion;
INSERT INTO public.report SELECT * FROM app_runtime.publish_report;
INSERT INTO public.consultation_session SELECT * FROM app_runtime.publish_consultation_session;
INSERT INTO public.consultation_member SELECT * FROM app_runtime.publish_consultation_member;
INSERT INTO public.consultation_minutes SELECT * FROM app_runtime.publish_consultation_minutes;
INSERT INTO public.audit_log SELECT * FROM app_runtime.publish_audit_log;

CREATE FUNCTION reject_record_change() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME USING ERRCODE = '55000';
END;
$$;

CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON reason
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON segmentation_mask
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON lesion_measurement
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON diagnostic_suggestion
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON report
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON consultation_minutes
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER preserve_history BEFORE UPDATE OR DELETE OR TRUNCATE ON object_storage
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();

CREATE TRIGGER preserve_signature BEFORE UPDATE OR DELETE ON consultation_member
  FOR EACH ROW WHEN (OLD.signed_at IS NOT NULL) EXECUTE FUNCTION reject_record_change();

CREATE FUNCTION validate_evidence() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_TABLE_NAME = 'segmentation_mask' THEN
    IF NEW.task_id IS NOT NULL AND NOT EXISTS
       (SELECT FROM inference_task WHERE task_id = NEW.task_id AND study_id = NEW.study_id) THEN
      RAISE EXCEPTION 'Task must belong to the mask study';
    END IF;
    IF NEW.parent_mask_id IS NOT NULL AND NOT EXISTS
       (SELECT FROM segmentation_mask WHERE mask_id = NEW.parent_mask_id
        AND study_id = NEW.study_id AND created_at < NEW.created_at) THEN
      RAISE EXCEPTION 'Parent must be an earlier mask in this study';
    END IF;
  ELSIF TG_TABLE_NAME = 'report' THEN
    IF NOT EXISTS (SELECT FROM segmentation_mask WHERE mask_id = NEW.approved_mask_id
                   AND study_id = NEW.study_id) THEN
      RAISE EXCEPTION 'Report mask must belong to this study';
    END IF;
    IF NEW.suggestion_id IS NOT NULL AND NOT EXISTS
       (SELECT FROM diagnostic_suggestion WHERE mask_id = NEW.approved_mask_id AND suggestion_id = NEW.suggestion_id) THEN
      RAISE EXCEPTION 'Suggestion must use the report mask';
    END IF;
  ELSIF TG_TABLE_NAME = 'consultation_session' THEN
    IF NOT EXISTS (SELECT FROM segmentation_mask WHERE mask_id = NEW.consensus_mask_id AND study_id = NEW.study_id) THEN
      RAISE EXCEPTION 'Consensus mask must belong to this study';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER check_evidence BEFORE INSERT OR UPDATE ON segmentation_mask
  FOR EACH ROW EXECUTE FUNCTION validate_evidence();
CREATE TRIGGER check_evidence BEFORE INSERT OR UPDATE ON report
  FOR EACH ROW EXECUTE FUNCTION validate_evidence();
CREATE TRIGGER check_evidence BEFORE INSERT OR UPDATE ON consultation_session
  FOR EACH ROW EXECUTE FUNCTION validate_evidence();

CREATE TRIGGER protect_hold BEFORE UPDATE ON quarantine_log FOR EACH ROW
  WHEN (OLD.resolved_at IS NOT NULL OR NEW.resolved_at IS NULL OR
        (OLD.study_id, OLD.log_number, OLD.qc_details, OLD.quarantine_at)
        IS DISTINCT FROM (NEW.study_id, NEW.log_number, NEW.qc_details, NEW.quarantine_at))
  EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER protect_session BEFORE UPDATE ON consultation_session FOR EACH ROW
  WHEN (OLD.finalized_at IS NOT NULL OR OLD.study_id <> NEW.study_id OR OLD.consultation_id <> NEW.consultation_id)
  EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER keep_sessions BEFORE DELETE OR TRUNCATE ON consultation_session
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();
CREATE TRIGGER keep_holds BEFORE DELETE OR TRUNCATE ON quarantine_log
  FOR EACH STATEMENT EXECUTE FUNCTION reject_record_change();

CREATE FUNCTION record_study_event() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE sid uuid;
BEGIN
  IF TG_TABLE_NAME = 'consultation_minutes' THEN
    SELECT study_id INTO STRICT sid FROM consultation_session WHERE consultation_id = NEW.consultation_id;
  ELSE
    sid := NEW.study_id;
  END IF;
  INSERT INTO audit_log(study_id, action, "timestamp", payload_snapshot)
  VALUES (sid, TG_TABLE_NAME || '.' || lower(TG_OP), clock_timestamp(),
          jsonb_build_object('database_role', current_user, 'before', CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) END,
            'after', to_jsonb(NEW)));
  RETURN NEW;
END;
$$;
CREATE TRIGGER record_event AFTER INSERT OR UPDATE ON segmentation_mask
  FOR EACH ROW EXECUTE FUNCTION record_study_event();
CREATE TRIGGER record_event AFTER INSERT OR UPDATE ON report
  FOR EACH ROW EXECUTE FUNCTION record_study_event();
CREATE TRIGGER record_event AFTER INSERT OR UPDATE ON consultation_session
  FOR EACH ROW EXECUTE FUNCTION record_study_event();
CREATE TRIGGER record_event AFTER INSERT OR UPDATE ON consultation_minutes
  FOR EACH ROW EXECUTE FUNCTION record_study_event();
CREATE TRIGGER record_event AFTER INSERT OR UPDATE ON quarantine_log
  FOR EACH ROW EXECUTE FUNCTION record_study_event();

CREATE TRIGGER preserve_task_study BEFORE UPDATE OF study_id, version_id ON inference_task
  FOR EACH ROW WHEN (OLD.study_id IS DISTINCT FROM NEW.study_id OR OLD.version_id IS DISTINCT FROM NEW.version_id)
  EXECUTE FUNCTION reject_record_change();


-- The application writes operational data first. Project the same transaction
-- into the constrained tables. Append-only records never use DO UPDATE.
CREATE FUNCTION app_runtime.publish_record() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
    IF TG_OP='DELETE' THEN
        DELETE FROM public.user_role WHERE user_id=OLD.user_id AND role_id=OLD.role_id;
        RETURN OLD;
    END IF;
    IF TG_TABLE_NAME = 'role' THEN
        INSERT INTO public.role
        SELECT v.* FROM app_runtime.publish_role v
        WHERE v.role_id = NEW.role_id
        ON CONFLICT (role_id) DO UPDATE SET
            role_name = excluded.role_name,
            access_level = excluded.access_level,
            permission = excluded.permission;
    ELSIF TG_TABLE_NAME = 'app_user' THEN
        INSERT INTO public.app_user
        SELECT v.* FROM app_runtime.publish_app_user v
        WHERE v.user_id = NEW.user_id
        ON CONFLICT (user_id) DO UPDATE SET
            username = excluded.username,
            email = excluded.email,
            full_name = excluded.full_name,
            department = excluded.department,
            organization = excluded.organization,
            is_active = excluded.is_active;
    ELSIF TG_TABLE_NAME = 'user_role' THEN
        INSERT INTO public.user_role
        SELECT v.* FROM app_runtime.publish_user_role v
        WHERE v.user_id = NEW.user_id AND v.role_id = NEW.role_id
        ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'user_session' THEN
        INSERT INTO public.user_session
        SELECT v.* FROM app_runtime.publish_user_session v
        WHERE v.user_id = NEW.user_id AND v.session_id = NEW.session_id
        ON CONFLICT (user_id, session_id) DO UPDATE SET
            token_hash = excluded.token_hash,
            expires_at = excluded.expires_at,
            last_state = excluded.last_state,
            status = excluded.status;
    ELSIF TG_TABLE_NAME = 'patient' THEN
        INSERT INTO public.patient
        SELECT v.* FROM app_runtime.publish_patient v
        WHERE v.patient_id = NEW.patient_id
        ON CONFLICT (patient_id) DO UPDATE SET
            patient_name = excluded.patient_name,
            gender = excluded.gender,
            dob = excluded.dob,
            citizen_id = excluded.citizen_id,
            phone = excluded.phone,
            email = excluded.email,
            address = excluded.address,
            medical_record_no = excluded.medical_record_no,
            current_status = excluded.current_status,
            allergies = excluded.allergies,
            blood_group = excluded.blood_group;
    ELSIF TG_TABLE_NAME = 'site_source' THEN
        INSERT INTO public.site_source
        SELECT v.* FROM app_runtime.publish_site_source v
        WHERE v.site_id = NEW.site_id
        ON CONFLICT (site_id) DO UPDATE SET
            site_code = excluded.site_code,
            site_name = excluded.site_name,
            site_type = excluded.site_type,
            timezone = excluded.timezone,
            description = excluded.description;
    ELSIF TG_TABLE_NAME = 'scanner' THEN
        INSERT INTO public.scanner
        SELECT v.* FROM app_runtime.publish_scanner v
        WHERE v.scanner_id = NEW.scanner_id
        ON CONFLICT (scanner_id) DO UPDATE SET
            site_id = excluded.site_id,
            vendor = excluded.vendor,
            model_name = excluded.model_name,
            field_strength = excluded.field_strength,
            protocol_config = excluded.protocol_config;
    ELSIF TG_TABLE_NAME = 'study' THEN
        INSERT INTO public.study
        SELECT v.* FROM app_runtime.publish_study v
        WHERE v.study_id = NEW.study_id
        ON CONFLICT (study_id) DO UPDATE SET
            patient_id = excluded.patient_id,
            scanner_id = excluded.scanner_id,
            responsible_user_id = excluded.responsible_user_id,
            accession_no = excluded.accession_no,
            acquired_at = excluded.acquired_at,
            admission_at = excluded.admission_at,
            symptom_onset_time = excluded.symptom_onset_time,
            clinical_diagnosis = excluded.clinical_diagnosis,
            stroke_type = excluded.stroke_type,
            baseline_nihss = excluded.baseline_nihss,
            pre_stroke_mrs = excluded.pre_stroke_mrs,
            ward_bed = excluded.ward_bed,
            ward_room = excluded.ward_room,
            ward_block = excluded.ward_block,
            qc_status = excluded.qc_status,
            qc_details = excluded.qc_details;
        IF TG_OP='UPDATE' AND (OLD.scanner_id IS NULL OR OLD.responsible_user_id IS NULL
                               OR OLD.acquired_at IS NULL OR OLD.qc_status IS NULL) THEN
            INSERT INTO public.series SELECT * FROM app_runtime.publish_series
            WHERE study_id=NEW.study_id ON CONFLICT (series_id) DO NOTHING;
            INSERT INTO public.inference_task SELECT * FROM app_runtime.publish_inference_task
            WHERE study_id=NEW.study_id ON CONFLICT (study_id) DO NOTHING;
            INSERT INTO public.segmentation_mask SELECT * FROM app_runtime.publish_segmentation_mask
            WHERE study_id=NEW.study_id ORDER BY created_at ON CONFLICT (mask_id) DO NOTHING;
            INSERT INTO public.lesion_measurement SELECT v.* FROM app_runtime.publish_lesion_measurement v
            JOIN public.segmentation_mask m USING(mask_id) WHERE m.study_id=NEW.study_id
            ON CONFLICT (mask_id, measurement_no) DO NOTHING;
            INSERT INTO public.quarantine_log SELECT * FROM app_runtime.publish_quarantine_log
            WHERE study_id=NEW.study_id ON CONFLICT (study_id, log_number) DO NOTHING;
            INSERT INTO public.reason(reason_id, study_id, log_number, reason_type)
            SELECT q.quarantine_id, q.study_id, q.log_number, q.reason_code
            FROM app_runtime.quarantine_log q JOIN public.quarantine_log USING(study_id, log_number)
            WHERE q.study_id=NEW.study_id ON CONFLICT (reason_id) DO NOTHING;
            INSERT INTO public.audit_log SELECT * FROM app_runtime.publish_audit_log
            WHERE study_id=NEW.study_id ON CONFLICT (log_id) DO NOTHING;
        END IF;
    ELSIF TG_TABLE_NAME = 'storage_object' THEN
        INSERT INTO public.object_storage
        SELECT v.* FROM app_runtime.publish_object_storage v
        WHERE v.storage_id = NEW.storage_object_id
        ON CONFLICT DO NOTHING;
        INSERT INTO public.series SELECT * FROM app_runtime.publish_series WHERE storage_id=NEW.storage_object_id
        ON CONFLICT (series_id) DO UPDATE SET storage_id=excluded.storage_id
        WHERE series.storage_id IS DISTINCT FROM excluded.storage_id;
    ELSIF TG_TABLE_NAME = 'series' THEN
        INSERT INTO public.series
        SELECT v.* FROM app_runtime.publish_series v
        WHERE v.series_id = NEW.series_id
        ON CONFLICT (series_id) DO UPDATE SET
            study_id = excluded.study_id,
            storage_id = excluded.storage_id,
            series_number = excluded.series_number,
            sequence_type = excluded.sequence_type,
            slice_thickness = excluded.slice_thickness,
            echo_time_te = excluded.echo_time_te,
            repetition_time_tr = excluded.repetition_time_tr,
            pixel_spacing = excluded.pixel_spacing,
            affine_matrix = excluded.affine_matrix;
    ELSIF TG_TABLE_NAME = 'quarantine_log' THEN
        INSERT INTO public.quarantine_log
        SELECT v.* FROM app_runtime.publish_quarantine_log v
        WHERE v.study_id = NEW.study_id AND v.log_number = NEW.log_number
        ON CONFLICT DO NOTHING;
        IF FOUND THEN
            INSERT INTO public.reason(reason_id, study_id, log_number, reason_type)
            VALUES (NEW.quarantine_id, NEW.study_id, NEW.log_number, NEW.reason_code);
        END IF;
        IF TG_OP='UPDATE' AND OLD.resolved_at IS NULL AND NEW.resolved_at IS NOT NULL THEN
            UPDATE public.quarantine_log SET resolved_at=NEW.resolved_at
            WHERE study_id=NEW.study_id AND log_number=NEW.log_number AND resolved_at IS NULL;
        END IF;
    ELSIF TG_TABLE_NAME = 'reason' THEN
        INSERT INTO public.reason
        SELECT v.* FROM app_runtime.publish_reason v
        WHERE v.reason_id = NEW.reason_id
        ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'model' THEN
        INSERT INTO public.model
        SELECT v.* FROM app_runtime.publish_model v
        WHERE v.model_id = NEW.model_id
        ON CONFLICT (model_id) DO UPDATE SET
            model_name = excluded.model_name,
            model_description = excluded.model_description;
    ELSIF TG_TABLE_NAME = 'model_version' THEN
        INSERT INTO public.model_version
        SELECT v.* FROM app_runtime.publish_model_version v
        WHERE v.version_id = NEW.version_id
        ON CONFLICT (version_id) DO UPDATE SET
            model_id = excluded.model_id,
            version_tag = excluded.version_tag,
            architecture = excluded.architecture,
            hyperparameters = excluded.hyperparameters,
            input_modalities = excluded.input_modalities,
            deployment_status = excluded.deployment_status,
            deployed_at = excluded.deployed_at;
    ELSIF TG_TABLE_NAME = 'domain_adaptation_run' THEN
        INSERT INTO public.domain_adaptation_run
        SELECT v.* FROM app_runtime.publish_domain_adaptation_run v
        WHERE v.run_id = NEW.run_id
        ON CONFLICT (run_id) DO UPDATE SET
            source_version_id = excluded.source_version_id,
            target_version_id = excluded.target_version_id,
            method = excluded.method,
            baseline_target_dice = excluded.baseline_target_dice,
            adapted_target_dice = excluded.adapted_target_dice,
            validation_metrics = excluded.validation_metrics,
            adapted_at = excluded.adapted_at;
    ELSIF TG_TABLE_NAME = 'inference_task' THEN
        INSERT INTO public.inference_task
        SELECT v.* FROM app_runtime.publish_inference_task v
        WHERE v.task_id = NEW.task_id
        ON CONFLICT (task_id) DO UPDATE SET
            study_id = excluded.study_id,
            triggered_by = excluded.triggered_by,
            execution_status = excluded.execution_status,
            execution_queue = excluded.execution_queue,
            started_at = excluded.started_at,
            completed_at = excluded.completed_at,
            error_message = excluded.error_message;
        -- Keep a single logical task per study. Repeated attempts using its
        -- pinned model advance that task. Other model runs stay operational.
        IF NOT FOUND THEN
            UPDATE public.inference_task SET execution_status=coalesce(NEW.execution_status, NEW.status),
                execution_queue=NEW.execution_queue, started_at=NEW.started_at,
                completed_at=CASE WHEN NEW.started_at IS NOT NULL THEN NEW.completed_at END,
                error_message=NEW.error_message, triggered_by=NEW.triggered_by::text
            WHERE study_id=NEW.study_id AND version_id=NEW.version_id
              AND NOT EXISTS (SELECT FROM app_runtime.inference_task t WHERE t.study_id=NEW.study_id
                              AND (t.created_at,t.task_id)>(NEW.created_at,NEW.task_id));
        END IF;
    ELSIF TG_TABLE_NAME = 'segmentation_mask' THEN
        INSERT INTO public.segmentation_mask
        SELECT v.* FROM app_runtime.publish_segmentation_mask v
        WHERE v.mask_id = NEW.mask_id
        ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'lesion_measurement' THEN
        INSERT INTO public.lesion_measurement
        SELECT v.* FROM app_runtime.publish_lesion_measurement v
        WHERE v.mask_id = NEW.mask_id AND v.measurement_no = NEW.measurement_no
        ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'clinical_feedback' THEN
        INSERT INTO public.clinical_feedback
        SELECT v.* FROM app_runtime.publish_clinical_feedback v
        WHERE v.feedback_id = NEW.feedback_id
        ON CONFLICT (feedback_id) DO UPDATE SET
            user_id = excluded.user_id,
            mask_id = excluded.mask_id,
            mask_dice_delta = excluded.mask_dice_delta,
            comments = excluded.comments,
            treatment_decision = excluded.treatment_decision,
            created_at = excluded.created_at;
    ELSIF TG_TABLE_NAME = 'diagnostic_suggestion' THEN
        INSERT INTO public.diagnostic_suggestion
        SELECT v.* FROM app_runtime.publish_diagnostic_suggestion v
        WHERE v.suggestion_id = NEW.suggestion_id
        ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'report' THEN
        INSERT INTO public.report
        SELECT v.* FROM app_runtime.publish_report v
        WHERE v.report_id = NEW.report_id
        ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'consultation_session' THEN
        INSERT INTO public.consultation_session
        SELECT v.* FROM app_runtime.publish_consultation_session v
        WHERE v.consultation_id = NEW.consultation_id
        ON CONFLICT DO NOTHING;
        INSERT INTO public.consultation_member SELECT * FROM app_runtime.publish_consultation_member
        WHERE consultation_id=NEW.consultation_id ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'consultation_member' THEN
        INSERT INTO public.consultation_member
        SELECT v.* FROM app_runtime.publish_consultation_member v
        WHERE v.consultation_id = NEW.consultation_id AND v.member_id = NEW.member_id
        ON CONFLICT (consultation_id, member_id) DO UPDATE SET
            user_id = excluded.user_id,
            role_in_session = excluded.role_in_session,
            comments = excluded.comments,
            submitted_at = excluded.submitted_at,
            digital_signature = excluded.digital_signature,
            signed_at = excluded.signed_at;
    ELSIF TG_TABLE_NAME = 'consultation_minutes' THEN
        INSERT INTO public.consultation_minutes
        SELECT v.* FROM app_runtime.publish_consultation_minutes v
        WHERE v.minutes_id = NEW.minutes_id
        ON CONFLICT DO NOTHING;
    ELSIF TG_TABLE_NAME = 'audit_log' THEN
        INSERT INTO public.audit_log
        SELECT v.* FROM app_runtime.publish_audit_log v
        WHERE v.log_id = NEW.log_id
        ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.role
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.app_user
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE OR DELETE ON app_runtime.user_role
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.user_session
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.patient
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.site_source
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.scanner
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.study
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.storage_object
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.series
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.quarantine_log
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.reason
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.model
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.model_version
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.domain_adaptation_run
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.inference_task
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.segmentation_mask
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.lesion_measurement
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.clinical_feedback
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.diagnostic_suggestion
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.report
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.consultation_session
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.consultation_member
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.consultation_minutes
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();
CREATE TRIGGER publish_record AFTER INSERT OR UPDATE ON app_runtime.audit_log
    FOR EACH ROW EXECUTE FUNCTION app_runtime.publish_record();

COMMIT;
