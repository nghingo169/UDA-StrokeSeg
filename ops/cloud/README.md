# UDA-StrokeSeg cloud demo

The Vercel project `web` serves https://uda-strokeseg.vercel.app.
The Railway project `uda-strokeseg` hosts `api` (one replica for consultation rooms)
and `worker` (CPU). HTTPS requests use Vercel rewrites. WebSockets connect to
the Railway API. LiveKit Cloud handles media. This deployment uses the retained
ISLES cohort and synthetic hospital records for demonstration only.

## Configuration

Keep secrets in Railway service variables, separate from the Vite build.

| Service | Variables |
|---|---|
| Both | UDA_DATABASE_URL (Supabase session pooler, psycopg, SSL), UDA_ISLES_BASE_URL |
| api | UDA_AUTH_SECRET, UDA_CORS_ORIGINS, UDA_LIVEKIT_URL, UDA_LIVEKIT_API_KEY, UDA_LIVEKIT_API_SECRET |
| worker | SUPABASE_SERVICE_ROLE_KEY |
| web | VITE_API_BASE_URL empty, VITE_WS_BASE_URL set to the HTTPS origin of api |

If the Railway domain changes, update both Vercel configuration files and build
the frontend again. Do not run a second consumer against the same production queue.
The cloud worker accepts the registered checkpoint and 180 source records only.
Its input manifest and all 60 study IDs are checked before processing.
The local all-model watchdog is deliberately excluded from this dedicated consumer.

## Deploy from the repository root

Use Railway CLI with the staging directory linked to the intended project and
production environment. The stage script copies only the required source files
and, for the worker, the ignored checkpoint. It verifies the resulting file list.
Run these uploads only from the staging directory.

```powershell
.venv/Scripts/python ops/cloud/stage.py api
.venv/Scripts/python ops/cloud/stage.py worker
Push-Location .cache/cloud-release
railway status
railway up api --path-as-root --no-gitignore --service api --environment production --detach
railway up worker --path-as-root --no-gitignore --service worker --environment production --detach
railway service list
Pop-Location
```

Check the API health endpoint and wait for the worker's `Inference ready` log.
The worker verifies the model digest and runs image preparation, FP32 prediction,
and measurement in separate processes to bound memory. A stopped task remains
eligible for reclamation after 30 minutes. Inspect its task ID before retrying.

Use the same static files and routes for Vercel Preview and production. The
prebuilt output uses `apps/web/dist` as `.vercel/output/static` and the routes
from `vercel.json` in Build Output API v3. Publish from a project-linked release
folder with `vercel deploy --prebuilt`. After verification deploy the same output
with `vercel deploy --prebuilt --prod`. A Git release needs all source files
committed, including the new cloud modules and UI.

## Verify

```powershell
node tests/e2e/cloud_web.cjs https://uda-strokeseg.vercel.app
.venv/Scripts/python tests/e2e/livekit_cloud.py
.venv/Scripts/python -m ops.scripts.demo36.scientific_batch --verify
```

Use `UDA_PREVIEW_BYPASS` only for a protected preview. To exercise the queue,
set `VITE_WS_BASE_URL` and append `--queue STUDY_ID` to the browser test.
This creates a real task and new AI draft. Only unreviewed cases are eligible.
Do not modify signed reports or draw test masks in the live database.
