# TR-20261218-isolated

Windows, 18 December 2026 (UTC+7). Working tree with PostgreSQL 17, FastAPI, Vite, headless Chrome and Playwright 1.66.0. The [runner](../../run_isolated.py) starts a disposable database for each command. See [reproduction steps](../../README.md#automated-checks).

## Results

| Suite | Passed | Failed | Skipped | Evidence |
|---|---:|---:|---:|---|
| Python | 75 | 0 | 0 | pytest completed in 209.67 s with three warnings |
| Frontend unit | 27 | 0 | 0 | Node test runner completed in 1.66 s |
| Playwright specs | 6 | 0 | 0 | Five API workflows and one browser check completed in 19.7 s |
| Standalone browser scenarios | 7 | 1 | 0 | See individual script outcomes below |

The [16 December baseline](TR-20261216-local.md) had 48 Python passes and 22 skips. The current collection has five more tests. All database-backed cases and both former integration placeholders ran. Each standalone scenario counts once. The LiveKit script has two independently seeded variants. Counts exclude diagnostic attempts and reruns.

## Previously skipped tests

- The PostgreSQL fixtures created a unique schema per test. Checks included migrations, authorization, consultations, revisions, concurrency, signed snapshots, dashboard responses and report release.
- [PACS](../../integration/test_pacs_intake_pipeline.py) sent three synthetic MR instances by DICOM C-STORE over loopback. The test receiver saved the instances and passed their sequence labels to intake. The manual-review handler consumed StudyValidated, persisted AwaitingReview and ignored a duplicate. This covers the AI-off path. Production PACS, external broker delivery and checkpoint inference remain outside the test.
- [Timeout](../../integration/test_sla_circuit_breaker.py) called the watchdog with controlled timestamps. The job remained eligible at 179 and 180 seconds, failed at 181 seconds and emitted one SLATimeout event even after another pass. Timing starts at task creation. This does not measure receipt-to-overlay latency or verify a deployed scheduler.

## Playwright workflows

| Spec | Observation |
|---|---|
| Consultation API | Created a session, assigned a panel, started, joined, voted, ended and signed. The returned status was COMPLETED. |
| Consultation UI | The chair signed in and located the same generated room ID. |
| Governance | Invalid policy returned 422, activation succeeded and stale replay returned 409. |
| Physician | The treatment persisted after a fresh login. A radiologist write returned 403. |
| Radiologist | Saved native-grid revision 2, rejected a stale update with 409 and read back 0.024 mL. |
| RBAC | Missing session returned 401. Three non-IT roles received 403. IT received 200. |

## Standalone browser workflows

| Script | Backend | Outcome |
|---|---|---|
| consultation-desk.cjs | Intercepted | Passed loading, retry, empty state, room selection and creation |
| hod-portal.cjs | Intercepted | Passed department navigation and case review |
| physician.cjs | Intercepted | Passed 1440 and 390 px layouts, treatment submission and room entry |
| physician-api.cjs | Seeded API | Passed private comment, report signer reply and consultation request |
| hod-backend.cjs | Seeded API | Passed leave approval and edit, policy activation, three-role discussion and imaging metadata access |
| it-admin.cjs | Seeded API | Passed HRM sync, access change, model dialog, backup creation and verification, audit and schedule changes |
| consultation-livekit.cjs | Seeded API and LiveKit | Passed two-way audio and video with synthetic devices, two votes, signing, signature format, saved conclusion and one matching case addendum |
| consultation-livekit.cjs (consultation-retry) | Seeded API and LiveKit | Failed after the wrong signing password returned 401. No addendum was written. The signing dialog disappeared before the chair could retry. See the [open defect](../bug-backlog/BUG-P1-consultation-retry.md). |

## Run notes

An earlier IT attempt used the development API at 127.0.0.1:8000 after an empty Vite override fell back to the local environment. The script created a synthetic account named qa followed by a millisecond timestamp, changed its role to stroke physician and reached the backup screen around 18:08 local time. The exact account ID, backup outcome and persistence on that service were not verified. No cleanup was attempted on that database. That run is excluded. The corrected runner sets the web origin explicitly and the IT browser blocks off-origin API calls. The isolated rerun returned 200 for HRM sync, backup creation and verification.

Manual UX review, sustained load, disaster recovery and clinical model evaluation require separate evidence.
