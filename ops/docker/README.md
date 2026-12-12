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

Docker initializes PostgreSQL in filename order through `008_mask_revision_snapshots.sql`. `005_seed_demo_data.sql` creates the synthetic records for the workspace demo. Use that seed only on demo databases. The API demo-auth adapter handles the demo accounts.

For an existing local demo volume, apply `006_implicit_clinical_evaluation.sql`, `007_isles_reference_masks.sql`, then `008_mask_revision_snapshots.sql` before running the updated API. The scripts can be reapplied. The second script corrects earlier ISLES imports while retaining mask IDs and signed report data. A report can display a signed overlay when its release captured a mask snapshot. Do not apply demo seeds or demo-only model registration to a clinical database.

The init scripts run when the database volume is first created. To load sample records into an existing demo-only database with the schema already applied, pipe the seed to `psql` from PowerShell.

```powershell
Get-Content -Raw ops/docker/postgres/init/005_seed_demo_data.sql |
  docker compose -f ops/docker/docker-compose.dev.yml exec -T postgres psql -v ON_ERROR_STOP=1 -U uda -d uda_strokeseg
```

Configure `UDA_DATABASE_URL` and `UDA_DEMO_PASSWORD` on the API, then sign in using a [seeded account](../../README.md#seeded-demo-accounts). The seed includes study metadata. MRI viewing requires series linked to accessible image files.

Recommended Kafka event keys are the aggregate ID (`study_id`, `mask_id`, or `task_id`). Event payloads should contain `event_id`, `event_type`, `occurred_at`, `producer`, `schema_version`, and `data`; do not put DICOM pixels or credentials in Kafka.

Initial topics:

- `study.validated`
- `mask.revised`
- `inference.completed`
- `sla.timeout`
- `consultation.updated`

