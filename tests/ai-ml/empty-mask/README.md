# Empty Mask · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-EMPTY

P0 · EP · Not run · UC-06

**Setup and procedure** — Compare an all-zero prediction, one positive voxel at 2×3×4 mm and a missing artifact. Expect 0 mL with a warning, 0.024 mL and unavailable measurements respectively. Never substitute zero for failure.

**Expected results**

- **FR-19** — The system shall distinguish an inference failure (reason processing failed) from a valid empty prediction. When inference fails or the AI service is off, the study shall remain in the assigned radiologist's worklist with its AI status, and the case view shall state that no AI result is available.
