ALTER TABLE app_user ADD COLUMN IF NOT EXISTS password_hash text;
UPDATE app_state SET state_key = 'workspace' WHERE state_key = 'demo'
    AND NOT EXISTS (SELECT 1 FROM app_state WHERE state_key = 'workspace');
