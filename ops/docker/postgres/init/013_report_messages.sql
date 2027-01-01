-- Report correspondence is served only by the authenticated FastAPI service.
CREATE TABLE IF NOT EXISTS report_message (
    message_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid NOT NULL REFERENCES report(report_id),
    physician_id uuid NOT NULL REFERENCES app_user(user_id),
    author_id uuid NOT NULL REFERENCES app_user(user_id),
    kind text NOT NULL CHECK (kind IN ('private', 'feedback', 'reply')),
    body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 4000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS report_message_thread ON report_message(report_id, physician_id, created_at);
ALTER TABLE report_message ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON report_message FROM PUBLIC;
DO $$
BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON report_message FROM anon;
    END IF;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON report_message FROM authenticated;
    END IF;
END $$;
