# UDA-StrokeSeg

Modular monorepo for acute ischemic stroke MRI decision support (HITL / HOTL, SLA 180s, dual-gate model activation).

Blueprint: [`notes/repo_structure.md`](notes/repo_structure.md)

## Apps

| Path | Role |
| :--- | :--- |
| `apps/web` | React 19 + Vite 8 + Tailwind v4 SPA (role workspaces) |
| `apps/server` | FastAPI API Gateway backed by PostgreSQL |
| `apps/event_bus` | Pub/Sub workers, SLA circuit breaker (scaffold) |
| `apps/ai_pipeline` | Preprocess → inference → volumetry (scaffold) |
| `packages/common-types` | Shared FE↔BE enums/DTOs (codegen target) |
| `packages/dicom-utils` | Shared DICOM helpers |
| `ops/` | Docker, k8s, PACS simulator, runbooks |
| `tests/` | FE/BE UIUX suites + clinical_golden / integration / e2e |

---

## Prerequisites

- Node.js **≥ 20**
- Package manager: **npm** (Node 22). Cài dependency từ root để npm workspaces liên kết `apps/web` và `packages/*`.
- Python **≥ 3.11** (for `apps/server`)

---

## Quick start

Start a PostgreSQL demo database from the repo root. The Compose init scripts load the synthetic records on first startup.

```powershell
docker compose -f ops/docker/docker-compose.dev.yml up -d postgres
```

Set the API environment in `apps/server/.env`.

```env
UDA_DATABASE_URL=postgresql+psycopg://uda:uda_dev_password@localhost:5432/uda_strokeseg
UDA_DEMO_MODE=true
UDA_DEMO_PASSWORD=choose-a-password-for-the-demo-accounts
```

Use a separate demo database when working with the [synthetic seed](ops/docker/postgres/init/005_seed_demo_data.sql).

### 1) API - `http://127.0.0.1:8000`

```bash
cd apps/server
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# Windows cmd
# .venv\Scripts\activate.bat
# macOS / Linux
# source .venv/bin/activate

python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

For the configured Windows demo run **`npm run dev` from the repository root**.
Wait for `[worker] Inference ready`, then open http://localhost:8443.
Press Ctrl+C once to stop Vite, FastAPI, LiveKit and the CPU inference worker.
Stop any separately running copies before starting. This launches a queue consumer.
It does not re-seed the database or run the whole batch.

On a fresh checkout install Node dependencies with `npm install`, put `livekit-server`
on PATH and configure [local LiveKit](apps/server/README.md#consultation-with-livekit).
The combined command uses the **root** Python environment for both the API and worker.
Install dependencies there with
`.venv\Scripts\python.exe -m pip install -r requirements.txt -r apps/ai_pipeline/requirements.txt`.
See the [60-study runbook](ops/scripts/demo36/SCIENTIFIC.md) for the required
Supabase configuration and registered checkpoint.

To run just the API from the repo root on Windows:

```bash
npm run dev:api
```

| URL | Purpose |
| :--- | :--- |
| http://127.0.0.1:8000/docs | Swagger |
| http://127.0.0.1:8000/api/v1/operations/health | Health |

### 2) Web SPA - `http://localhost:8443`

```bash
# From repo root
npm install
npm run dev:web
```

Vite proxies `/api` and WebSocket requests to the FastAPI server on port 8000. Open `http://localhost:8443` and sign in using a seeded account. The server resolves its workspace role from PostgreSQL.

---

## Deploy frontend to Vercel

Vercel project `web` publishes the SPA at https://uda-strokeseg.vercel.app.
Both /api and /static use the Railway API through same-origin rewrites. Keep
VITE_API_BASE_URL empty. VITE_WS_BASE_URL points directly at the Railway API
for consultation and inference sockets. See [release instructions](ops/cloud/README.md).
The worker is independent of the web deployment. Do not run a second local
worker against production during a cloud demo.

Follow the [PostgreSQL upgrade instructions](./ops/docker/README.md) for the one-time [Chapter 5 ERD cutover](./ops/docker/postgres/init/015_public_erd.sql). The API and workers use `app_runtime` for operational writes. The managed PostgreSQL database publishes the 25 ERD tables in `public`.

Production is deployed automatically by the existing Vercel Git Integration when `main` is updated. The GitHub Actions [cd-production.yml](./.github/workflows/cd-production.yml) workflow is manual-only, for cases where you explicitly want a Vercel CLI deploy; it requires `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. Preview deployment is manual through [cd-staging.yml](./.github/workflows/cd-staging.yml).

---

## Command cheat sheet

### Root (`package.json`)

| Command | What it does |
| :--- | :--- |
| `npm install` | Install monorepo deps |
| `npm run dev` | Start web, FastAPI, local LiveKit and the inference worker (Windows) |
| `npm run dev:worker` | Start just the scientific inference queue consumer |
| `npm run dev:web` | Start Vite web (`apps/web`, port **8443**) |
| `npm run dev:livekit` | Start LiveKit in development mode (port **7880**) |
| `npm run dev:api` | Start FastAPI (`apps/server`, port **8000**) |
| `npm run build` | Production build of web |
| `npm run preview` | Preview production build |
| `npm run format` | Format web with oxfmt |
| `npm run typecheck` | `tsc --noEmit` for web |
| `npm run gen:types` | TODO: OpenAPI → `packages/common-types` |

### Web (`apps/web`)

| Command | What it does |
| :--- | :--- |
| `npm run dev -w @uda-strokeseg/web` | Same as `npm run dev:web` |
| `npx vite --port 8443` | Start Vite without the workspace script |
| `npx tsc --noEmit` | Typecheck |
| `npm run build -w @uda-strokeseg/web` | Build |

Set `VITE_API_BASE_URL` when the API is hosted on a separate origin. Local development uses the Vite proxy.

### Server (`apps/server`)

| Command | What it does |
| :--- | :--- |
| `python -m venv .venv` | Create venv |
| `python -m pip install -r requirements.txt` | Install API deps |
| `python -m uvicorn app.main:app --reload --port 8000` | Run API (note: **one** colon) |
| `python -m pytest ../../tests/backend -q` | Consultation lifecycle test (needs `pytest` + `httpx` in venv) |

See [LiveKit configuration](apps/server/README.md#consultation-with-livekit) for local and production media settings.

### Tests

From the repo root on Windows, set `UDA_TEST_DATABASE_URL` to a dedicated PostgreSQL test database. The tests seed isolated schemas and remove them after each test.

```powershell
$env:PYTHONPATH = 'apps/server'
$env:UDA_TEST_DATABASE_URL = 'postgresql://USER:PASSWORD@localhost:5432/uda_tests'
& ./apps/server/.venv/Scripts/python.exe -m pytest tests/backend -q
```

### Make / misc

```bash
make gen-types      # TODO: OpenAPI → packages/common-types
make fetch-weights  # AI weights from Model Registry (not committed)
```

---

## Seeded demo accounts

Sign in with a username from the seed and the password configured as `UDA_DEMO_PASSWORD` on the API. Set `UDA_DEMO_MODE=true` only for the isolated test instance.

| Role | Username |
| :--- | :--- |
| Radiologist | `lena.morgan` |
| Radiologist | `priya.shah` |
| Stroke Physician | `maya.harris` |
| Head of Department | `thomas.nguyen` |
| IT Admin | `alex.nguyen` |

Login API:

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "username": "lena.morgan",
  "password": "<UDA_DEMO_PASSWORD>",
  "role": "radiologist"
}
```

---

## Consultation demo (LiveKit)

1. Start API + web (commands above).
2. Sign in as Stroke Physician and create a consultation in Consultation.
3. Sign in as **HoD** → **Waiting for chairman assignment** → choose a Chairman and participants. Each person gets an in-app notice.
4. Open the room as chair. Members join when live. Enable mic, camera or screen sharing as needed.
5. End the meeting and sign the conclusion.

Details: [`apps/server/README.md`](apps/server/README.md)

---

## Local checkpoint-to-mask demo

This local-only flow runs the registered checkpoint through the inference worker, opens the resulting AI draft in the web viewer, and saves radiologist edits as immutable database revisions. It uses the public ISLES-2022 case `sub-strokecase0001`; it is a software demonstration, not a clinical validation. The helper registers a `DEPLOYED` model version directly in the **local demo database** so the worker can run; this does not implement or replace UC-10 technical/clinical approvals.

1. Start the demo database and apply init scripts. For an existing local volume already on migration `008`, apply migration `009_signed_report_snapshots.sql`:

   ```powershell
   Get-Content -Raw ops\docker\postgres\init\009_signed_report_snapshots.sql |
     docker compose -f ops\docker\docker-compose.dev.yml exec -T postgres psql -v ON_ERROR_STOP=1 -U uda -d uda_strokeseg
   ```

2. In `apps/server/.env`, set:

   ```env
   UDA_DEMO_MODE=true
   UDA_ISLES_DATA_ROOT=..\ai_pipeline\.demo-data
   UDA_INFERENCE_ARTIFACT_DIR=.demo-artifacts
   ```

   Start the API from `apps/server` and the web app from the repository root using the Quick Start commands above. Keep the API on port `8000` and Vite on `8443`.

3. From the repository root, prepare a fresh demo study and queued inference task. The helper refuses non-local PostgreSQL URLs and requires `UDA_DEMO_MODE=true`.

   ```powershell
   $env:UDA_DEMO_MODE = 'true'
   $env:UDA_DATABASE_URL = 'postgresql://uda:uda_dev_password@localhost:5432/uda_strokeseg'
   & .\apps\server\.venv\Scripts\python.exe -m apps.event_bus.workers.prepare_isles_demo `
     --checkpoint notes\model\scientific_proposed_uda_strokeseg_best.pt
   ```

   Copy the `task_id` and `model_version_id` printed by the command. Install the AI dependencies from `apps/ai_pipeline/requirements.txt` if needed.

4. Run one worker task from the repository root:

   ```powershell
   python -m apps.event_bus.workers.inference_dispatch_worker `
     --checkpoint notes\model\scientific_proposed_uda_strokeseg_best.pt `
     --model-version-id <model_version_id> `
     --input-root apps\ai_pipeline\.demo-data `
     --artifact-dir apps\server\.demo-artifacts `
     --artifact-base-url http://localhost:8443/api/v1/series/inference-artifacts `
     --device cpu
   ```

5. Refresh `http://localhost:8443`, sign in as `lena.morgan`, and open the `study_id` printed by the helper. Edit with Brush/Eraser/Threshold, provide a reason, and save. The revision is stored in PostgreSQL with its mask bytes, parent mask, geometry, measurements, and audit event; refresh the study to verify it reloads.

Generated input copies and inference artifacts are ignored by Git under `apps/ai_pipeline/.demo-data/` and `apps/server/.demo-artifacts/`.

---

## Notes

- Prototype UI still centered in `apps/web/src/App.tsx` (feature stubs under `features/*`).
- Specs / ERD / sitemap / UIUX plans: `notes/`.
