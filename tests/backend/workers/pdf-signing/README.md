# Pdf Signing · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-EXPORT

P0 · DT · Not run · UC-16

**Setup and procedure** — As assigned reader and ordering physician export before and after sign-off. Repeat as IT. Compare authorized PDF text, review status, version and measurements to signed values. Repeat after correction. Check export events and absence of a draft watermark on released copies.

**Expected results**

- **FR-47** — The system shall export a signed-off case report in PDF containing processing metadata, the statement that the AI output is decision-support information and not an autonomous clinical diagnosis, and a report version identifier.
- **FR-48** — The system shall include in the exported report the radiologist's findings when written, the signed preliminary diagnostic impression, the signing radiologist, and the sign-off time.
- **FR-49** — The system shall include in the exported report the AI result disposition, the bound image version, and, when an AI result exists, the bound mask and model versions.
- **FR-50** — The system shall include in the exported report the lesion volume in millilitres, lesion count, and laterality, unless the AI result was not used or no AI result exists.
- **FR-51** — The system shall record each report export event.
- **FR-52** — The system shall allow report export only for a signed-off case, by the radiologist who signed it or the stroke physician who ordered it, and shall offer no export before sign-off.
