import base64
import gzip
import math
import zlib
from array import array
from io import BytesIO

from app.schemas.mask_schema import MAX_MASK_VOXELS, MaskGridReference


def validate_geometry(dimensions: tuple[int, int, int], spacing: tuple[float, float, float]) -> int:
    size = math.prod(dimensions)
    if any(axis < 1 for axis in dimensions) or size > MAX_MASK_VOXELS:
        raise ValueError("Mask dimensions are invalid or exceed the supported volume.")
    if any(not math.isfinite(axis) or axis <= 0 for axis in spacing):
        raise ValueError("Voxel spacing must contain three positive finite values.")
    return size


def validate_binary(mask: bytes, expected_voxels: int) -> None:
    if len(mask) != expected_voxels:
        raise ValueError("Mask snapshot length does not match its dimensions.")
    if mask.count(0) + mask.count(1) != expected_voxels:
        raise ValueError("Mask snapshot must contain only binary values 0 and 1.")


def decode_mask(encoded: str, encoding: str, expected_voxels: int) -> tuple[bytes, bytes]:
    try:
        payload = base64.b64decode(encoded, validate=True)
        if encoding == "gzip":
            with gzip.GzipFile(fileobj=BytesIO(payload)) as stream:
                mask = stream.read(expected_voxels + 1)
        else:
            mask = payload
    except (ValueError, OSError, EOFError, zlib.error) as error:
        raise ValueError("Invalid base64 or compressed mask data.") from error
    validate_binary(mask, expected_voxels)
    return payload, mask


def grid_matches(
    reference: MaskGridReference,
    dimensions: tuple[int, int, int],
    spacing: tuple[float, float, float],
    registered,
) -> bool:
    if not registered or not registered["dimensions"] or not registered["spacing"] or not registered["affine"]:
        return False
    affine = [value for row in registered["affine"] for value in row]
    return (
        reference.series_id == registered["series_id"]
        and reference.storage_object_id == registered["storage_object_id"]
        and reference.file_hash == (registered["file_hash"] or "").lower()
        and tuple(registered["dimensions"]) == dimensions
        and len(registered["spacing"]) == 3
        and all(math.isclose(actual, expected, rel_tol=0, abs_tol=1e-3)
                for actual, expected in zip(spacing, registered["spacing"]))
        and len(affine) == 16
        and all(math.isclose(actual, expected, rel_tol=0, abs_tol=1e-4)
                for actual, expected in zip(reference.affine, affine))
    )


def source_grid_matches(source, registered) -> bool:
    if source["dwi_grid"] is not None:
        return grid_matches(
            MaskGridReference.model_validate(source["dwi_grid"]),
            tuple(source["dimensions"]), tuple(source["voxel_spacing_mm"]), registered,
        )
    dimensions = source["dimensions"] or source["output_shape"]
    spacing = source["voxel_spacing_mm"] or source["output_spacing"]
    return (
        (dimensions is None or tuple(dimensions) == tuple(registered["dimensions"]))
        and (spacing is None or (
            len(spacing) == 3
            and all(math.isclose(actual, expected, rel_tol=0, abs_tol=1e-3)
                    for actual, expected in zip(spacing, registered["spacing"]))
        ))
    )


def voxel_volume_ml(affine: tuple[float, ...]) -> float:
    a, b, c, _, d, e, f, _, g, h, i, *_ = affine
    determinant = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
    if not math.isfinite(determinant) or abs(determinant) < 1e-8:
        raise ValueError("The DWI affine does not define a physical voxel volume.")
    return abs(determinant) / 1000


def measure_mask(mask: bytes, dimensions: tuple[int, int, int], voxel_ml: float) -> dict[str, int | float]:
    """Measure the binary snapshot with face-connected components on the DWI grid."""
    foreground = mask.count(1)
    cols, rows, depth = dimensions
    plane = cols * rows
    remaining = bytearray(mask)
    clusters = 0
    start = remaining.find(b"\x01")
    while start != -1:
        clusters += 1
        remaining[start] = 0
        stack = array("I", [start])
        while stack:
            index = stack.pop()
            z, offset = divmod(index, plane)
            y, x = divmod(offset, cols)
            neighbors = (
                index - 1 if x else -1, index + 1 if x + 1 < cols else -1,
                index - cols if y else -1, index + cols if y + 1 < rows else -1,
                index - plane if z else -1, index + plane if z + 1 < depth else -1,
            )
            for neighbor in neighbors:
                if neighbor >= 0 and remaining[neighbor]:
                    remaining[neighbor] = 0
                    stack.append(neighbor)
        start = remaining.find(b"\x01", start + 1)
    return {"volume_ml": round(foreground * voxel_ml, 6), "clusters": clusters, "foreground_voxels": foreground}
