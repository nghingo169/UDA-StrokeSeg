from __future__ import annotations

from dataclasses import dataclass
from hashlib import file_digest
from math import isfinite
from pathlib import Path

import torch

from ...scientific_strokeseg.interfaces import ScientificPipelineConfig
from ...scientific_strokeseg.models import ScientificStrokeNet3D


@dataclass(frozen=True)
class LoadedModel:
    network: ScientificStrokeNet3D
    preprocessing: ScientificPipelineConfig
    threshold: float
    condition: str
    sha256: str
    device: torch.device
    smoke_test: bool


def load_model(path: Path, device: str = "auto", expected_sha256: str | None = None) -> LoadedModel:
    if device == "auto":
        device = "cuda" if torch.cuda.is_available() else "cpu"
    target_device = torch.device(device)
    with path.open("rb") as stream:
        checksum = file_digest(stream, "sha256").hexdigest()
        if expected_sha256 is not None and checksum != expected_sha256.lower():
            raise ValueError("Checkpoint SHA-256 does not match the configured model version.")
        stream.seek(0)
        checkpoint = torch.load(stream, map_location="cpu", weights_only=True)

    weights = checkpoint["state_dict"]
    network = ScientificStrokeNet3D(
        in_channels=3,
        base_filters=weights["enc1.conv1.weight"].shape[0],
        proj_dim=weights["proj_head.0.weight"].shape[0],
    )
    network.load_state_dict(weights, strict=True)
    network.eval().to(target_device)
    threshold = float(checkpoint["opt_threshold"])
    if not 0 < threshold < 1:
        raise ValueError("Checkpoint segmentation threshold must be between zero and one.")

    options = checkpoint.get("preprocessing", {})
    defaults = ScientificPipelineConfig()
    patch_size = tuple(options.get("patch_size", defaults.patch_size))
    spacing = tuple(options.get("target_spacing", defaults.target_spacing))
    percentiles = tuple(options.get("clip_percentiles", defaults.clip_percentiles))
    min_volume = float(options.get("min_lesion_volume_ml", defaults.min_lesion_volume_ml))
    if len(patch_size) != 3 or any(type(size) is not int or size < 16 or size % 8 for size in patch_size):
        raise ValueError("Checkpoint patch dimensions must be multiples of eight and at least 16.")
    if len(spacing) != 3 or any(not isfinite(value) or value <= 0 for value in spacing):
        raise ValueError("Checkpoint voxel spacing must contain three positive finite values.")
    if len(percentiles) != 2 or not 0 <= percentiles[0] < percentiles[1] <= 100:
        raise ValueError("Checkpoint intensity percentiles are invalid.")
    if not isfinite(min_volume) or min_volume < 0:
        raise ValueError("Checkpoint minimum lesion volume is invalid.")
    preprocessing = ScientificPipelineConfig(
        patch_size=patch_size,
        target_spacing=spacing,
        clip_percentiles=percentiles,
        min_lesion_volume_ml=min_volume,
    )
    return LoadedModel(
        network, preprocessing, threshold, checkpoint["condition"], checksum, target_device, checkpoint.get("smoke_test") is True
    )

