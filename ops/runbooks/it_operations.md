# IT operations

Apply `ops/docker/postgres/init/012_it_operations.sql` as the schema owner before starting the updated API and inference worker. The API connects directly to PostgreSQL using the existing server credentials. New tables use row-level security and have no browser access policies. Open the normal login with an IT account. The development-only sketch preview does not send mutations.

## Directory

Accounts accepts an HRM export as a JSON array or reads `UDA_HRM_EXPORT` on the server when the input is blank. The file format is an object with an `employees` array. Each entry requires employee_id, username, full_name, email, department and job_title. Sync matches the employee ID and checks the username. A collision rolls back the batch. Omitted users retain their previous access. Manage access assigns a local role, locks or unlocks a single-role account and can initialize a missing local password. Existing passwords cannot be replaced here.

## Models and inference

Stage trusted PyTorch checkpoint files in `UDA_CHECKPOINT_DIR` (default `~/.uda-strokeseg/checkpoints`). Use a server-owned folder outside the public web root. Enter the filename and independently supplied SHA-256. Set `UDA_INFERENCE_PYTHON` to the Python executable with the inference worker dependencies if the API uses another environment. Run the API from the repository with the AI package available.

1. IT imports a version and runs the CPU readiness check using the worker's loader.
2. HoD reviews the evidence under Settings, records a rationale and approves the specific checkpoint.
3. IT enables the approved version after queued work finishes. A new readiness check clears approval.
4. Start the inference worker for the displayed version UUID and matching checkpoint using the site's existing input and artifact locations. Registry actions do not provision worker processes. The dashboard shows the last worker signal for up to two minutes. Long jobs can outlast this interval.

Study intake metadata alone cannot satisfy a retry. Register the corrected DWI, ADC and FLAIR storage objects against the original accession. Quarantine clears on successful worker completion. Reviewed studies remain protected.

## Backup and recovery

Provide matching PostgreSQL client tools on PATH or through `UDA_PG_BIN`. Mount a private, durable, access-controlled directory at `UDA_BACKUP_DIR` (default `~/.uda-strokeseg/backups`). All API instances and the recovery host need the same archive volume. Backups are on demand. Apply the site's retention policy separately. Archives contain the public schema, including credential hashes. External imaging objects and provider-managed schemas require separate backups.

Select a backup, verify it and request recovery. Find the request UUID in the RECOVERY_REQUESTED audit entry. On the recovery host only, set `UDA_RECOVERY_DATABASE_URL` to a separate PostgreSQL instance with database creation privileges. It is required for a Supabase source. From apps/server run

```sh
python -m app.services.admin.backups REQUEST_UUID
```

The command rechecks the checksum and restores to a new database. It leaves the original database in place. Follow [disaster recovery](disaster_recovery_runbook.md) for object synchronization, validation and cutover. A failed restore can leave an empty database for operator review.

## Verification

Use a disposable PostgreSQL instance for the backend tests with `UDA_TEST_DATABASE_URL` and `PYTHONPATH=apps/server`. The browser test `tests/e2e/it-admin.cjs` requires Playwright, a built web app, an API with test identities and a private test archive directory. Set IT_TEST_DISPOSABLE=yes, IT_TEST_WEB and IT_TEST_API to loopback URLs. The test creates records and an archive.
