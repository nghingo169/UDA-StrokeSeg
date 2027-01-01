# Local data services

Run these commands from the repository root (`Emergency Healthcare Dashboard Views`), not from `apps/server`:

```powershell
docker compose -f ops/docker/docker-compose.dev.yml up -d
```

If the API terminal is already in `apps/server`, first return to the root:

```powershell
cd ../..
```

PostgreSQL is available at `postgresql://uda:uda_dev_password@localhost:5432/uda_strokeseg`.
Kafka is available to local applications at `localhost:9092`; Kafka UI is at `http://localhost:8080`.
The Compose file uses Apache's official `apache/kafka:4.1.2` image. Its environment variables use the official `KAFKA_*` names rather than Bitnami's `KAFKA_CFG_*` names.

Docker initializes PostgreSQL in filename order through `015_public_erd.sql`. `005_seed_demo_data.sql` creates the synthetic records for the workspace demo. Use that seed only on demo databases.

For an existing database on the `003_latest_erd.sql` baseline, apply outstanding migrations `006` through `014` in filename order using the API database owner. Docker init files run only when PostgreSQL creates the data directory. Leave the data volume in place and run the pending files with `psql -v ON_ERROR_STOP=1` or the Supabase migration tool. Migration `009` keeps older releases and snapshots. Reports without archived measurements display those measurements as unavailable. Keep demo seeds and demo-only model registration on demo databases.

### Chapter 5 ERD migration

[`014_ch05_erd_compatibility.sql`](postgres/init/014_ch05_erd_compatibility.sql) runs in one transaction. A statement failure rolls back the transaction. The migration adds the Chapter 5 columns, maps existing storage records through `object_storage`, derives study timing, and adds alternate keys for consultation members, quarantine events, and measurements. It assigns new ordinals to repeated legacy measurements of the same mask that shared an ordinal, preserving each measurement ID and values.

Apply [015](postgres/init/015_public_erd.sql) once after 014. Drain old API and worker connections first. Start the updated processes after commit. The migration moves all 37 existing tables into `app_runtime` and builds the 25 Chapter 5 tables in `public`. A failed transaction rolls back both operations. For an application rollback after commit, retain both schemas and use `app_runtime, public` as the older process's database search path. Include both schemas in backups.

The API, workers and ISLES importer write to `app_runtime`. PostgreSQL triggers publish eligible records to `public` in the same transaction. Use the API to edit data. Direct writes to `public` do not propagate back. System audit events, pending intake, consultations without a selected mask, and releases without an approved snapshot remain operational records. The study intake endpoint accepts `scanner_id` and timezone-aware `acquired_at`. The chair may supply `consensus_mask_id` when signing a conclusion. Each signed mask snapshot has a distinct ID. The first inference job pins the study model, and additional attempts retain their own IDs in `app_runtime`. Enabled permission names are stored in alphabetical order in the ERD permission field.

The init scripts run when the database volume is first created. To load sample records into an existing demo-only database with the schema already applied, pipe the seed to `psql` from PowerShell.

```powershell
Get-Content -Raw ops/docker/postgres/init/005_seed_demo_data.sql |
  docker compose -f ops/docker/docker-compose.dev.yml exec -T -e 'PGOPTIONS=-c search_path=app_runtime,public' postgres psql -v ON_ERROR_STOP=1 -U uda -d uda_strokeseg
```

On the isolated test API, configure `UDA_DATABASE_URL`, `UDA_DEMO_MODE=true` and `UDA_DEMO_PASSWORD`, then sign in using a [seeded account](../../README.md#seeded-demo-accounts). The seed includes study metadata. MRI viewing requires series linked to accessible image files.

Recommended Kafka event keys are the aggregate ID (`study_id`, `mask_id`, or `task_id`). Event payloads should contain `event_id`, `event_type`, `occurred_at`, `producer`, `schema_version`, and `data`; do not put DICOM pixels or credentials in Kafka.

Initial topics:

- `study.validated`
- `mask.revised`
- `inference.completed`
- `sla.timeout`
- `consultation.updated`

