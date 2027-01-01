# Domain Adaptation · Test cases

[Setup, methods and evidence](../../README.md) · [Traceability](../../coverage.md)

## TC-UDA

P1 · EP · Not run · UC-06

**Setup and procedure** — Freeze source-only and adapted checkpoints and disjoint patient splits. Run both on the same held-out target cases without training on their labels. Verify split overlap is zero and native geometry matches. Report paired Dice and volume errors by site, separating empty references. No improvement claim without paired evidence.

**Expected results**

- **FR-18** — The system shall compute and return, for each processed case, a voxel-wise probability map, a binary lesion mask, total lesion volume in millilitres, connected-component lesion count, laterality, arterial territory, and processing status, and shall record in the case provenance the model version used.
- **FR-20** — The system shall map each predicted mask to the original image before computing lesion volume, using the original image geometry.
