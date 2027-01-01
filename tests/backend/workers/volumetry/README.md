# Volumetry · Test cases

[Setup, methods and evidence](../../../README.md) · [Traceability](../../../coverage.md)

## TC-GOLD

P0 · BVA · Not run · UC-07

**Setup and procedure** — Run tests/clinical_golden. Compare 2,000 connected voxels at 2×2×4 mm with two separate 1,000-voxel cubes at 1 mm isotropic. Expect 32 mL in one component versus 2 mL in two.

**Expected results**

- **FR-18** — The system shall compute and return, for each processed case, a voxel-wise probability map, a binary lesion mask, total lesion volume in millilitres, connected-component lesion count, laterality, arterial territory, and processing status, and shall record in the case provenance the model version used.
- **FR-29** — The system shall recompute the measurements that depend on a revised mask and regenerate the suggested impression from them.
