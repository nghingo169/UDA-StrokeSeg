"""Independent reference geometries from TC-ALG-VOLUMETRY and Appendix G."""

from math import prod

import pytest

from app.services.mask_snapshot import measure_mask


@pytest.mark.parametrize(
    "depth, spacing, blocks, expected_ml, clusters",
    [
        (32, (2, 2, 4), [(10, 20)], 32.0, 1),
        (64, (1, 1, 1), [(10, 10), (30, 10)], 2.0, 2),
        (64, (1, 1, 1), [(10, 10)], 1.0, 1),
        (64, (1, 1, 1), [], 0.0, 0),
    ],
)
def test_native_volumetry(depth, spacing, blocks, expected_ml, clusters):
    dimensions = (128, 128, depth)
    mask = bytearray(prod(dimensions))
    for x, width in blocks:
        for z in range(10, 20):
            for y in range(10, 20):
                start = (z * 128 + y) * 128 + x
                mask[start:start + width] = bytes([1]) * width

    result = measure_mask(bytes(mask), dimensions, voxel_ml=prod(spacing) / 1000)
    assert result["foreground_voxels"] == sum(width * 100 for _, width in blocks)
    assert result["clusters"] == clusters
    assert abs(result["volume_ml"] - expected_ml) < 1e-6
