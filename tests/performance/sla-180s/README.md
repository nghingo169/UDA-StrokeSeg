# Sla 180S · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-SLA

P0 · BVA · Not run · UC-06

**Setup and procedure** — Replay 50 complete studies in a day with 10 concurrent users on the recorded workstation. Separate queue and execution time. Report nearest-rank p95 (48th of 50), timeouts and failures. Separately inject delays of 179, 180 and 181 seconds. Under the overdue watchdog profile only the last emits SLATimeout and enters Failed.

**Expected results**

- **NFR-05** — The 95th-percentile automated processing latency should be at most 180 seconds on the documented workstation, measured from complete study receipt to availability of the AI overlay and measurements, with queue time recorded separately from model execution time.
- **NFR-09** — The performance targets of NFR-05 to NFR-08 should be met with at least 10 concurrent users and 50 received studies per day on the documented workstation.
