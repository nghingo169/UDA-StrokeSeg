# UDA-StrokeSeg test suite

Start with the [coverage matrix](coverage.md). It maps 94 functional, 12 non-functional and five data requirements to 47 system scenarios. The 40 specified use cases and four diagram extensions have separate rows. A link documents design coverage. Only a dated [run log](reports/execution-logs/README.md) establishes execution.

| Test set | Use |
|---|---|
| [24 acceptance cases](acceptance.md) | Appendix G fixtures, inputs, steps, expected results and postconditions |
| [System scenarios](coverage.md) | Role workflows, APIs, events, workers, data, ML, security, integration and performance |
| [UI suite](frontend/uiux/README.md) | 18 Vietnamese workflow cases, four role checks and 57 adapted UX checks |
| [Access decisions](security/rbac-matrix/README.md) | Seven positive and negative role combinations |
| [Volume reference](ai-ml/volumetry/TC-ALG-VOLUMETRY.md) | Independent expected counts and measurements |

## Setup and execution

Use an isolated test deployment with synthetic data. Record the build, platform, configuration, clock, browser and service versions. Use the actual seeded identifiers and credentials. Paths in the [UI plan](../notes/UIUX/testing_uiux.md) describe destinations. Use the equivalent screen when routing differs. The service prefix is /api/v1.

- A and B are radiologists. P and Q are stroke physicians. H heads the department and I administers IT. Use independent accounts and browser sessions.
- S1 is an unsigned study assigned to A and ordered by P, with image A from the acceptance set and mask v1. S2 is a separate released study for P. B and Q have no assignment or invitation unless explicitly added. For intake use fresh examination IDs.
- Start each independent variant from a clean snapshot. Preserve state across steps within a transition. Capture response status, visible state and persisted records before resetting fixtures. For denials verify that no protected data or unauthorized writes occurred. Keep audit events.
- Use controlled clocks, test media and isolated storage for failure drills. Never use patient identifiers, passwords or tokens in evidence. Restore service settings after each run.

## Design method

The [official handouts](../notes/official_report_guide/General%20Folder/Test%20case%20design/) inform the following methods. P0 covers release, data integrity, availability and authorization risks. P1 covers core workflow friction and P2 covers secondary usability. Run P0 first.

| Code | How to run |
|---|---|
| UC | Follow the actor’s main path, then each alternate or exception path from its stated precondition. |
| EP | Test a representative of each valid and invalid class, changing one input at a time. |
| BVA | Test below, at and above a limit with the specified unit. Reset the clock between independent timeout samples. |
| DT | Run every listed combination as a separate decision, including rejected operations. |
| ST | Record initial state, event, resulting state and side effects. Retry invalid or duplicate transitions. |

The [requirements catalogue](../notes/report/appendices/appendix-h-requirements-catalog.tex) governs report acceptance. [Appendix G](../notes/report/appendices/appendix-g-design-tests.tex) supplies the detailed scenarios. [Appendix C](../notes/report/appendices/appendix-c-design-use-cases.tex) and [Chapter 5](../notes/report/sections/05-analysis-design/01-analysis/02-use-case-modeling.tex) define workflows. Keep older UI assumptions separate when they differ.

- FR-45 allows the ordering physician original images before release. Draft findings, masks and report exports remain protected. Run tests/backend/test_imaging_access.py for the order and series checks and run `.venv/Scripts/python.exe tests/run_isolated.py order-live` from the repository root for TC-02 and TC-14 in Chrome against FastAPI and disposable PostgreSQL. Place the original ISLES 2022 sub-strokecase0001 directory under src/data/ISLES-2022. The runner registers the three local files after intake and writes successful measurements to notes/report/review/order-invitation-live.json.
- The UI plan uses 900 seconds for inactivity and an emergency reading exception. Check configured server expiry independently. The audit API permits HoD and IT reads. The older UI plan limits the audit screen to IT.
- Dual approval, integrated PACS, the timeout watchdog, live media, model operations and recovery require their corresponding deployment capabilities. Mark unavailable dependencies Blocked. Distinguish a missed requirement in a supported environment from a missing test fixture.

## Automated checks

Run from the repository root on Windows with server and frontend dependencies installed, PostgreSQL 17, Chrome, Node 22 and livekit-server on PATH. Set UDA_PG_BIN if PostgreSQL is installed outside its standard directory. The [isolated runner](run_isolated.py) creates a temporary loopback cluster per invocation, applies the project seed and starts the required local services for browser tests. Each command below uses a fresh database to prevent room and policy collisions.

```powershell
.venv/Scripts/python.exe -m pip install -r tests/integration/requirements.txt
npm ci --prefix tests/e2e
.venv/Scripts/python.exe tests/run_isolated.py pytest
.venv/Scripts/python.exe tests/run_isolated.py spec it-admin
.venv/Scripts/python.exe tests/run_isolated.py physician-api
.venv/Scripts/python.exe tests/run_isolated.py consultation-livekit
.venv/Scripts/python.exe tests/run_isolated.py consultation-retry
.venv/Scripts/python.exe tests/run_isolated.py consultation-latency
.venv/Scripts/python.exe tests/run_isolated.py hod-backend
.venv/Scripts/python.exe tests/run_isolated.py consultation-desk hod-portal physician
node --experimental-strip-types --test tests/frontend/*.test.mjs
python tests/check_catalogue.py
```

`consultation-latency` makes 12 sequential summary requests for each seeded actor and reports p50/p95/max client-observed latency. It measures the visible role-specific loading shell and the mounted workspace separately, plus consultation-list readiness for Radiologist, Physician and HoD. Browser measurements use a production Vite build served by preview, with the isolated API origin embedded at build time. It expects HTTP 200 for the clinical roles, HTTP 403 for IT, and the loading shell, API p95 and consultation UI readiness below one second; full workspace mount time is reported separately.

The runner sets UDA_TEST_DATABASE_URL and the API and Vite origins. For standalone pytest use a dedicated PostgreSQL test database with schema creation rights and set PYTHONPATH to include apps/server and the repository root. See the [December 18 execution report](reports/execution-logs/TR-20261218-isolated.md).

For each case and variant use the [execution log](_templates/execution-log.md) and link any [defect](_templates/bug-report.md). Record Pass only when all expected observations match. Use Fail for discrepancies, Blocked for unmet dependencies, Not run for outstanding checks and N/A only with a documented scope reason.
