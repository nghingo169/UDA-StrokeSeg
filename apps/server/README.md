# UDA-StrokeSeg API

FastAPI uses PostgreSQL for studies, accounts, consultations, and reports. Apply `010_user_password_hash.sql`, provision each account's `app_user.password_hash`, and set `UDA_AUTH_SECRET` to a random value of at least 32 characters. For isolated testing, set `UDA_TEST_DATABASE_URL` to a disposable PostgreSQL database. See the [database setup](../../ops/docker/README.md).

Generate a hash with `python -c "from app.core.security import hash_password; import getpass; print(hash_password(getpass.getpass()))"` from `apps/server`, then update the intended `app_user` row. Seeded accounts have no default password.

## MRI storage

The API uses remote MRI files by default. Set `UDA_ISLES_BASE_URL` to the public
ISLES bucket URL, for example
`https://<project-ref>.supabase.co/storage/v1/object/public/isles-2022`.
The existing `ISLES_BASE_URL` and `VITE_ISLES_BASE_URL` aliases also work.
Use the bucket root without a subject path. Registered ISLES keys resolve
against this root for both sequences and masks. The browser downloads the
NIfTI files directly. Only use this public bucket for public dataset objects.

For offline development, set `UDA_ISLES_LOCAL_DIR` explicitly to an ISLES
dataset root. Unset it and restart the API to return to remote-only operation.
The demo seed's `synthetic/` keys are placeholders and do not identify ISLES
subjects. Use registered studies from `ops/scripts/ingest_isles_2022.py`.

## Quick start

```bash
cd apps/server
python -m venv .venv

# Windows (cmd):
.venv\Scripts\activate.bat
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

python -m pip install -r requirements.txt
# Prefer module form so you always use the venv interpreter:
python -m uvicorn app.main:app --reload --port 8000
```

> Note: the target is `app.main:app` (**one** colon). `app.main::app` will fail.

Open:

- Swagger UI: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/api/v1/operations/health

## Seeded accounts

| Role | Username |
| :--- | :--- |
| Radiologist | `lena.morgan` |
| Radiologist | `priya.shah` |
| Stroke Physician | `maya.harris` |
| Head of Department | `thomas.nguyen` |
| IT Admin | `alex.nguyen` |

Login example:

```http
POST /api/v1/auth/login
{
  "username": "lena.morgan",
  "password": "<account password>",
  "role": "radiologist"
}
```

Use returned `access_token` as `Authorization: Bearer <token>`.

## HTTP contract and limits

Use `/openapi.json` for the machine-readable contract and **Authorize** in
`/docs` for protected operations. Paths below are relative to `/api/v1`.
The token identifies an account. Role checks and consultation membership
still apply on each request. `POST /auth/step-up` checks the current password
for that request only. Report signing, corrections and consultation signing
verify the password again. Use HTTPS and exclude tokens, request bodies and
clinical payloads from proxy logs and tracing. Validation errors return field
locations, messages and types without the submitted input.

| Operation | Result |
| --- | --- |
| `POST /study-intake` | 201 for a new study or quarantine entry, 200 for an updated accession. Check `status` before proceeding. |
| Inference and critical alerts | 202 acknowledges a queued or existing task or a recorded alert. External alert delivery is simulated. |
| Mask revisions and report signing | 200 returns the saved revision or receipt. On 409 reload the parent mask or signed report and reconcile changes before resubmitting. |
| `DELETE /audit` | Always 405. Only IT and department heads can read the log. |
| Report PDF export | 501 for authorized requests. A metadata download URL does not guarantee an available PDF. |

### Mask transport and persistence

Each Base64 field accepts up to 45,000,000 characters. A mask may contain up
to 32,000,000 voxels. Revisions use gzip. Sign-off and corrections accept raw
or gzip bytes according to `mask_encoding` and can include both initial and
final masks, up to 90,000,000 encoded characters before JSON overhead.
The API parses JSON in memory. These per-field checks do not cap the HTTP
body before parsing. Set ingress limits and timeouts for the deployment.

MRI series reference registered storage objects by UUID and object key.
PostgreSQL stores revision gzip bytes in `mask_revision_snapshot` by mask UUID
and the signed binary snapshots in `report` by report version. Direct uploads
of working masks to object storage are not implemented. A future upload flow
could use a private object and a short-lived upload URL, then verify ownership,
hash, grid and version before accepting the artifact UUID at sign-off.

## Suggested lecturer walkthrough

1. **Login** as radiologist → `GET /studies`
2. Open study → `GET /studies/AIS-240913-084`
3. Auto-save note → `PUT /studies/{id}/notes`
4. Mask revise → `POST /masks/{id}/revisions`
5. Sign-off → `POST /sign-offs/{id}` (use the configured password)
6. Physician feedback → login `maya.harris` → `POST /feedback/{id}/clinical`
7. HoD oversight → login `thomas.nguyen` → `GET /governance/overview`
9. Pause automated analysis → `POST /operations/suspension`

## Consultation with LiveKit

Install requirements.txt and run npm ci at the repository root. Use a separate
LiveKit server for media. On Windows, `npm run dev` starts it on loopback.
Use these development-only values in apps/server/.env.

```dotenv
UDA_LOCAL_LIVEKIT_URL=ws://127.0.0.1:7880
UDA_LOCAL_LIVEKIT_API_KEY=devkey
UDA_LOCAL_LIVEKIT_API_SECRET=secret
UDA_AI_NOTETAKER_ENABLED=false
```

Vercel uses only `UDA_LIVEKIT_URL`, `UDA_LIVEKIT_API_KEY` and `UDA_LIVEKIT_API_SECRET`.
Elsewhere, defining any local variable selects the whole local group. An incomplete
local group disables media. Without local variables the original group still works.
Keep Cloud credentials in the deployment environment.

For Vercel HTTPS use wss://<livekit-host> from a LiveKit Cloud project or a
separately hosted SFU. Set UDA variables only on the serving API. For full
collaboration set VITE_API_BASE_URL to the HTTPS origin of a persistent FastAPI
instance (no /api/v1 suffix), add the web origin to UDA_CORS_ORIGINS (JSON array)
and redeploy. The in-memory consultation_hub needs a single worker and WebSocket
upgrade support. The serverless API rewrite alone cannot host that hub or the SFU.

POST /api/v1/consultation/{id}/start or /join returns livekit only to the caller.
A null payload leaves review available without media. Mic and camera start off.
End moves LIVE to AWAITING_CONCLUSION. Signing completes review. Room deletion
is best effort. Previously issued tokens may remain usable until expiry (2 minutes).
The notetaker flag is reserved. No audio capture or inference is performed by it.

## Frontend proxy

Vite proxies `/api` (including WebSocket) → `http://127.0.0.1:8000` so the SPA can call the same paths.

## Signed report versions

Sending the same sign-off request again as the same signer returns its original version. To issue a correction, the signer of the current version sends `POST /sign-offs/{id}/corrections` with the password, attestation, corrected note, `expected_report_version`, and `correction_reason`. A note-only correction carries forward the previous mask. A mask correction supplies the source mask ID and version, comparison baseline, registered DWI grid, and binary snapshots. The earlier version is preserved.

`GET /reports/{id}` and `GET /series/{id}/signed-mask` accept `report_version` to read metadata and overlay from the same release. An omitted version selects the latest signed release. The legacy `/Report/{id}` paths, including `/draft` and `/pdf`, remain available but are excluded from OpenAPI.
