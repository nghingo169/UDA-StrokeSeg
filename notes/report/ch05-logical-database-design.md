# UDA-StrokeSeg logical database design

## Master logical summary table

The [conceptual ERD](assets/diagrams/ch05-erd.png) defines 24 entities, including `Reason`. The design below maps them to 25 tables across six clusters. Each row links to its column dictionary. Counts include stored columns only. A composite FK counts once. See the [diagram index](#diagram-index) for all seven figures and the [PostgreSQL schema](../../sql/ch05-schema-full.sql) for executable DDL.

| Table name | Category / cluster | Source ERD entity / relationship | Kind | PK | Key FKs (count/list) | Approx. cols | Core responsibility |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [`role`](#role) | Identity, auth and access | `Role` | strong | `role_id` | 0 | 4 | Define a named access level |
| [`app_user`](#app_user) | Identity, auth and access | `User` | strong | `user_id` | 0 | 7 | Identify staff accounts |
| [`user_role`](#user_role) | Identity, auth and access | `Belongs_to` | junction | `user_id`, `role_id` | 2 · `user_id`, `role_id` | 2 | Resolve account and role membership |
| [`user_session`](#user_session) | Identity, auth and access | `UserSession` | weak | `user_id`, `session_id` | 1 · `user_id` | 6 | Track an account session |
| [`patient`](#patient) | Clinical and imaging acquisition | `Patient` | strong | `patient_id` | 0 | 12 | Maintain patient demographics |
| [`site_source`](#site_source) | Clinical and imaging acquisition | `SiteSource` | strong | `site_id` | 0 | 6 | Identify an acquisition center |
| [`scanner`](#scanner) | Clinical and imaging acquisition | `Scanner` | strong | `scanner_id` | 1 · `site_id` | 6 | Record equipment and protocol |
| [`study`](#study) | Clinical and imaging acquisition | `Study` | strong | `study_id` | 3 · `patient_id`, `scanner_id`, `responsible_user_id` | 17 | Anchor the examination and clinical context |
| [`series`](#series) | Clinical and imaging acquisition | `Series` | strong | `series_id` | 2 · `study_id`, `storage_id` | 10 | Describe MRI sequence and geometry |
| [`object_storage`](#object_storage) | Clinical and imaging acquisition | `ObjectStorage` | strong | `storage_id` | 0 | 7 | Locate one immutable artifact or bundle |
| [`quarantine_log`](#quarantine_log) | Clinical and imaging acquisition | `QuarantineLog` | weak | `study_id`, `log_number` | 1 · `study_id` | 5 | Record a quarantine event |
| [`reason`](#reason) | Clinical and imaging acquisition | `Reason` | strong | `reason_id` | 1 · (`study_id`, `log_number`) | 4 | Classify a quarantine event |
| [`model`](#model) | AI and domain adaptation | `Model` | strong | `model_id` | 0 | 3 | Group versions of an AI model |
| [`model_version`](#model_version) | AI and domain adaptation | `ModelVersion` | strong | `version_id` | 1 · `model_id` | 8 | Pin a model configuration |
| [`domain_adaptation_run`](#domain_adaptation_run) | AI and domain adaptation | `DomainAdaptationRun` | strong | `run_id` | 2 · `source_version_id`, `target_version_id` | 8 | Trace source and target model performance |
| [`inference_task`](#inference_task) | AI and domain adaptation | `InferenceTask` | strong | `task_id` | 2 · `study_id`, `version_id` | 9 | Record the study inference job |
| [`segmentation_mask`](#segmentation_mask) | Segmentation, feedback and quantification | `SegmentationMask` | strong | `mask_id` | 3 · `study_id`, `task_id`, `parent_mask_id` | 8 | Preserve one segmentation revision |
| [`lesion_measurement`](#lesion_measurement) | Segmentation, feedback and quantification | `LesionMeasurement` | weak | `mask_id`, `measurement_no` | 1 · `mask_id` | 10 | Quantify a specific mask |
| [`clinical_feedback`](#clinical_feedback) | Segmentation, feedback and quantification | `ClinicalFeedback` | strong | `feedback_id` | 2 · `user_id`, `mask_id` | 7 | Capture a clinician’s assessment |
| [`diagnostic_suggestion`](#diagnostic_suggestion) | Segmentation, feedback and quantification | `DiagnosticSuggestion` | strong | `suggestion_id` | 2 · `mask_id`, (`mask_id`, `measurement_no`) | 5 | Preserve generated text and its evidence |
| [`report`](#report) | Reporting and multidisciplinary consultation | `Report` | strong | `report_id` | 4 · `study_id`, `approved_mask_id`, `suggestion_id`, `signed_by` | 14 | Identify a report and its approved evidence |
| [`consultation_session`](#consultation_session) | Reporting and multidisciplinary consultation | `ConsultationSession` | strong | `consultation_id` | 2 · `study_id`, `consensus_mask_id` | 7 | Identify a study discussion |
| [`consultation_member`](#consultation_member) | Reporting and multidisciplinary consultation | `ConsultationMember` | weak | `consultation_id`, `member_id` | 2 · `consultation_id`, `user_id` | 8 | Resolve clinician participation and opinion |
| [`consultation_minutes`](#consultation_minutes) | Reporting and multidisciplinary consultation | `ConsultationMinutes` | strong | `minutes_id` | 1 · `consultation_id` | 8 | Archive one minutes version |
| [`audit_log`](#audit_log) | Governance and observability | `AuditLog` | audit | `log_id` | 1 · `study_id` | 7 | Record immutable study events |

## Category-specific logical tables

Independent UUID identifiers default to `gen_random_uuid()`. Supply inherited UUIDs explicitly. Arrays map to `numeric[]` for spacing, `numeric[][]` for affine matrices and `text[]` for modalities. Types, lengths, units, optionality where unspecified, and checks are proposed implementation choices. Each row names a stored attribute, a relationship or an addition. PK components form one key. Matching UQ1 labels within a table form one unique constraint. A standalone UQ applies to one column. CK denotes a check, including transaction checks for rules spanning rows. JSONB means structured JSON and TIMESTAMPTZ means an absolute instant.

Treat all patient-linked keys, dates, images, results, consultation content and logs as protected health information (PHI). Staff identifiers and contact data are personally identifiable information (PII). These classifications follow the data into snapshots and exports.

### Identity, auth and access

An account can hold several roles. Each role stores one permission value, and each session belongs to one account.  
Availability at a given instant uses active accounts with the required role, excluding approved leave covering that instant. There is no live hospital shift feed.

#### `role`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `role_id` | `UUID` | `NOT NULL, PK` | RoleID |
| `role_name` | `VARCHAR(80)` | `NOT NULL, UQ` | RoleName |
| `access_level` | `INTEGER` | `NOT NULL, CK >= 0` | AccessLevel, nonnegative rank |
| `permission` | `VARCHAR(100)` | `NOT NULL` | Permission, a single attribute of Role |

#### `app_user`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `NOT NULL, PK` | UserID, staff PII |
| `username` | `VARCHAR(128)` | `NOT NULL, UQ` | Username, normalized login |
| `email` | `VARCHAR(254)` | `NULL` | Email, staff PII |
| `full_name` | `VARCHAR(200)` | `NOT NULL` | FullName, staff PII |
| `department` | `VARCHAR(120)` | `NULL` | Department |
| `organization` | `VARCHAR(180)` | `NULL` | Organization |
| `is_active` | `BOOLEAN` | `NOT NULL, DEFAULT false` | IsActive, enable explicitly |

#### `user_role`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `NOT NULL, PK, FK -> app_user.user_id` | User assigned |
| `role_id` | `UUID` | `NOT NULL, PK, FK -> role.role_id` | Role granted |

#### `user_session`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `user_id` | `UUID` | `NOT NULL, PK, FK -> app_user.user_id` | Has_session owner |
| `session_id` | `UUID` | `NOT NULL, PK` | SessionID, local discriminator |
| `token_hash` | `VARCHAR(256)` | `NOT NULL, UQ` | TokenHash, sensitive digest only |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | ExpiresAt |
| `last_state` | `VARCHAR(64)` | `NULL` | LastState, previous state |
| `status` | `VARCHAR(32)` | `NOT NULL` | Status, current state |

### Clinical and imaging acquisition

A study joins a patient to a scanner and therefore to one site. Each series references a storage record.  
The database stores locators and integrity metadata. MRI volumes and mask bytes remain in versioned object storage.

#### `patient`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `patient_id` | `UUID` | `NOT NULL, PK` | PatientID, internal identity |
| `patient_name` | `VARCHAR(200)` | `NULL` | PatientName, direct identifier |
| `gender` | `VARCHAR(32)` | `NULL` | Gender, source value |
| `dob` | `DATE` | `NULL` | DOB, input to age |
| `citizen_id` | `VARCHAR(64)` | `NULL` | CitizenID, restricted identifier |
| `phone` | `VARCHAR(32)` | `NULL` | ContactInformation.Phone |
| `email` | `VARCHAR(254)` | `NULL` | ContactInformation.Email |
| `address` | `TEXT` | `NULL` | Address, direct identifier |
| `medical_record_no` | `VARCHAR(80)` | `NULL` | MedicalRecordNo, issuer scope unresolved |
| `current_status` | `VARCHAR(64)` | `NULL` | CurrentStatus |
| `allergies` | `TEXT` | `NULL` | Allergies, source narrative |
| `blood_group` | `VARCHAR(16)` | `NULL` | BloodGroup |

#### `site_source`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `site_id` | `UUID` | `NOT NULL, PK` | SiteID |
| `site_code` | `VARCHAR(64)` | `NOT NULL, UQ` | SiteCode |
| `site_name` | `VARCHAR(180)` | `NOT NULL` | SiteName |
| `site_type` | `VARCHAR(64)` | `NULL` | SiteType |
| `timezone` | `VARCHAR(80)` | `NOT NULL` | Timezone, named zone for local dates |
| `description` | `TEXT` | `NULL` | Description |

#### `scanner`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `scanner_id` | `UUID` | `NOT NULL, PK` | ScannerID |
| `site_id` | `UUID` | `NOT NULL, FK -> site_source.site_id` | Has, installation site |
| `vendor` | `VARCHAR(120)` | `NULL` | Vendor |
| `model_name` | `VARCHAR(120)` | `NULL` | ModelName, scanner hardware |
| `field_strength` | `NUMERIC(6,3)` | `NULL, CK positive` | FieldStrength in T |
| `protocol_config` | `JSONB` | `NULL` | ProtocolConfig, structured settings |

#### `study`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `study_id` | `UUID` | `NOT NULL, PK` | StudyID |
| `patient_id` | `UUID` | `NOT NULL, FK -> patient.patient_id` | Undergoes |
| `scanner_id` | `UUID` | `NOT NULL, FK -> scanner.scanner_id` | Acquires |
| `responsible_user_id` | `UUID` | `NOT NULL, FK -> app_user.user_id` | Responsible_for, assigned reviewer |
| `accession_no` | `VARCHAR(80)` | `NOT NULL` | AccessionNo, source identifier |
| `acquired_at` | `TIMESTAMPTZ` | `NOT NULL` | AcquiredAt, examination instant |
| `admission_at` | `TIMESTAMPTZ` | `NULL` | AdmissionAt |
| `symptom_onset_time` | `TIMESTAMPTZ` | `NULL` | SymptomOnsetTime, unknown allowed |
| `clinical_diagnosis` | `TEXT` | `NULL` | ClinicalDiagnosis |
| `stroke_type` | `VARCHAR(64)` | `NULL` | StrokeType |
| `baseline_nihss` | `INTEGER` | `NULL, CK nonnegative` | BaselineNIHSS |
| `pre_stroke_mrs` | `INTEGER` | `NULL, CK nonnegative` | PreStroke_mRS |
| `ward_bed` | `VARCHAR(48)` | `NULL` | WardLocation.Bed |
| `ward_room` | `VARCHAR(48)` | `NULL` | WardLocation.Room |
| `ward_block` | `VARCHAR(48)` | `NULL` | WardLocation.Block |
| `qc_status` | `VARCHAR(32)` | `NOT NULL` | QCStatus, current assessment |
| `qc_details` | `JSONB` | `NULL` | QCDetails, current findings |

#### `series`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `series_id` | `UUID` | `NOT NULL, PK` | SeriesID |
| `study_id` | `UUID` | `NOT NULL, FK -> study.study_id` | Contains |
| `storage_id` | `UUID` | `NOT NULL, FK -> object_storage.storage_id` | Stored_in, shared container allowed |
| `series_number` | `INTEGER` | `NOT NULL` | SeriesNumber, source order |
| `sequence_type` | `VARCHAR(64)` | `NOT NULL` | SequenceType |
| `slice_thickness` | `NUMERIC(10,5)` | `NULL, CK positive` | SliceThickness in mm |
| `echo_time_te` | `NUMERIC(12,5)` | `NULL, CK nonnegative` | EchoTime_TE in ms |
| `repetition_time_tr` | `NUMERIC(12,5)` | `NULL, CK positive` | RepetitionTime_TR in ms |
| `pixel_spacing` | `ARRAY` | `NULL, CK 2 positive elements` | PixelSpacing, numeric pair in mm |
| `affine_matrix` | `ARRAY` | `NULL, CK 4x4` | AffineMatrix, numeric transform |

#### `object_storage`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `storage_id` | `UUID` | `NOT NULL, PK` | StorageID |
| `file_url` | `TEXT` | `NOT NULL, UQ` | FileURL, stable version-specific URI without credentials |
| `location` | `VARCHAR(255)` | `NOT NULL` | Location, storage namespace |
| `file_type` | `VARCHAR(80)` | `NOT NULL` | FileType, format |
| `file_size` | `BIGINT` | `NOT NULL, CK >= 0` | FileSize in bytes |
| `checksum` | `VARCHAR(160)` | `NOT NULL` | Checksum, algorithm and digest |
| `voxel_spacing` | `ARRAY` | `NULL, CK 3 positive elements` | VoxelSpacing in mm for volumes |

#### `quarantine_log`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `study_id` | `UUID` | `NOT NULL, PK, FK -> study.study_id` | Logged_in owner |
| `log_number` | `INTEGER` | `NOT NULL, PK, CK positive` | LogNumber, study-local sequence |
| `qc_details` | `JSONB` | `NOT NULL` | QCDetails, frozen failure evidence |
| `quarantine_at` | `TIMESTAMPTZ` | `NOT NULL` | QuarantineAt, original hold time |
| `resolved_at` | `TIMESTAMPTZ` | `NULL, CK >= quarantine_at` | ResolvedAt, set once at closure |

#### `reason`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `reason_id` | `UUID` | `NOT NULL, PK` | ReasonID |
| `study_id` | `UUID` | `NOT NULL, FK -> quarantine_log.study_id` | Has, part 1 of log reference |
| `log_number` | `INTEGER` | `NOT NULL, FK -> quarantine_log.log_number` | Has, part 2 of log reference |
| `reason_type` | `VARCHAR(100)` | `NOT NULL` | Type, recorded reason |

### AI and domain adaptation

A model has versioned configurations. Adaptation uses distinct input and output roles, so training lineage can be followed independently of clinical execution.  
An inference task binds the examination to the exact version used.

#### `model`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `model_id` | `UUID` | `NOT NULL, PK` | ModelID |
| `model_name` | `VARCHAR(160)` | `NOT NULL` | ModelName |
| `model_description` | `TEXT` | `NULL` | ModelDescription |

#### `model_version`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `version_id` | `UUID` | `NOT NULL, PK` | VersionID |
| `model_id` | `UUID` | `NOT NULL, UQ1, FK -> model.model_id` | Has_version |
| `version_tag` | `VARCHAR(100)` | `NOT NULL, UQ1` | VersionTag, unique within model |
| `architecture` | `VARCHAR(160)` | `NOT NULL` | Architecture |
| `hyperparameters` | `JSONB` | `NOT NULL` | Hyperparameters, frozen configuration |
| `input_modalities` | `ARRAY` | `NOT NULL, CK nonempty` | InputModalities, ordered modality codes |
| `deployment_status` | `VARCHAR(40)` | `NOT NULL` | DeploymentStatus |
| `deployed_at` | `TIMESTAMPTZ` | `NULL` | DeployedAt |

#### `domain_adaptation_run`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `run_id` | `UUID` | `NOT NULL, PK` | RunID |
| `source_version_id` | `UUID` | `NOT NULL, FK -> model_version.version_id` | Is_source_for, reusable input |
| `target_version_id` | `UUID` | `NULL, UQ, FK -> model_version.version_id` | Is_target_for, unique if assigned |
| `method` | `VARCHAR(120)` | `NOT NULL` | Method |
| `baseline_target_dice` | `NUMERIC(7,6)` | `NULL, CK 0..1` | BaselineTargetDice, fraction |
| `adapted_target_dice` | `NUMERIC(7,6)` | `NULL, CK 0..1` | AdaptedTargetDice, fraction |
| `validation_metrics` | `JSONB` | `NULL` | ValidationMetrics, additional results |
| `adapted_at` | `TIMESTAMPTZ` | `NULL` | AdaptedAt |

#### `inference_task`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `task_id` | `UUID` | `NOT NULL, PK` | TaskID |
| `study_id` | `UUID` | `NOT NULL, UQ, FK -> study.study_id` | Runs_on, unique per study |
| `version_id` | `UUID` | `NOT NULL, FK -> model_version.version_id` | Is_used_for |
| `triggered_by` | `VARCHAR(128)` | `NULL` | TriggeredBy, source label for a person or service |
| `execution_status` | `VARCHAR(40)` | `NOT NULL` | ExecutionStatus |
| `execution_queue` | `VARCHAR(100)` | `NULL` | ExecutionQueue |
| `started_at` | `TIMESTAMPTZ` | `NULL` | ExecutionTime.StartedAt |
| `completed_at` | `TIMESTAMPTZ` | `NULL, CK >= started_at` | ExecutionTime.CompletedAt |
| `error_message` | `TEXT` | `NULL` | ErrorMessage, redact PHI and secrets |

### Segmentation, feedback and quantification

Each mask row represents a distinct immutable result. Revisions refer to their parent, and feedback stays attached to the exact result reviewed.  
Each suggestion points directly to its mask and uses the same mask ID in its measurement key.

#### `segmentation_mask`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `mask_id` | `UUID` | `NOT NULL, PK` | MaskID, unique per revision |
| `study_id` | `UUID` | `NOT NULL, FK -> study.study_id` | Belongs_to, examination |
| `task_id` | `UUID` | `NULL, FK -> inference_task.task_id` | Produced_by, optional for manual origin |
| `parent_mask_id` | `UUID` | `NULL, FK -> segmentation_mask.mask_id` | Revises, null for a root |
| `mask_type` | `VARCHAR(48)` | `NOT NULL` | MaskType, origin or representation |
| `approval_status` | `VARCHAR(32)` | `NOT NULL` | ApprovalStatus at creation of this revision |
| `dice_score` | `NUMERIC(7,6)` | `NULL, CK 0..1` | DiceScore, fraction when evaluated |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | CreatedAt |

#### `lesion_measurement`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `mask_id` | `UUID` | `NOT NULL, PK, FK -> segmentation_mask.mask_id` | Measured_from owner |
| `measurement_no` | `INTEGER` | `NOT NULL, PK, CK positive` | MeasurementNo, local ordinal |
| `lesion_volume` | `NUMERIC(16,6)` | `NOT NULL, CK >= 0` | LesionVolume in mL, zero allowed |
| `diameter` | `NUMERIC(14,5)` | `NULL, CK nonnegative` | Diameter in mm |
| `surface_area` | `NUMERIC(16,5)` | `NULL, CK nonnegative` | SurfaceArea in square mm |
| `cluster_count` | `INTEGER` | `NOT NULL, CK >= 0` | ClusterCount |
| `severity_grade` | `VARCHAR(48)` | `NULL` | SeverityGrade |
| `vascular_territory` | `VARCHAR(120)` | `NULL` | VascularTerritory |
| `position` | `TEXT` | `NULL` | Position, source localization |
| `laterality` | `VARCHAR(32)` | `NULL` | Laterality |

#### `clinical_feedback`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `feedback_id` | `UUID` | `NOT NULL, PK` | FeedbackID, confirmed in the enlarged detail |
| `user_id` | `UUID` | `NOT NULL, FK -> app_user.user_id` | Given_by, author |
| `mask_id` | `UUID` | `NOT NULL, FK -> segmentation_mask.mask_id` | About_mask, reviewed revision |
| `mask_dice_delta` | `NUMERIC(8,6)` | `NULL, CK -1..1` | MaskDiceDelta, signed difference |
| `comments` | `TEXT` | `NULL` | Comments, clinical narrative |
| `treatment_decision` | `TEXT` | `NULL` | TreatmentDecision |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | CreatedAt |

#### `diagnostic_suggestion`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `suggestion_id` | `UUID` | `NOT NULL, PK` | SuggestionID |
| `mask_id` | `UUID` | `NOT NULL, UQ1, FK -> segmentation_mask.mask_id, FK -> lesion_measurement.mask_id` | Has_suggestion and Derived_from, part 1 |
| `measurement_no` | `INTEGER` | `NOT NULL, UQ1, FK -> lesion_measurement.measurement_no` | Derived_from, part 2 |
| `suggested_text` | `TEXT` | `NOT NULL` | SuggestedText, generated draft |
| `generated_at` | `TIMESTAMPTZ` | `NOT NULL` | GeneratedAt |

### Reporting and multidisciplinary consultation

Each report stores the text, version and signer for one approved mask. New signed amendments require a new mask revision to preserve the 1:1 approval link.  
Members and minutes reference the consultation directly. Session status and consensus remain on the session.

#### `report`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `report_id` | `UUID` | `NOT NULL, PK` | ReportID, stable document |
| `study_id` | `UUID` | `NOT NULL, FK -> study.study_id` | Reports, examination |
| `approved_mask_id` | `UUID` | `NOT NULL, UQ, FK -> segmentation_mask.mask_id` | Approves, one report per approved revision |
| `report_version` | `INTEGER` | `NOT NULL, CK positive` | ReportVersion, version supplied for this signed document |
| `suggestion_id` | `UUID` | `NULL, FK -> diagnostic_suggestion.suggestion_id` | Based_on, optional for manual text |
| `signed_by` | `UUID` | `NOT NULL, FK -> app_user.user_id` | SignedBy and Signed_by, signer |
| `generated_at` | `TIMESTAMPTZ` | `NOT NULL` | GeneratedAt |
| `signed_at` | `TIMESTAMPTZ` | `NOT NULL, CK >= generated_at` | SignedAt, signature time |
| `first_suggested_text` | `TEXT` | `NULL` | FirstSuggestedText, first draft shown to the reviewer before edits |
| `final_text` | `TEXT` | `NOT NULL` | FinalText, signed content |
| `implicit_evaluation` | `JSONB` | `NULL` | ImplicitEvaluation, evaluation snapshot |
| `implicit_action_type` | `VARCHAR(64)` | `NULL` | ImplicitActionType |
| `edit_class` | `VARCHAR(48)` | `NULL` | EditClass |
| `text_edit_ratio` | `NUMERIC(12,6)` | `NULL, CK nonnegative` | TextEditRatio, retain calculation convention |

#### `consultation_session`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `consultation_id` | `UUID` | `NOT NULL, PK` | ConsultationID |
| `study_id` | `UUID` | `NOT NULL, FK -> study.study_id` | For_study |
| `trigger_reason` | `TEXT` | `NOT NULL` | TriggerReason, opening rationale |
| `status` | `VARCHAR(40)` | `NOT NULL` | Status of the session |
| `consensus_mask_id` | `UUID` | `NOT NULL, FK -> segmentation_mask.mask_id` | Consensus, selected mask |
| `consensus_notes` | `TEXT` | `NULL` | ConsensusNotes |
| `finalized_at` | `TIMESTAMPTZ` | `NULL` | FinalizedAt, set upon finalization |

#### `consultation_member`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `consultation_id` | `UUID` | `NOT NULL, PK, UQ1, FK -> consultation_session.consultation_id` | Member_of owner |
| `member_id` | `UUID` | `NOT NULL, PK` | MemberID, local discriminator |
| `user_id` | `UUID` | `NOT NULL, UQ1, FK -> app_user.user_id` | Participates_in, clinician |
| `role_in_session` | `VARCHAR(80)` | `NOT NULL` | RoleInSession, distinct from access role |
| `comments` | `TEXT` | `NULL` | Comments, member opinion |
| `submitted_at` | `TIMESTAMPTZ` | `NULL` | SubmittedAt |
| `digital_signature` | `BYTEA` | `NULL` | DigitalSignature, protected signature bytes |
| `signed_at` | `TIMESTAMPTZ` | `NULL` | SignedAt, paired with signature |

#### `consultation_minutes`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `minutes_id` | `UUID` | `NOT NULL, PK` | MinutesID, distinct for each version |
| `consultation_id` | `UUID` | `NOT NULL, FK -> consultation_session.consultation_id` | Has, owning consultation |
| `mode` | `VARCHAR(40)` | `NOT NULL` | Mode |
| `scheduled_at` | `TIMESTAMPTZ` | `NULL` | ScheduledAt |
| `location` | `VARCHAR(200)` | `NULL` | Location, room or protected meeting reference |
| `consultation_scope` | `TEXT` | `NULL` | ConsultationScope |
| `discussion_summary` | `TEXT` | `NULL` | DiscussionSummary, required on issue |
| `treatment_plan` | `TEXT` | `NULL` | TreatmentPlan |

### Governance and observability

Each event belongs to one study. PayloadSnapshot can record the actor and affected identifiers.  
An event may be automated. Never infer its actor from the assigned reviewer.

#### `audit_log`

| Column | Logical type | Null / key / FK | Mapping and notes |
| --- | --- | --- | --- |
| `log_id` | `UUID` | `NOT NULL, PK` | LogID |
| `study_id` | `UUID` | `NOT NULL, FK -> study.study_id` | Logs, study context |
| `action` | `VARCHAR(100)` | `NOT NULL` | Action |
| `timestamp` | `TIMESTAMPTZ` | `NOT NULL` | Timestamp, event instant |
| `device` | `VARCHAR(200)` | `NULL` | Device, potentially identifying |
| `ip` | `VARCHAR(45)` | `NULL` | IP, network PII |
| `payload_snapshot` | `JSONB` | `NOT NULL` | PayloadSnapshot, restricted and redacted |

## Cross-cluster analysis

### Relationships and referential integrity

The 13 rows below list every FK crossing a cluster boundary. Read cardinality from parent to child. An identifying FK contributes to the child PK. RESTRICT also applies inside clusters.

| Source table | Source FK | Target table | Cardinality | Identifying | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- | --- | --- |
| `study` | `responsible_user_id` | `app_user` | 1:N | No | RESTRICT | RESTRICT |
| `inference_task` | `study_id` | `study` | 1:1 | No | RESTRICT | RESTRICT |
| `segmentation_mask` | `study_id` | `study` | 1:N | No | RESTRICT | RESTRICT |
| `segmentation_mask` | `task_id` | `inference_task` | 1:N (optional FK) | No | RESTRICT | RESTRICT |
| `clinical_feedback` | `user_id` | `app_user` | 1:N | No | RESTRICT | RESTRICT |
| `report` | `study_id` | `study` | 1:N | No | RESTRICT | RESTRICT |
| `report` | `approved_mask_id` | `segmentation_mask` | 1:1 | No | RESTRICT | RESTRICT |
| `report` | `suggestion_id` | `diagnostic_suggestion` | 1:N (optional FK) | No | RESTRICT | RESTRICT |
| `report` | `signed_by` | `app_user` | 1:N | No | RESTRICT | RESTRICT |
| `consultation_session` | `study_id` | `study` | 1:N | No | RESTRICT | RESTRICT |
| `consultation_session` | `consensus_mask_id` | `segmentation_mask` | 1:N | No | RESTRICT | RESTRICT |
| `consultation_member` | `user_id` | `app_user` | 1:N | No | RESTRICT | RESTRICT |
| `audit_log` | `study_id` | `study` | 1:N | No | RESTRICT | RESTRICT |

The only explicit M:N is Role–User. Both FKs are within identity. ConsultationMember has two 1:N links, of which only Participates_in crosses clusters.

### Study and its dependencies

Study stores 17 columns. Undergoes, Acquires and Responsible_for supply the patient, scanner and reviewer FKs. The site follows through the scanner. Contains, Logged_in, Belongs_to, Reports, For_study and Logs place the study FK on their respective children. Runs_on uses a unique study FK on InferenceTask. The dashed Age and TimeFromOnset_Hours are exposed by the SQL view `study_timing` and excluded from stored counts.

### Multiple paths and decisions requiring sign-off

| Paths | Required invariant or decision |
| --- | --- |
| Study, task and mask | For a non-null `task_id`, require the task and mask to share `study_id`. Require a task for an AI output. Decide whether reruns need separate tasks. |
| Mask ancestry | A child and parent must share a study. Allow branches, reject self-links and cycles. Require an existing earlier parent at insertion and freeze the link. Confirm that roots are allowed despite total participation drawn on the revision side. |
| Report, study and suggestion | Require the approved mask to belong to the report study. If a report uses a suggestion, its measurement must reference that exact mask. Decide whether a revised approved mask starts a new report as modeled here. |
| Consultation and report | Require the consensus mask to belong to the session study. No direct report–session FK appears. Joining on study alone can pair several discussions with several reports. Use mask identity for shared evidence and obtain sign-off before asserting a specific consultation authorized a report. |
| Staff and audit | Assignment, participation, feedback, triggering, signing and acting are independent roles. Never reconstruct a historical actor from the current assignee. Record the affected key and version in the event snapshot. |
| Adaptation lineage | Reject identical source and target versions and cycles across runs. Check the graph under serialized lineage writes. A deployed version can become the source for later runs. |
| Quarantine history | Preserve opening evidence. Only the first assignment of a resolution time is allowed. Record it in the immutable audit trail. |

Validate cross-row rules in the same transaction as the write, using deferred checks or a controlled write procedure with appropriate locks. The mask parent is the only recursive FK. The other paths converge on shared parents.

## Normalization and ERD-to-logical resolution notes

### Attribute resolution

| Source | Logical representation | Rationale |
| --- | --- | --- |
| Patient.ContactInformation | `patient.phone`, `patient.email` | Flatten the two components. Address is a separate attribute. |
| Study.WardLocation | `study.ward_bed`, `study.ward_room`, `study.ward_block` | Store the bed, room and building block separately at examination time. |
| Patient.Age | View column `age` | Completed calendar years from `dob` to the local acquisition date through scanner and site. Use today only for a current-age view. Return null for missing or inconsistent dates. |
| Study.TimeFromOnset_Hours | View column `time_from_onset_hours` | Proposed endpoint is `acquired_at`. Divide elapsed seconds since `symptom_onset_time` by 3,600. Return null for unknown onset and flag negative intervals for review. Confirm acquisition versus admission. |
| InferenceTask.ExecutionTime | `started_at`, `completed_at` | Flatten both components. Derive elapsed time only when both exist. |
| SuggestedText and FirstSuggestedText | `diagnostic_suggestion.suggested_text` and `report.first_suggested_text` | The suggestion stores the generated text. The report preserves the first draft shown to the reviewer for comparison with `report.final_text`. Leave the snapshot null if no draft was shown. |
| QCDetails | `study.qc_details` and `quarantine_log.qc_details` | Separate the latest QC decision from the evidence at quarantine. |
| Arrays and JSON | Geometry, modality order, configuration, metrics and snapshots | Keep fixed or ordered values together. Validate shapes and schemas. Promote independently queried repeating facts to child rows if needed. |

### Relationship resolution and weak keys

| ERD construct | Logical constraint | Interpretation |
| --- | --- | --- |
| Role–User, Belongs_to | `user_role(user_id, role_id)` PK | M:N with no duplicate grants. Require at least one role on activation. Confirm whether unused roles may exist. |
| Role.Permission | `role.permission` | The single oval represents one attribute of Role. Only the M:N relationship between User and Role requires a junction here. |
| UserSession, Has_session | `user_session(user_id, session_id)` PK | Dashed SessionID is local to the account, even though Has_session uses a single diamond. |
| QuarantineLog, Logged_in | `quarantine_log(study_id, log_number)` PK | LogNumber is study-local. ResolvedAt belongs to that same entry. |
| QuarantineLog–Reason, Has | `reason(study_id, log_number)` FK | One log to many individually identified reasons. Preserve ReasonID as the PK. |
| ConsultationMember, Member_of | `consultation_member(consultation_id, member_id)` PK | Dashed MemberID is local to the consultation. Add UQ on `(consultation_id, user_id)` for one membership per clinician. |
| LesionMeasurement, Measured_from | `lesion_measurement(mask_id, measurement_no)` PK | Dashed MeasurementNo is local to a mask. Recompute against a new revision without mutating earlier results. |
| Derived_from and Has_suggestion | `diagnostic_suggestion(mask_id, measurement_no)` FK and UQ | Preserve 1:1 per measurement and 1:N per mask. Both FKs share mask_id. Derived_from is a single diamond. SuggestionID is the independent PK. |
| Is_source_for and Is_target_for | `domain_adaptation_run.source_version_id` and unique non-null values of `target_version_id` | The PNG shows one source version for many runs and a 1:1 target link. A run can await its output. These two roles do not establish unrestricted M:N. |
| Has_version | UQ on `model_version(model_id, version_tag)` | Tags identify versions within a model. VersionID remains globally unique. |
| Reports and Approves | `report.approved_mask_id` FK and UQ | A study can have many reports. One approved mask belongs to at most one report, including amendments. |
| Report and consultation | `report.report_id` and `consultation_session.consultation_id` | Keep ReportVersion on Report and consensus, status and finalization on ConsultationSession. Store each signed document once. |
| ConsultationSession–ConsultationMinutes, Has | `consultation_minutes.consultation_id` FK | Each session can have many immutable minutes records identified by MinutesID. |

If multi-source or multi-target adaptation is approved, replace the two version FKs with a junction keyed by run, version and role. Enforce the allowed role counts at completion. This alternative would change the source cardinalities and is excluded from the master table.

### Discrepancies and modeling notes

| Source observation | Resolution or open question |
| --- | --- |
| Entity count | All 24 entity boxes map directly to tables. Only `user_role` is added for the explicit M:N Belongs_to relationship. ConsultationMember is already drawn as a weak entity. |
| Underlined identifiers | The register below distinguishes solid and dashed identifiers. The enlarged detail shows the FeedbackID underline more clearly than the full PNG. No source attribute is intentionally omitted. |
| Ward location | The updated image shows Bed, Room and Block as separate components of WardLocation. |
| Runs_on | Both ends read 1. The unique study FK permits at most one task. Enforce existence at the inference milestone for eligible studies. Multiple attempts as separate rows would require removing UQ and defining attempt order. |
| Participation | Double lines suggest mandatory participation, including parent-side minima. FKs enforce the child side only. Permit staged creation before scans, measurements, suggestions, sessions or minutes exist. Confirm which parent minima must hold at completion. |
| Participation and lifecycle | Signed_by and Approves require a signer and mask for every stored report. Draft text can remain in DiagnosticSuggestion. Consensus requires a selected mask at session creation. Manual masks can omit Produced_by. A root has no earlier mask. |
| Attribute boundaries | TriggeredBy is an attribute. AuditLog links only to Study. Only Series uses Stored_in. Mask bytes remain external and require a storage convention keyed by MaskID. No extra FK is implied. |
| Source identifiers | Use internal UUIDs. Preserve accession and medical record numbers as strings. Confirm issuer scope before enforcing uniqueness across centers. Freeze scanner site attribution for historical studies or introduce dated installations if scanners move. |
| Scheduling | Approved leave is an external operational input. Exclude intervals with start at or before the selected instant and end after it. Pending or rejected leave does not exclude anyone. Missing leave data means availability is unconfirmed. No shift or leave entity is drawn. |

### Logical design and application migrations

The [application migrations](../../ops/docker/postgres/init/) describe the application table structure separately from this logical design. Use the standalone DDL only in an empty schema.

| ERD relationship or attribute | Logical design | Application migration difference |
| --- | --- | --- |
| Responsible_for | One responsible user per study | The application also tracks responsibilities by capacity in `study_responsibility`. |
| ConsultationSession–ConsultationMinutes | 1:N on `consultation_id` | Migration 003 declares this FK unique, allowing at most one minutes row per session. |
| DiagnosticSuggestion | `suggested_text` and `generated_at` with the measurement key | Migrations 001 and 011 also include `generated_version`, which the conceptual ERD omits. |
| Report.FirstSuggestedText | `report.first_suggested_text` | The application uses `initial_suggested_text`. |
| AuditLog.Timestamp | `audit_log.timestamp` | The application inventory uses `created_at` and includes additional event metadata. |

### Identifier register

| Cluster | Solid underline mapped to PK | Dashed discriminator mapped with owner |
| --- | --- | --- |
| Identity, auth and access | RoleID, UserID | SessionID with UserID |
| Clinical and imaging acquisition | PatientID, SiteID, ScannerID, StudyID, SeriesID, StorageID, ReasonID | LogNumber with StudyID |
| AI and domain adaptation | ModelID, VersionID, RunID, TaskID | None |
| Segmentation, feedback and quantification | MaskID, FeedbackID, SuggestionID | MeasurementNo with MaskID |
| Reporting and multidisciplinary consultation | ReportID, ConsultationID, MinutesID | MemberID with ConsultationID |
| Governance and observability | LogID | None |

## Indexing and integrity recommendations

### Access paths and uniqueness

| Table or path | Proposed index or constraint | Purpose |
| --- | --- | --- |
| `user_role`, `user_session` | `(role_id, user_id)`, `(user_id, status, expires_at)` respectively | Resolve eligible reviewers and active sessions. |
| `study` | `(responsible_user_id, qc_status, acquired_at DESC)` and `(patient_id, acquired_at DESC)` | Serve worklists and history. |
| `scanner`, `series` | `(site_id, scanner_id)`, `(study_id, series_number)` respectively | Find center equipment and ordered MRI sequences. |
| `domain_adaptation_run` | `(source_version_id, adapted_at DESC)` and unique `(target_version_id)` where non-null | Trace training lineage without blocking pending runs. |
| `inference_task` | `(execution_queue, execution_status, started_at)` | Find queued or running jobs. |
| `segmentation_mask` | `(study_id, created_at DESC)` and `(parent_mask_id)` | Retrieve revision history and branches. |
| `clinical_feedback` | `(mask_id, created_at DESC)` | Review responses to an exact mask. |
| `report`, `consultation_session` | `(study_id, report_id)`, `(study_id, consultation_id)` respectively | Find documents and meetings without a many-to-many join. |
| `report` | `(study_id, signed_at DESC)` | Find the most recently signed report in a study. |
| `quarantine_log` | `(study_id, quarantine_at)` where `resolved_at IS NULL` | Find open holds. |
| `audit_log` | `(study_id, timestamp DESC, log_id)` | Reconstruct events in time order. |

Use equivalent conditional constraints where partial indexes are unavailable. Index other FK columns according to join and parent-check workloads. Reuse PK and UQ indexes when their leading columns already cover the access path.

### Versioning, retention and write controls

| Records | Write and retention policy |
| --- | --- |
| `report` | Insert the complete signed document. Preserve the original ID, version and content. Record amendment lineage in audit snapshots because the ERD has no report family identifier. |
| `segmentation_mask`, `lesion_measurement` | Append a child for edits or approval changes. An unchanged artifact can reuse its immutable storage reference. Keep historical approvals. If only one approval may be current per study, derive it from a serialized selection history or enforce a unique study key in a separate current-selection projection. A unique filter on every historical approved row would block later approvals. |
| `consultation_session`, `consultation_member`, `consultation_minutes` | Audit session changes and freeze finalized sessions. Preserve signed opinions and append minutes under new MinutesID values. |
| `quarantine_log`, `reason` | Keep reasons and opening data immutable. Permit only one audited closure. Deny deletion. |
| `audit_log` | Append the actor, action, timestamp and affected identifiers in the same transaction as each study change. Deny application updates and deletes. Restrict reads and exclude tokens, raw images and unnecessary PII. |
| Logs and artifacts | Apply approved retention schedules and holds to both logs, linked reasons and referenced objects. Archive with integrity verification and record authorized disposal. No duration is specified in the ERD. Verify checksums before publishing references and prevent deletion while retained versions depend on an object. |

## Diagram index

Each [DBML](../../diagrams/logical/ch05-logical-overview.dbml) file opens independently in dbdiagram.io. Cluster diagrams include only the referenced PKs from other clusters. Use SVG for zooming or the white-background PNGs for 300 DPI print layouts.

A dot identifies the parent key. A fork allows many children and a bar allows at most one. A question mark marks a nullable column. Read repeated PK and UQ markers as a group for composite keys as specified in the dictionary. Each composite link uses one line. Hover over the line in the SVG to see the full column list.

| Figure and caption | Files | Analytical takeaway |
| --- | --- | --- |
| 1. Logical database overview for UDA-StrokeSeg | [DBML](../../diagrams/logical/ch05-logical-overview.dbml) · [SVG](../../diagrams/logical/ch05-logical-overview.svg) · [PNG](../../diagrams/logical/ch05-logical-overview.png) | An examination connects acquisition, inference, review and reporting. Follow the mask identifier to distinguish evidence shared across workflows from records that merely share a study. |
| 2. Identity, auth and access for UDA-StrokeSeg | [DBML](../../diagrams/logical/ch05-logical-01-identity-auth.dbml) · [SVG](../../diagrams/logical/ch05-logical-01-identity-auth.svg) · [PNG](../../diagrams/logical/ch05-logical-01-identity-auth.png) | A role stores its permission directly. The user_role junction lets each account hold multiple roles independently of session lifetime. |
| 3. Clinical and imaging acquisition for UDA-StrokeSeg | [DBML](../../diagrams/logical/ch05-logical-02-clinical-imaging.dbml) · [SVG](../../diagrams/logical/ch05-logical-02-clinical-imaging.svg) · [PNG](../../diagrams/logical/ch05-logical-02-clinical-imaging.png) | The scanner determines the acquisition center. A series references storage metadata, while ResolvedAt closes a quarantine entry once. |
| 4. AI and domain adaptation for UDA-StrokeSeg | [DBML](../../diagrams/logical/ch05-logical-03-ai-adaptation.dbml) · [SVG](../../diagrams/logical/ch05-logical-03-ai-adaptation.svg) · [PNG](../../diagrams/logical/ch05-logical-03-ai-adaptation.png) | A version can supply many adaptation runs but can be the output of at most one. The unique study link preserves the single inference task drawn in the ERD. |
| 5. Segmentation, feedback and quantification for UDA-StrokeSeg | [DBML](../../diagrams/logical/ch05-logical-04-segmentation-feedback.dbml) · [SVG](../../diagrams/logical/ch05-logical-04-segmentation-feedback.svg) · [PNG](../../diagrams/logical/ch05-logical-04-segmentation-feedback.png) | Each revision keeps its own evidence and feedback. The composite measurement reference prevents a suggestion from silently switching masks. |
| 6. Reporting and multidisciplinary consultation for UDA-StrokeSeg | [DBML](../../diagrams/logical/ch05-logical-05-reporting-consultation.dbml) · [SVG](../../diagrams/logical/ch05-logical-05-reporting-consultation.svg) · [PNG](../../diagrams/logical/ch05-logical-05-reporting-consultation.png) | Reports and consultations reference their studies directly. Shared mask identifiers link their evidence without assuming every consultation produced a report. |
| 7. Governance and observability for UDA-StrokeSeg | [DBML](../../diagrams/logical/ch05-logical-06-governance-audit.dbml) · [SVG](../../diagrams/logical/ch05-logical-06-governance-audit.svg) · [PNG](../../diagrams/logical/ch05-logical-06-governance-audit.png) | Each event belongs to a study. Record the actor in the event snapshot when known. |

## DDL conversion notes

Run `psql -X -v ON_ERROR_STOP=1 -d <empty_database> -f sql/ch05-schema-full.sql` from the repository root after replacing the database placeholder. The [full script](../../sql/ch05-schema-full.sql) targets PostgreSQL 16+ and creates objects in the current schema. Cluster files contain external key stubs and are intended for review only.

| Scope | Implementation and verification |
| --- | --- |
| DBML | All seven files rendered individually in dbdiagram.io without errors or warnings and passed the local DBML v2 compiler in `@dbml/core` 13.1.1. The figures are local orthogonal renderings of the same schema. |
| Optional relationships | Three nullable references use `>?` for the producing task, parent mask and report suggestion. The target version uses `?-`. |
| DDL | The exporter adds 34 immediate FKs after table creation. Only Revises is recursive. PostgreSQL adds write guards, audit triggers and a partial index for open holds. |
| Verification | PostgreSQL 17.5 passed an isolated transaction test of the timing view, protected records and audit events. The schema contains 25 tables, 188 stored columns, 34 FKs and 13 cross-cluster references. |
| Policy boundary | Application transactions enforce authorization, lineage cycle checks, approval state, membership freeze and retention. Protect audit snapshots as PHI. |
