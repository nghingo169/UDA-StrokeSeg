# Core Web Vitals · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-UX

P1 · UC · Not run · UC-03, UC-10, UC-11, UC-12

**Setup and procedure** — Run the four tasks once per user with five clinical users. Count clicks and assistance at 1920×1080. Expect at least 18 of 20 unaided. Record LCP, INP and CLS separately per route against the previous build under identical network conditions. Treat web vitals as observational.

**Expected results**

- **NFR-10** — Opening the next study in the worklist should take one interaction, and signing off a study whose AI mask and suggested impression are unchanged should take at most five interactions from the open study, excluding the password entry (UC-03, UC-10).
- **NFR-11** — A stroke physician should reach a signed-off result from the patient worklist in at most two interactions, and the impression, lesion volume, and laterality, when available, should be visible without scrolling on a 1920×1080 display (UC-11, UC-12).
- **NFR-12** — In a usability test with at least five representative clinical users, each given an orientation of at most 15 minutes, at least 90% of all attempts at the core tasks (read a study, edit the mask, sign off, open a result) should be completed without assistance.
