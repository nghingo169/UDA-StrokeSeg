# Treatment Plans · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-RESULT

P0 · DT · Partial · UC-11, UC-12

TC-02 passed in tests/backend/test_imaging_access.py for pre-release orders, restricted drafts, consultation context and signed series retrieval. The order-live browser run verified byte-for-byte delivery and rendering of DWI, ADC and FLAIR before release and HTTP 403 for draft and mask access. The full independent two-account treatment-plan exercise remains separate.

**Setup and procedure** — Order two studies as physician P. Leave one unsigned. Compare list, original images, overlay, report and plan permissions for P and unrelated Q before and after release. Check that only the released snapshot supplies measurements.

**Expected results**

- **FR-44** — The system shall list for a stroke physician the MRI studies that physician ordered, grouped by patient, each with the status awaiting reading, result available, or handled.
- **FR-45** — Before sign-off, the ordering stroke physician shall have access only to the original image series. The signed-off result shall become available to that physician after sign-off.
- **FR-46** — The system shall show, for an opened result, the images with the mask, the measurements, the radiologist's findings when written, and the signed impression.

## TC-PLAN

P0 · UC · Not run · UC-13, UC-14, UC-15

**Setup and procedure** — On signed S1 save private comment C1, send distinct feedback F1 and record assessment A1 and plan P1. Reload S1 and S2. Verify persistence only on S1, delivery of F1 to its signer and unchanged report content.

**Expected results**

- **FR-53** — The system shall allow the stroke physician to add a free-text comment to an opened result, saved with its time and author and shown only to that stroke physician, and shall reject an empty comment.
- **FR-54** — The system shall allow the stroke physician to select Send feedback on a signed result and route the message to the radiologist responsible for that report.
- **FR-55** — The system shall allow the stroke physician to record a clinical assessment and a treatment plan with an opened result, and shall mark that study as handled only when the treatment plan has been recorded.
