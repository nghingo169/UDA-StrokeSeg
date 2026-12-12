# UDA-StrokeSeg API

FastAPI uses PostgreSQL for studies, accounts, consultations, and reports. For a synthetic demo, point `UDA_DATABASE_URL` at the seeded demo database and set `UDA_DEMO_PASSWORD` on the server. See the [database setup](../../ops/docker/README.md).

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

## Demo credentials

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
  "password": "<UDA_DEMO_PASSWORD>",
  "role": "radiologist"
}
```

Use returned `access_token` as `Authorization: Bearer <token>`.

## Suggested lecturer walkthrough

1. **Login** as radiologist → `GET /studies`
2. Open study → `GET /studies/AIS-240913-084`
3. Auto-save note → `PUT /studies/{id}/notes`
4. Disposition + note → `PUT /studies/{id}/disposition`
4. Mask revise → `POST /masks/{id}/revisions`
5. Sign-off → `POST /sign-offs/{id}` (use the configured password)
6. Physician feedback → login `maya.harris` → `POST /feedback/{id}/clinical`
7. HoD oversight → login `thomas.nguyen` → `GET /governance/overview`
9. Pause automated analysis → `POST /operations/suspension`
10. Reset seed anytime → `POST /api/v1/demo/reset`

## Consultation + Zoom Meeting SDK

Lifecycle under `/api/v1/consultation`:

1. `POST Consultation` - radiologist requests a room. The standing chairman (physician) may also open one, but only for a study whose status is `Critical`. Persists the room with status `PENDING_ASSIGNMENT`.
2. `POST Consultation/{id}/assign` - Head of Department (or a user flagged `consultation_delegate`). The standing chairman may assign themselves on a Critical study they just opened. Sets the Chairman and participants, then writes in-app notices.
3. `POST Consultation/{id}/start|join` - When Zoom is configured, the server creates a meeting on start and returns SDK credentials. When video is unavailable, the room still opens with `zoom: null`. Attendance is appended for the audit log.
4. `POST Consultation/{id}/end` or `POST Consultation/zoom/webhook` with `meeting.ended` - status `AWAITING_CONCLUSION`.
5. `POST Consultation/{id}/conclusion` - Chairman password check, digital signature, status `COMPLETED`, chart addendum.

`POST Consultation/{id}/consensus` is the same closure as `/conclusion`.
`WS Consultation/{id}/ws?token=...` syncs the shared viewport.

A connected Zoom account enables video in consultation rooms. Set these optional variables on the API.

```env
UDA_ZOOM_ACCOUNT_ID=
UDA_ZOOM_CLIENT_ID=
UDA_ZOOM_CLIENT_SECRET=
UDA_ZOOM_SDK_KEY=
UDA_ZOOM_SDK_SECRET=
UDA_ZOOM_REDIRECT_URI=https://uda-strokeseg.vercel.app/api/v1/zoom/callback
UDA_ZOOM_HOST_USER_ID=me
UDA_ZOOM_SDK_VERSION=6.10.0
UDA_ZOOM_WEBHOOK_SECRET=
```

Put the real values in `apps/server/.env` only. A General app uses one Client ID and Client Secret for both REST and the Meeting SDK JWT, so `UDA_ZOOM_SDK_KEY` and `UDA_ZOOM_SDK_SECRET` can stay empty. Leave `UDA_ZOOM_ACCOUNT_ID` empty unless the app is Server-to-Server OAuth. After the keys are set, open `https://uda-strokeseg.vercel.app/api/v1/zoom/authorize` once. The redirect URL in the Zoom app must match `UDA_ZOOM_REDIRECT_URI` exactly. Existing seeded consultations do not contain Zoom meetings; create a new consultation after authorization.

When `UDA_ZOOM_WEBHOOK_SECRET` is set, `meeting.ended` must send header `x-uda-webhook-token` equal to the hex HMAC-SHA256 of the raw body.

Frontend Client View uses `@zoom/meetingsdk` in `apps/web` (`npm install @zoom/meetingsdk -w @uda-strokeseg/web` from the repo root). The Chairman join payload includes `zak` for `ZoomMtg.join`.

## Frontend proxy

Vite proxies `/api` (including WebSocket) → `http://127.0.0.1:8000` so the SPA can call the same paths.
