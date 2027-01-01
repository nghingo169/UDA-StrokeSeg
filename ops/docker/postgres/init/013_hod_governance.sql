-- Run as the API database owner. No automatic activation or changes to existing studies.
CREATE TABLE IF NOT EXISTS hod_leave (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id uuid NOT NULL REFERENCES app_user(user_id),
    starts date NOT NULL,
    ends date NOT NULL CHECK (ends >= starts),
    kind text NOT NULL CHECK (kind IN ('Annual leave','Sick leave','Conference','Other')),
    status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending','Approved','Rejected')),
    revision integer NOT NULL DEFAULT 1,
    changed_by uuid NOT NULL REFERENCES app_user(user_id),
    changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hod_leave_availability ON hod_leave(staff_id,starts,ends) WHERE status='Approved';

CREATE TABLE IF NOT EXISTS hod_policy (
    revision integer PRIMARY KEY,
    method text NOT NULL CHECK (method IN ('By specialty','Least workload','Round robin')),
    minutes integer NOT NULL CHECK (minutes > 0),
    routine boolean NOT NULL,
    last_reader uuid REFERENCES app_user(user_id),
    activated_by uuid NOT NULL REFERENCES app_user(user_id),
    activated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS hod_assignment (
    study_id uuid PRIMARY KEY REFERENCES study(study_id) ON DELETE CASCADE,
    revision integer NOT NULL REFERENCES hod_policy(revision),
    reader_id uuid REFERENCES app_user(user_id)
);
-- Supabase's public schema has default Data API grants. Allow the DB owner only.
ALTER TABLE hod_leave ENABLE ROW LEVEL SECURITY;
ALTER TABLE hod_policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE hod_assignment ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hod_leave, hod_policy, hod_assignment FROM PUBLIC;
DO $$
DECLARE client text;
BEGIN
    FOR client IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')
    LOOP
        EXECUTE format('REVOKE ALL ON hod_leave, hod_policy, hod_assignment FROM %I', client);
    END LOOP;
END $$;
