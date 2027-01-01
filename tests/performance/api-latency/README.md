# Api Latency · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-TIMING

P1 · BVA · Not run · UC-04, UC-05, UC-06, UC-07

**Setup and procedure** — Run 50 samples per operation with 10 concurrent users and 50 studies per day. Capture request duration separately from input-to-paint. Sort each operation independently and compare the 48th value to its target. Report failures separately and retain all traces.

**Expected results**

- **NFR-06** — The 95th-percentile time from opening a study to display of the DWI, ADC, and FLAIR series should be at most 3 seconds (UC-04).
- **NFR-07** — The 95th-percentile response time to slice scrolling, sequence switching, window/level adjustment, and turning the AI overlay on or off should be at most 200 milliseconds (UC-05, UC-06).
- **NFR-08** — The 95th-percentile time from saving a mask revision to display of the recalculated measurements and suggested impression should be at most 5 seconds (UC-07).
- **NFR-09** — The performance targets of NFR-05 to NFR-08 should be met with at least 10 concurrent users and 50 received studies per day on the documented workstation.
