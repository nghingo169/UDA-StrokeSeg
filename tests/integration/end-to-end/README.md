# End To End · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-CHAIN

P0 · UC · Not run · UC-03, UC-07, UC-10, UC-12, UC-16

**Setup and procedure** — Ingest image A. Reader A removes block B, saves and signs. Physician P refreshes, exports and records a plan. Check the same study, version and 1 mL across workspace, signed mask and PDF. Reopen as Q to verify isolation.

**Expected results**

- **FR-27** — The system shall restrict editing and sign-off of a case to the radiologist to whom it is assigned under the assignment policy or a reassignment by the Head of Department.
- **FR-35** — The system shall take the latest saved revision as the final mask when the disposition is not used.
- **FR-46** — The system shall show, for an opened result, the images with the mask, the measurements, the radiologist's findings when written, and the signed impression.
- **FR-52** — The system shall allow report export only for a signed-off case, by the radiologist who signed it or the stroke physician who ordered it, and shall offer no export before sign-off.
