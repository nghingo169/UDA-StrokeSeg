"""Deterministic NIfTI-1 phantoms. Coordinates are x-fastest, in RAS order."""
import gzip
import hashlib
import math
import struct
from datetime import timedelta
from functools import lru_cache
from pathlib import Path

from .manifest import uid

DIMS = (128, 128, 32)
SPACING = (2, 2, 4)
MODALITIES = ("DWI", "ADC", "FLAIR")
AFFINE = [[2, 0, 0, -128], [0, 2, 0, -128], [0, 0, 4, -64], [0, 0, 0, 1]]


def key(identifier):
    return f"demo36/{identifier}.nii.gz"


def versions(n):
    if n < 9:
        return range(0)
    count = 3 if n in (25, 26) else 2 if n in (19, 20) or 27 <= n <= 30 else 1
    return range(1, count + 1)


def _write(assets, root, identifier, voxels, affine=AFFINE):
    header = bytearray(352)
    struct.pack_into("<i", header, 0, 348)
    struct.pack_into("<8h", header, 40, 3, *DIMS, 1, 1, 1, 1)
    struct.pack_into("<2h", header, 70, 2, 8)  # DT_UINT8
    struct.pack_into("<8f", header, 76, 1, *SPACING, 1, 1, 1, 1)
    struct.pack_into("<2f", header, 108, 352, 1)
    header[123] = 2  # mm
    header[148:162] = b"DEMO synthetic"
    struct.pack_into("<h", header, 254, 1)
    for axis in range(3):
        struct.pack_into("<4f", header, 280 + axis * 16, *affine[axis])
    header[344:348] = b"n+1\0"
    data = gzip.compress(header + voxels, compresslevel=2, mtime=0)
    path = root / key(identifier)
    with path.open("xb") as stream:
        stream.write(data)
    row = dict(path=path, size=len(data), sha256=hashlib.sha256(data).hexdigest(), affine=affine)
    assets[key(identifier)] = row
    return row


@lru_cache(maxsize=1)
def _phantom():
    """Shared tissue geometry with sequence-specific contrasts and cortical folds."""
    channels = [bytearray(math.prod(DIMS)) for _ in MODALITIES]
    for z in range(-15, 16):
        for y in range(-58, 59):
            for x in range(-48, 49):
                a = abs(x)
                r = (a/47)**2 + (y/57)**2 + (z/15)**2
                if r > 1:
                    continue
                fold = math.sin(a*.42 + math.sin(y*.21)*2 + z*.37) * math.cos(y*.33 + z*.6)
                texture = int(7*fold + 4*math.sin(x*y + z))
                if r > .94:
                    signal = (55, 72, 94)
                elif r > .88:
                    signal = (8, 13, 9)
                elif (a < 1 and abs(y) > 9) or r + .22*fold > .9:
                    signal = (26, 215, 20)
                elif ((a-6-.016*y*y)/4)**2 + (y/19)**2 + (z/4)**2 < 1:
                    signal = (30, 220, 17)
                elif r + .18*fold > .57:
                    signal = (128, 126, 150)
                else:
                    signal = (100, 105, 110)
                index = ((z+16)*128 + y+64)*128 + x+64
                for channel, value in zip(channels, signal):
                    channel[index] = max(1, value + texture)
    return channels


def _lesion(n, version):
    foreground = set()
    if n == 10:
        return foreground
    centers = [(64 + (-19 if n % 2 else 19), 49 + n*7 % 31, 13 + n % 7, 5 + n % 5 + version)]
    if n == 11:
        centers.append((87, 72, 17, 5))
    for cx, cy, cz, radius in centers:
        for z in range(cz-4, cz+5):
            for y in range(cy-radius, cy+radius+1):
                for x in range(cx-radius, cx+radius+1):
                    if (x-cx)**2 + .8*(y-cy)**2 + 6*(z-cz)**2 <= radius**2:
                        foreground.add((z*128+y)*128+x)
    return foreground


def _clusters(indices):
    # Lesions are wholly interior, so offsets cannot wrap at a volume edge.
    remaining = indices.copy()
    count = 0
    while remaining:
        stack = [remaining.pop()]
        count += 1
        while stack:
            index = stack.pop()
            for offset in (1, -1, 128, -128, 16384, -16384):
                if index+offset in remaining:
                    remaining.remove(index+offset)
                    stack.append(index+offset)
    return count


def stage(plan: dict, root: Path) -> dict:
    (root / "demo36").mkdir(parents=True, exist_ok=True)
    assets = {}
    for case in plan["cases"]:
        n = case["n"]
        lesion = _lesion(n, 1)
        for i, base in enumerate(_phantom(), 1):
            series = uid("series", f"{n}-{i}")
            image = base.copy()
            for index in lesion:
                image[index] = (224, 42, 185)[i-1] + base[index] % 20
            affine = [[-2, 0, 0, 126], *AFFINE[1:]] if i == 3 and n in (3, 4) else AFFINE
            scan = _write(assets, root, series, image, affine)
            if i == 1:
                grid = dict(series_id=str(series), storage_object_id=str(uid("storage", f"{n}-1")),
                            file_hash=scan["sha256"], affine=sum(affine, []))
        previous = set()
        for v in versions(n):
            indices = _lesion(n, v)
            mask = bytearray(math.prod(DIMS))
            for index in indices:
                mask[index] = 1
            row = _write(assets, root, uid("mask", f"{n}-{v}"), mask)
            volume = len(indices) * math.prod(SPACING) / 1000
            clusters = _clusters(indices)
            row.update(voxels=bytes(mask), grid=grid, volume_ml=volume, clusters=clusters,
                       at=case["at"] + timedelta(minutes=(3, 5, 20)[v-1]),
                       added=len(indices-previous), removed=len(previous-indices),
                       text=f"DEMO synthetic DWI segmentation contains {clusters} connected regions "
                            f"with a combined volume of {volume:.3f} mL.")
            previous = indices
    verify_assets(assets)
    return assets


def verify_assets(assets):
    for name, row in assets.items():
        path = row["path"]
        if (not path.is_file() or path.stat().st_size != row["size"]
                or hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]):
            raise ValueError(f"Missing or changed asset: {name}")
