import base64
import gzip
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.schemas.mask_schema import MaskRevisionRequest
from app.services.mask_service import _decode_snapshot


def revision_request(mask: bytes, dimensions: tuple[int, int, int]) -> MaskRevisionRequest:
    return MaskRevisionRequest(
        expected_parent_mask_id=uuid4(),
        tool="Brush",
        revision_reason="Correct lesion boundary",
        gzip_base64=base64.b64encode(gzip.compress(mask)).decode("ascii"),
        dimensions=dimensions,
        voxel_spacing_mm=(1.0, 1.0, 1.0),
    )


def test_decode_snapshot_checks_geometry_and_computes_volume() -> None:
    compressed, mask, volume_ml = _decode_snapshot(revision_request(b"\x00\x01", (2, 1, 1)))

    assert gzip.decompress(compressed) == b"\x00\x01"
    assert mask == b"\x00\x01"
    assert volume_ml == 0.001


def test_decode_snapshot_rejects_wrong_binary_length() -> None:
    with pytest.raises(HTTPException) as exc_info:
        _decode_snapshot(revision_request(b"\x01", (2, 1, 1)))
    assert exc_info.value.status_code == 422
    assert "length does not match" in str(exc_info.value.detail)


def test_decode_snapshot_rejects_non_binary_values() -> None:
    with pytest.raises(HTTPException) as exc_info:
        _decode_snapshot(revision_request(b"\x00\x02", (2, 1, 1)))
    assert exc_info.value.status_code == 422
    assert "only binary values" in str(exc_info.value.detail)
