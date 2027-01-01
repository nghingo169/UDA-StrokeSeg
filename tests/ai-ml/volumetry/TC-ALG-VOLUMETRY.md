# TC-ALG-VOLUMETRY: Native Space Gold Volume

* **Hệ thống:** ai-ml/volumetry
* **Ưu tiên:** P0
* **Nguồn:** `notes/UIUX/testing_uiux.md` §4

## Fixture
* Grid `128 x 128 x 32`
* Spacing `2.0 x 2.0 x 4.0 mm` → voxel `0.016 mL`
* `2000` lesion voxels → **32.000 mL**
* Cluster count = 1

## Tolerance
Sai số `< 1e-6 mL`.

## Procedure

1. Fill one contiguous 20 × 10 × 10 block in a zero-valued binary grid.
2. Run [native volumetry](../../clinical_golden/test_native_volumetry.py) and compare the voxel count, volume and connected components to the fixture.
3. Repeat with the two 1 mm cubes from [Appendix G](../../acceptance.md), remove one, then both. Expect 2, 1, 0 mL and 2, 1, 0 components.

[Recorded run](../../reports/execution-logs/TR-20261216-local.md) covers the server measurement function only.
