"""Empty mask must warn at 0.000 ml - no silent pass."""

import pytest

from app.services.mask_snapshot import measure_mask


@pytest.mark.parametrize(
    ("mask", "volume_ml", "clusters", "foreground"),
    [
        (bytes(8), 0.0, 0, 0),
        (b"\x01" + bytes(7), 0.024, 1, 1),
    ],
)
def test_mask_measurements(mask, volume_ml, clusters, foreground):
    measured = measure_mask(mask, dimensions=(2, 2, 2), voxel_ml=0.024)

    assert measured["volume_ml"] == pytest.approx(volume_ml)
    assert measured["clusters"] == clusters
    assert measured["foreground_voxels"] == foreground
