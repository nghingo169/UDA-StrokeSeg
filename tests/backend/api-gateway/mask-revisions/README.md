# Mask Revisions · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-REV

P0 · ST · Not run · UC-07

**Setup and procedure** — A opens revision 1 in two tabs. Erase block B and save in tab one. Expect 1 mL. Save or sign from stale tab two and try an edit as B. Expect conflict on stale save (409), no new signature and unchanged revision 2. Inspect both histories.

**Expected results**

- **FR-27** — The system shall restrict editing and sign-off of a case to the radiologist to whom it is assigned under the assignment policy or a reassignment by the Head of Department.
- **FR-28** — The system shall record any change to the mask as a new immutable revision, retaining the original AI mask, the actor, the required revision reason, and the difference from the previous revision.
- **FR-29** — The system shall recompute the measurements that depend on a revised mask and regenerate the suggested impression from them.
- **FR-30** — The system shall reject a sign-off made on a superseded revision.
- **FR-43** — The system shall provide the radiologist with brush, eraser, and contour-editing controls to correct a displayed AI mask of a study that is not signed off, and shall save the corrected mask as a new revision, with a required revision reason.
