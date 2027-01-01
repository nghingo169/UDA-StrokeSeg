-- UDA-StrokeSeg | PostgreSQL 16+ | Run in an empty schema
-- Source: diagrams/logical/ch05-logical-overview.dbml
BEGIN;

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

COMMENT ON TABLE "role" IS 'Role. Define a named access level. Staff PII and access controls.';

COMMENT ON COLUMN "role"."role_id" IS 'RoleID';

COMMENT ON COLUMN "role"."role_name" IS 'RoleName';

COMMENT ON COLUMN "role"."access_level" IS 'AccessLevel, nonnegative rank';

COMMENT ON COLUMN "role"."permission" IS 'Permission, a single attribute of Role';

COMMENT ON TABLE "app_user" IS 'User. Identify staff accounts. Staff PII and access controls.';

COMMENT ON COLUMN "app_user"."user_id" IS 'UserID, staff PII';

COMMENT ON COLUMN "app_user"."username" IS 'Username, normalized login';

COMMENT ON COLUMN "app_user"."email" IS 'Email, staff PII';

COMMENT ON COLUMN "app_user"."full_name" IS 'FullName, staff PII';

COMMENT ON COLUMN "app_user"."department" IS 'Department';

COMMENT ON COLUMN "app_user"."organization" IS 'Organization';

COMMENT ON COLUMN "app_user"."is_active" IS 'IsActive, enable explicitly';

COMMENT ON TABLE "user_role" IS 'Belongs_to. Resolve account and role membership. Staff PII and access controls.';

COMMENT ON COLUMN "user_role"."user_id" IS 'User assigned';

COMMENT ON COLUMN "user_role"."role_id" IS 'Role granted';

COMMENT ON TABLE "user_session" IS 'UserSession. Track an account session. Staff PII and access controls.';

COMMENT ON COLUMN "user_session"."user_id" IS 'Has_session owner';

COMMENT ON COLUMN "user_session"."session_id" IS 'SessionID, local discriminator';

COMMENT ON COLUMN "user_session"."token_hash" IS 'TokenHash, sensitive digest only';

COMMENT ON COLUMN "user_session"."expires_at" IS 'ExpiresAt';

COMMENT ON COLUMN "user_session"."last_state" IS 'LastState, previous state';

COMMENT ON COLUMN "user_session"."status" IS 'Status, current state';

COMMENT ON TABLE "patient" IS 'Patient. Maintain patient demographics. Protect patient-linked PHI. Age is derived from DOB.';

COMMENT ON COLUMN "patient"."patient_id" IS 'PatientID, internal identity';

COMMENT ON COLUMN "patient"."patient_name" IS 'PatientName, direct identifier';

COMMENT ON COLUMN "patient"."gender" IS 'Gender, source value';

COMMENT ON COLUMN "patient"."dob" IS 'DOB, input to age';

COMMENT ON COLUMN "patient"."citizen_id" IS 'CitizenID, restricted identifier';

COMMENT ON COLUMN "patient"."phone" IS 'ContactInformation.Phone';

COMMENT ON COLUMN "patient"."email" IS 'ContactInformation.Email';

COMMENT ON COLUMN "patient"."address" IS 'Address, direct identifier';

COMMENT ON COLUMN "patient"."medical_record_no" IS 'MedicalRecordNo, issuer scope unresolved';

COMMENT ON COLUMN "patient"."current_status" IS 'CurrentStatus';

COMMENT ON COLUMN "patient"."allergies" IS 'Allergies, source narrative';

COMMENT ON COLUMN "patient"."blood_group" IS 'BloodGroup';

COMMENT ON TABLE "site_source" IS 'SiteSource. Identify an acquisition center. Protect patient-linked PHI.';

COMMENT ON COLUMN "site_source"."site_id" IS 'SiteID';

COMMENT ON COLUMN "site_source"."site_code" IS 'SiteCode';

COMMENT ON COLUMN "site_source"."site_name" IS 'SiteName';

COMMENT ON COLUMN "site_source"."site_type" IS 'SiteType';

COMMENT ON COLUMN "site_source"."timezone" IS 'Timezone, named zone for local dates';

COMMENT ON COLUMN "site_source"."description" IS 'Description';

COMMENT ON TABLE "scanner" IS 'Scanner. Record equipment and protocol. Protect patient-linked PHI.';

COMMENT ON COLUMN "scanner"."scanner_id" IS 'ScannerID';

COMMENT ON COLUMN "scanner"."site_id" IS 'Has, installation site';

COMMENT ON COLUMN "scanner"."vendor" IS 'Vendor';

COMMENT ON COLUMN "scanner"."model_name" IS 'ModelName, scanner hardware';

COMMENT ON COLUMN "scanner"."field_strength" IS 'FieldStrength in T';

COMMENT ON COLUMN "scanner"."protocol_config" IS 'ProtocolConfig, structured settings';

COMMENT ON TABLE "study" IS 'Study. Anchor the examination and clinical context. Protect patient-linked PHI. TimeFromOnset_Hours is derived at acquisition.';

COMMENT ON COLUMN "study"."study_id" IS 'StudyID';

COMMENT ON COLUMN "study"."patient_id" IS 'Undergoes';

COMMENT ON COLUMN "study"."scanner_id" IS 'Acquires';

COMMENT ON COLUMN "study"."responsible_user_id" IS 'Responsible_for, assigned reviewer';

COMMENT ON COLUMN "study"."accession_no" IS 'AccessionNo, source identifier';

COMMENT ON COLUMN "study"."acquired_at" IS 'AcquiredAt, examination instant';

COMMENT ON COLUMN "study"."admission_at" IS 'AdmissionAt';

COMMENT ON COLUMN "study"."symptom_onset_time" IS 'SymptomOnsetTime, unknown allowed';

COMMENT ON COLUMN "study"."clinical_diagnosis" IS 'ClinicalDiagnosis';

COMMENT ON COLUMN "study"."stroke_type" IS 'StrokeType';

COMMENT ON COLUMN "study"."baseline_nihss" IS 'BaselineNIHSS';

COMMENT ON COLUMN "study"."pre_stroke_mrs" IS 'PreStroke_mRS';

COMMENT ON COLUMN "study"."ward_bed" IS 'WardLocation.Bed';

COMMENT ON COLUMN "study"."ward_room" IS 'WardLocation.Room';

COMMENT ON COLUMN "study"."ward_block" IS 'WardLocation.Block';

COMMENT ON COLUMN "study"."qc_status" IS 'QCStatus, current assessment';

COMMENT ON COLUMN "study"."qc_details" IS 'QCDetails, current findings';

COMMENT ON TABLE "object_storage" IS 'ObjectStorage. Locate one immutable artifact or bundle. Protect patient-linked PHI.';

COMMENT ON COLUMN "object_storage"."storage_id" IS 'StorageID';

COMMENT ON COLUMN "object_storage"."file_url" IS 'FileURL, stable version-specific URI without credentials';

COMMENT ON COLUMN "object_storage"."location" IS 'Location, storage namespace';

COMMENT ON COLUMN "object_storage"."file_type" IS 'FileType, format';

COMMENT ON COLUMN "object_storage"."file_size" IS 'FileSize in bytes';

COMMENT ON COLUMN "object_storage"."checksum" IS 'Checksum, algorithm and digest';

COMMENT ON COLUMN "object_storage"."voxel_spacing" IS 'VoxelSpacing in mm for volumes';

COMMENT ON TABLE "series" IS 'Series. Describe MRI sequence and geometry. Protect patient-linked PHI.';

COMMENT ON COLUMN "series"."series_id" IS 'SeriesID';

COMMENT ON COLUMN "series"."study_id" IS 'Contains';

COMMENT ON COLUMN "series"."storage_id" IS 'Stored_in, shared container allowed';

COMMENT ON COLUMN "series"."series_number" IS 'SeriesNumber, source order';

COMMENT ON COLUMN "series"."sequence_type" IS 'SequenceType';

COMMENT ON COLUMN "series"."slice_thickness" IS 'SliceThickness in mm';

COMMENT ON COLUMN "series"."echo_time_te" IS 'EchoTime_TE in ms';

COMMENT ON COLUMN "series"."repetition_time_tr" IS 'RepetitionTime_TR in ms';

COMMENT ON COLUMN "series"."pixel_spacing" IS 'PixelSpacing, numeric pair in mm';

COMMENT ON COLUMN "series"."affine_matrix" IS 'AffineMatrix, numeric transform';

COMMENT ON TABLE "quarantine_log" IS 'QuarantineLog. Record a quarantine event. Protect patient-linked PHI.';

COMMENT ON COLUMN "quarantine_log"."study_id" IS 'Logged_in owner';

COMMENT ON COLUMN "quarantine_log"."log_number" IS 'LogNumber, study-local sequence';

COMMENT ON COLUMN "quarantine_log"."qc_details" IS 'QCDetails, frozen failure evidence';

COMMENT ON COLUMN "quarantine_log"."quarantine_at" IS 'QuarantineAt, original hold time';

COMMENT ON COLUMN "quarantine_log"."resolved_at" IS 'ResolvedAt, set once at closure';

COMMENT ON TABLE "reason" IS 'Reason. Classify a quarantine event. Protect patient-linked PHI.';

COMMENT ON COLUMN "reason"."reason_id" IS 'ReasonID';

COMMENT ON COLUMN "reason"."study_id" IS 'Has, part 1 of log reference';

COMMENT ON COLUMN "reason"."log_number" IS 'Has, part 2 of log reference';

COMMENT ON COLUMN "reason"."reason_type" IS 'Type, recorded reason';

COMMENT ON TABLE "model" IS 'Model. Group versions of an AI model. Protect study links.';

COMMENT ON COLUMN "model"."model_id" IS 'ModelID';

COMMENT ON COLUMN "model"."model_name" IS 'ModelName';

COMMENT ON COLUMN "model"."model_description" IS 'ModelDescription';

COMMENT ON TABLE "model_version" IS 'ModelVersion. Pin a model configuration. Protect study links.';

COMMENT ON COLUMN "model_version"."version_id" IS 'VersionID';

COMMENT ON COLUMN "model_version"."model_id" IS 'Has_version';

COMMENT ON COLUMN "model_version"."version_tag" IS 'VersionTag, unique within model';

COMMENT ON COLUMN "model_version"."architecture" IS 'Architecture';

COMMENT ON COLUMN "model_version"."hyperparameters" IS 'Hyperparameters, frozen configuration';

COMMENT ON COLUMN "model_version"."input_modalities" IS 'InputModalities, ordered modality codes';

COMMENT ON COLUMN "model_version"."deployment_status" IS 'DeploymentStatus';

COMMENT ON COLUMN "model_version"."deployed_at" IS 'DeployedAt';

COMMENT ON TABLE "domain_adaptation_run" IS 'DomainAdaptationRun. Trace source and target model performance. Protect study links.';

COMMENT ON COLUMN "domain_adaptation_run"."run_id" IS 'RunID';

COMMENT ON COLUMN "domain_adaptation_run"."source_version_id" IS 'Is_source_for, reusable input';

COMMENT ON COLUMN "domain_adaptation_run"."target_version_id" IS 'Is_target_for, unique if assigned';

COMMENT ON COLUMN "domain_adaptation_run"."method" IS 'Method';

COMMENT ON COLUMN "domain_adaptation_run"."baseline_target_dice" IS 'BaselineTargetDice, fraction';

COMMENT ON COLUMN "domain_adaptation_run"."adapted_target_dice" IS 'AdaptedTargetDice, fraction';

COMMENT ON COLUMN "domain_adaptation_run"."validation_metrics" IS 'ValidationMetrics, additional results';

COMMENT ON COLUMN "domain_adaptation_run"."adapted_at" IS 'AdaptedAt';

COMMENT ON TABLE "inference_task" IS 'InferenceTask. Record the study inference job. Protect study links.';

COMMENT ON COLUMN "inference_task"."task_id" IS 'TaskID';

COMMENT ON COLUMN "inference_task"."study_id" IS 'Runs_on, unique per study';

COMMENT ON COLUMN "inference_task"."version_id" IS 'Is_used_for';

COMMENT ON COLUMN "inference_task"."triggered_by" IS 'TriggeredBy, source label for a person or service';

COMMENT ON COLUMN "inference_task"."execution_status" IS 'ExecutionStatus';

COMMENT ON COLUMN "inference_task"."execution_queue" IS 'ExecutionQueue';

COMMENT ON COLUMN "inference_task"."started_at" IS 'ExecutionTime.StartedAt';

COMMENT ON COLUMN "inference_task"."completed_at" IS 'ExecutionTime.CompletedAt';

COMMENT ON COLUMN "inference_task"."error_message" IS 'ErrorMessage, redact PHI and secrets';

COMMENT ON TABLE "segmentation_mask" IS 'SegmentationMask. Preserve one segmentation revision. Study-linked PHI.';

COMMENT ON COLUMN "segmentation_mask"."mask_id" IS 'MaskID, unique per revision';

COMMENT ON COLUMN "segmentation_mask"."study_id" IS 'Belongs_to, examination';

COMMENT ON COLUMN "segmentation_mask"."task_id" IS 'Produced_by, optional for manual origin';

COMMENT ON COLUMN "segmentation_mask"."parent_mask_id" IS 'Revises, null for a root';

COMMENT ON COLUMN "segmentation_mask"."mask_type" IS 'MaskType, origin or representation';

COMMENT ON COLUMN "segmentation_mask"."approval_status" IS 'ApprovalStatus at creation of this revision';

COMMENT ON COLUMN "segmentation_mask"."dice_score" IS 'DiceScore, fraction when evaluated';

COMMENT ON COLUMN "segmentation_mask"."created_at" IS 'CreatedAt';

COMMENT ON TABLE "lesion_measurement" IS 'LesionMeasurement. Quantify a specific mask. Study-linked PHI.';

COMMENT ON COLUMN "lesion_measurement"."mask_id" IS 'Measured_from owner';

COMMENT ON COLUMN "lesion_measurement"."measurement_no" IS 'MeasurementNo, local ordinal';

COMMENT ON COLUMN "lesion_measurement"."lesion_volume" IS 'LesionVolume in mL, zero allowed';

COMMENT ON COLUMN "lesion_measurement"."diameter" IS 'Diameter in mm';

COMMENT ON COLUMN "lesion_measurement"."surface_area" IS 'SurfaceArea in square mm';

COMMENT ON COLUMN "lesion_measurement"."cluster_count" IS 'ClusterCount';

COMMENT ON COLUMN "lesion_measurement"."severity_grade" IS 'SeverityGrade';

COMMENT ON COLUMN "lesion_measurement"."vascular_territory" IS 'VascularTerritory';

COMMENT ON COLUMN "lesion_measurement"."position" IS 'Position, source localization';

COMMENT ON COLUMN "lesion_measurement"."laterality" IS 'Laterality';

COMMENT ON TABLE "clinical_feedback" IS 'ClinicalFeedback. Capture a clinician’s assessment. Study-linked PHI.';

COMMENT ON COLUMN "clinical_feedback"."feedback_id" IS 'FeedbackID, confirmed in the enlarged detail';

COMMENT ON COLUMN "clinical_feedback"."user_id" IS 'Given_by, author';

COMMENT ON COLUMN "clinical_feedback"."mask_id" IS 'About_mask, reviewed revision';

COMMENT ON COLUMN "clinical_feedback"."mask_dice_delta" IS 'MaskDiceDelta, signed difference';

COMMENT ON COLUMN "clinical_feedback"."comments" IS 'Comments, clinical narrative';

COMMENT ON COLUMN "clinical_feedback"."treatment_decision" IS 'TreatmentDecision';

COMMENT ON COLUMN "clinical_feedback"."created_at" IS 'CreatedAt';

COMMENT ON TABLE "diagnostic_suggestion" IS 'DiagnosticSuggestion. Preserve generated text and its evidence. Study-linked PHI.';

COMMENT ON COLUMN "diagnostic_suggestion"."suggestion_id" IS 'SuggestionID';

COMMENT ON COLUMN "diagnostic_suggestion"."mask_id" IS 'Has_suggestion and Derived_from, part 1';

COMMENT ON COLUMN "diagnostic_suggestion"."measurement_no" IS 'Derived_from, part 2';

COMMENT ON COLUMN "diagnostic_suggestion"."suggested_text" IS 'SuggestedText, generated draft';

COMMENT ON COLUMN "diagnostic_suggestion"."generated_at" IS 'GeneratedAt';

COMMENT ON TABLE "report" IS 'Report. Identify a report and its approved evidence. Clinical PHI and staff PII.';

COMMENT ON COLUMN "report"."report_id" IS 'ReportID, stable document';

COMMENT ON COLUMN "report"."study_id" IS 'Reports, examination';

COMMENT ON COLUMN "report"."approved_mask_id" IS 'Approves, one report per approved revision';

COMMENT ON COLUMN "report"."report_version" IS 'ReportVersion, version supplied for this signed document';

COMMENT ON COLUMN "report"."suggestion_id" IS 'Based_on, optional for manual text';

COMMENT ON COLUMN "report"."signed_by" IS 'SignedBy and Signed_by, signer';

COMMENT ON COLUMN "report"."generated_at" IS 'GeneratedAt';

COMMENT ON COLUMN "report"."signed_at" IS 'SignedAt, signature time';

COMMENT ON COLUMN "report"."first_suggested_text" IS 'FirstSuggestedText, first draft shown to the reviewer before edits';

COMMENT ON COLUMN "report"."final_text" IS 'FinalText, signed content';

COMMENT ON COLUMN "report"."implicit_evaluation" IS 'ImplicitEvaluation, evaluation snapshot';

COMMENT ON COLUMN "report"."implicit_action_type" IS 'ImplicitActionType';

COMMENT ON COLUMN "report"."edit_class" IS 'EditClass';

COMMENT ON COLUMN "report"."text_edit_ratio" IS 'TextEditRatio, retain calculation convention';

COMMENT ON TABLE "consultation_session" IS 'ConsultationSession. Identify a study discussion. Clinical PHI and staff PII.';

COMMENT ON COLUMN "consultation_session"."consultation_id" IS 'ConsultationID';

COMMENT ON COLUMN "consultation_session"."study_id" IS 'For_study';

COMMENT ON COLUMN "consultation_session"."trigger_reason" IS 'TriggerReason, opening rationale';

COMMENT ON COLUMN "consultation_session"."status" IS 'Status of the session';

COMMENT ON COLUMN "consultation_session"."consensus_mask_id" IS 'Consensus, selected mask';

COMMENT ON COLUMN "consultation_session"."consensus_notes" IS 'ConsensusNotes';

COMMENT ON COLUMN "consultation_session"."finalized_at" IS 'FinalizedAt, set upon finalization';

COMMENT ON TABLE "consultation_member" IS 'ConsultationMember. Resolve clinician participation and opinion. Clinical PHI and staff PII.';

COMMENT ON COLUMN "consultation_member"."consultation_id" IS 'Member_of owner';

COMMENT ON COLUMN "consultation_member"."member_id" IS 'MemberID, local discriminator';

COMMENT ON COLUMN "consultation_member"."user_id" IS 'Participates_in, clinician';

COMMENT ON COLUMN "consultation_member"."role_in_session" IS 'RoleInSession, distinct from access role';

COMMENT ON COLUMN "consultation_member"."comments" IS 'Comments, member opinion';

COMMENT ON COLUMN "consultation_member"."submitted_at" IS 'SubmittedAt';

COMMENT ON COLUMN "consultation_member"."digital_signature" IS 'DigitalSignature, protected signature bytes';

COMMENT ON COLUMN "consultation_member"."signed_at" IS 'SignedAt, paired with signature';

COMMENT ON TABLE "consultation_minutes" IS 'ConsultationMinutes. Archive one minutes version. Clinical PHI and staff PII.';

COMMENT ON COLUMN "consultation_minutes"."minutes_id" IS 'MinutesID, distinct for each version';

COMMENT ON COLUMN "consultation_minutes"."consultation_id" IS 'Has, owning consultation';

COMMENT ON COLUMN "consultation_minutes"."mode" IS 'Mode';

COMMENT ON COLUMN "consultation_minutes"."scheduled_at" IS 'ScheduledAt';

COMMENT ON COLUMN "consultation_minutes"."location" IS 'Location, room or protected meeting reference';

COMMENT ON COLUMN "consultation_minutes"."consultation_scope" IS 'ConsultationScope';

COMMENT ON COLUMN "consultation_minutes"."discussion_summary" IS 'DiscussionSummary, required on issue';

COMMENT ON COLUMN "consultation_minutes"."treatment_plan" IS 'TreatmentPlan';

COMMENT ON TABLE "audit_log" IS 'AuditLog. Record immutable study events. Restricted PHI and PII.';

COMMENT ON COLUMN "audit_log"."log_id" IS 'LogID';

COMMENT ON COLUMN "audit_log"."study_id" IS 'Logs, study context';

COMMENT ON COLUMN "audit_log"."action" IS 'Action';

COMMENT ON COLUMN "audit_log"."timestamp" IS 'Timestamp, event instant';

COMMENT ON COLUMN "audit_log"."device" IS 'Device, potentially identifying';

COMMENT ON COLUMN "audit_log"."ip" IS 'IP, network PII';

COMMENT ON COLUMN "audit_log"."payload_snapshot" IS 'PayloadSnapshot, restricted and redacted';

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

CREATE VIEW study_timing AS
SELECT s.study_id,
       CASE WHEN p.dob <= (s.acquired_at AT TIME ZONE site.timezone)::date
            THEN extract(year FROM age((s.acquired_at AT TIME ZONE site.timezone)::date::timestamp, p.dob::timestamp))::integer END AS age,
       CASE WHEN s.symptom_onset_time <= s.acquired_at
            THEN extract(epoch FROM (s.acquired_at - s.symptom_onset_time)) / 3600 END AS time_from_onset_hours
FROM study s JOIN patient p USING (patient_id)
JOIN scanner sc USING (scanner_id) JOIN site_source site USING (site_id);

CREATE FUNCTION reject_record_change() RETURNS trigger LANGUAGE plpgsql AS $$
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

CREATE FUNCTION validate_evidence() RETURNS trigger LANGUAGE plpgsql AS $$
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

CREATE FUNCTION record_study_event() RETURNS trigger LANGUAGE plpgsql AS $$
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

COMMIT;

-- DDL conversion notes
-- All 34 FKs are immediate with RESTRICT. Only the mask parent link is recursive.
-- The study_timing view computes two derived attributes. No additional tables.
-- PostgreSQL adds write guards, audit events and an open-hold partial index.
-- Enforce approval status, member freeze, adaptation cycles and end-user attribution in the application.
-- Restrict owner privileges, including TRUNCATE on consultation_member, outside the application.
