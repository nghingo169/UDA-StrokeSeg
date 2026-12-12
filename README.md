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

On Windows, you can also run the API from the repo root after creating the server virtual environment.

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
npm run dev
```

Vite proxies `/api` and WebSocket requests to the FastAPI server on port 8000. Open `http://localhost:8443` and sign in using a seeded account. The server resolves its workspace role from PostgreSQL.

---

## Deploy frontend to Vercel

The existing Vercel project now hosts both the Vite SPA and the FastAPI API as a Python Function. PostgreSQL still has to be an external managed database because Vercel does not provide a persistent local database volume. Kafka is optional for this demo deployment; the current event publisher records request events without requiring a broker.

The existing Vercel project is already connected to this repository and deploys from `main`. Keep that project; the committed [vercel.json](./vercel.json) uses `npm ci`, runs `npm run build`, and publishes `apps/web/dist` when the Vercel Root Directory is the repository root.

For the real PostgreSQL-backed backend, configure these Vercel environment variables for **Production**:

```env
UDA_DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
UDA_CORS_ORIGINS=["https://uda-strokeseg.vercel.app"]
UDA_DEMO_PASSWORD=your-demo-account-password
```

Leave `VITE_API_BASE_URL` empty so the browser calls the same Vercel origin at `/api/v1`. If the API is later moved to another host, set:

```env
VITE_API_BASE_URL=https://your-api.example.com
```

`VITE_API_BASE_URL` is the backend origin only; do not append `/api/v1`. Configure the backend CORS allow-list to include the Vercel domain.

Before deploying against an existing PostgreSQL database, apply [006_implicit_clinical_evaluation.sql](./ops/docker/postgres/init/006_implicit_clinical_evaluation.sql), [007_isles_reference_masks.sql](./ops/docker/postgres/init/007_isles_reference_masks.sql), and [008_mask_revision_snapshots.sql](./ops/docker/postgres/init/008_mask_revision_snapshots.sql) in order. For a fresh database, follow the [PostgreSQL initialization order](./ops/docker/README.md). The Vercel Function uses the managed PostgreSQL database.

Production is deployed automatically by the existing Vercel Git Integration when `main` is updated. The GitHub Actions [cd-production.yml](./.github/workflows/cd-production.yml) workflow is manual-only, for cases where you explicitly want a Vercel CLI deploy; it requires `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. Preview deployment is manual through [cd-staging.yml](./.github/workflows/cd-staging.yml).

---

## Command cheat sheet

### Root (`package.json`)

| Command | What it does |
| :--- | :--- |
| `npm install` | Install monorepo deps |
| `npm run dev` | Start Vite web (`apps/web`, port **8443**) |
| `npm run dev:api` | Start FastAPI (`apps/server`, port **8000**) |
| `npm run build` | Production build of web |
| `npm run preview` | Preview production build |
| `npm run format` | Format web with oxfmt |
| `npm run typecheck` | `tsc --noEmit` for web |
| `npm run gen:types` | TODO: OpenAPI → `packages/common-types` |

### Web (`apps/web`)

| Command | What it does |
| :--- | :--- |
| `npm run dev -w @uda-strokeseg/web` | Same as `npm run dev` |
| `npx vite --port 8443` | Start Vite without the workspace script |
| `npx tsc --noEmit` | Typecheck |
| `npm run build -w @uda-strokeseg/web` | Build |
| `npm install @zoom/meetingsdk -w @uda-strokeseg/web` | Zoom Meeting SDK Client View |

Set `VITE_API_BASE_URL` when the API is hosted on a separate origin. Local development uses the Vite proxy.

### Server (`apps/server`)

| Command | What it does |
| :--- | :--- |
| `python -m venv .venv` | Create venv |
| `python -m pip install -r requirements.txt` | Install API deps |
| `python -m uvicorn app.main:app --reload --port 8000` | Run API (note: **one** colon) |
| `python -m pytest ../../tests/backend -q` | Consultation lifecycle test (needs `pytest` + `httpx` in venv) |

Optional Zoom (prefix `UDA_`):

```env
UDA_ZOOM_ACCOUNT_ID=
UDA_ZOOM_CLIENT_ID=
UDA_ZOOM_CLIENT_SECRET=
UDA_ZOOM_SDK_KEY=
UDA_ZOOM_SDK_SECRET=
UDA_ZOOM_REDIRECT_URI=http://127.0.0.1:8000/api/v1/zoom/callback
UDA_ZOOM_HOST_USER_ID=me
```

Real values belong in `apps/server/.env` only. A General app reuses its Client ID and Client Secret as the SDK key pair, so the SDK lines can stay empty. When Zoom is unavailable, the room supports the consultation workflow without video.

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

Sign in with a username from the seed and the password configured as `UDA_DEMO_PASSWORD` on the API.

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

## Consultation demo (Zoom Meeting SDK)

1. Start API + web (commands above).
2. Sign in as **Stroke Physician** → sidebar **Consultation** → **Create consultation room**. The room waits for assignment. Zoom is created with a password, waiting room, and camera/mic off. The host token stays on the server.
3. Sign in as **HoD** → **Waiting for chairman assignment** → choose a Chairman and participants. Each person gets an in-app notice.
4. Open the room as the Chairman → **Start**. Other doctors **Join**. The room opens a video meeting when the Zoom integration is configured.
5. **End meeting** (or a Zoom `meeting.ended` webhook) → **Sign conclusion**.

Details: [`apps/server/README.md`](apps/server/README.md)

---

## Local checkpoint-to-mask demo

This local-only flow runs the registered checkpoint through the inference worker, opens the resulting AI draft in the web viewer, and saves radiologist edits as immutable database revisions. It uses the public ISLES-2022 case `sub-strokecase0001`; it is a software demonstration, not a clinical validation. The helper registers a `DEPLOYED` model version directly in the **local demo database** so the worker can run; this does not implement or replace UC-10 technical/clinical approvals.

1. Start the demo database and apply init scripts. For an existing local volume, apply migration `008_mask_revision_snapshots.sql`:

   ```powershell
   Get-Content -Raw ops\docker\postgres\init\008_mask_revision_snapshots.sql |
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
