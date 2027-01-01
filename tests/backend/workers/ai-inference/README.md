# Ai Inference · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-INFER

P0 · EP · Not run · UC-06

**Setup and procedure** — Run a fixed checkpoint on a de-identified native grid. Compare shape, affine and orientation to source. Repeat with a controlled zero prediction and a worker error. Only the successful runs return artifacts. Compare version to checkpoint manifest.

**Expected results**

- **FR-18** — The system shall compute and return, for each processed case, a voxel-wise probability map, a binary lesion mask, total lesion volume in millilitres, connected-component lesion count, laterality, arterial territory, and processing status, and shall record in the case provenance the model version used.
- **FR-19** — The system shall distinguish an inference failure (reason processing failed) from a valid empty prediction. When inference fails or the AI service is off, the study shall remain in the assigned radiologist's worklist with its AI status, and the case view shall state that no AI result is available.
- **FR-20** — The system shall map each predicted mask to the original image before computing lesion volume, using the original image geometry.
