-- Apply to existing databases before deploying the IT portal.
ALTER TABLE app_user ADD COLUMN IF NOT EXISTS job_title varchar(160);
ALTER TABLE model_version ADD COLUMN IF NOT EXISTS imported_at timestamptz;
ALTER TABLE model_version ADD COLUMN IF NOT EXISTS checked_sha256 text;
ALTER TABLE model_version ADD COLUMN IF NOT EXISTS approved_sha256 text;
ALTER TABLE quarantine_log ADD COLUMN IF NOT EXISTS retry_task_id uuid REFERENCES inference_task(task_id);
CREATE TABLE IF NOT EXISTS maintenance_task (
    task_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES app_user(user_id),
    title varchar(120) NOT NULL,
    starts_at timestamptz NOT NULL,
    hours smallint NOT NULL CHECK(hours BETWEEN 1 AND 12),
    status text NOT NULL DEFAULT 'Planned' CHECK(status IN ('Planned','Completed','Cancelled'))
);
CREATE INDEX IF NOT EXISTS ix_maintenance_owner ON maintenance_task(owner_id, starts_at);
CREATE TABLE IF NOT EXISTS database_backup (
    backup_id uuid PRIMARY KEY,
    created_at timestamptz NOT NULL DEFAULT now(),
    sha256 text NOT NULL,
    bytes bigint NOT NULL,
    verified_at timestamptz
);
CREATE INDEX IF NOT EXISTS ix_audit_user_latest ON audit_log(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS ix_audit_latest ON audit_log(created_at DESC);
-- API service only. Clients use the role-checked FastAPI routes.
ALTER TABLE maintenance_task ENABLE ROW LEVEL SECURITY;
ALTER TABLE database_backup ENABLE ROW LEVEL SECURITY;
