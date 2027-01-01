# Studies · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-LIST

P0 · UC · Not run · UC-03, UC-04

**Setup and procedure** — Assign two studies to A and one to B. Open A’s worklist, select each status and open a row. Match case ID, status and modalities to the seed. Repeat with no assignments and check for an empty list.

**Expected results**

- **FR-21** — The system shall display to the radiologist, for every study assigned to them whether signed off or not, the clinical context, the QC results, and the source DWI, ADC, and FLAIR series slice by slice.
- **FR-41** — The system shall present the radiologist with a worklist of the studies assigned to them, showing for each its status, QC status, AI status, waiting time, and, for a failed study, the failure reason, together with the feedback sent by stroke physicians.
