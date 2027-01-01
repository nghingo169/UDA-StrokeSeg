"""Run a scientific UDA-StrokeSeg checkpoint on DWI, ADC and FLAIR."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from uuid import uuid4

import nibabel as nib
import numpy as np
from scipy import ndimage

from ..scientific_strokeseg.data import TargetMaskVault, brain_crop_slices, preprocess_case_rigorous
from ..scientific_strokeseg.metrics import remove_small_components
from typing import TYPE_CHECKING
if TYPE_CHECKING:
    from .inference.model_loader import LoadedModel


def restore_native_mask(
    prediction: np.ndarray,
    brain_mask: np.ndarray,
    canonical: nib.Nifti1Image,
    native: nib.Nifti1Image,
) -> np.ndarray:
    source, patch = brain_crop_slices(brain_mask, prediction.shape)
    isotropic = np.zeros(brain_mask.shape, dtype=np.uint8)
    isotropic[source] = prediction[patch]
    native_shape = canonical.shape[:3]
    # scipy.zoom in the notebook aligns the first and last voxel centers.
    scale = [(model_size - 1) / (native_size - 1) for native_size, model_size in zip(native_shape, isotropic.shape)]
    canonical_mask = ndimage.affine_transform(
        isotropic, np.diag(scale), output_shape=native_shape, order=0, mode="nearest"
    )
    orientation = nib.orientations.ornt_transform(
        nib.orientations.io_orientation(canonical.affine),
        nib.orientations.io_orientation(native.affine),
    )
    return nib.orientations.apply_orientation(canonical_mask, orientation)


def run_inference(model: LoadedModel, dwi: Path, adc: Path, flair: Path, output: Path) -> dict:
    import torch
    native, canonical, prepared = prepare_images(model, dwi, adc, flair, output)
    probability = predict(model, prepared["image"])
    return write_prediction(model, native, canonical, prepared, probability, output)


def prepare_images(model, dwi, adc, flair, output):
    inputs = (dwi, adc, flair)
    if not output.name.endswith(".nii.gz") or output.resolve() in {path.resolve() for path in inputs}:
        raise ValueError("The output must be a separate .nii.gz file.")

    volumes = [nib.load(path) for path in inputs]
    for path, volume in zip(inputs, volumes):
        if (
            len(volume.shape) < 3 or any(size < 2 for size in volume.shape[:3])
            or any(size != 1 for size in volume.shape[3:])
            or not np.isfinite(volume.affine).all()
            or abs(np.linalg.det(volume.affine[:3, :3])) < 1e-8
        ):
            raise ValueError(f"{path.name} must be a 3D volume with a valid physical affine.")
        if volume.header.get_xyzt_units()[0] not in {"mm", "unknown"}:
            raise ValueError(f"{path.name} has a spatial unit unsupported by the checkpoint.")
    native = volumes[0]
    canonical = nib.as_closest_canonical(native)
    adc_grid = nib.as_closest_canonical(volumes[1])
    if canonical.shape[:3] != adc_grid.shape[:3] or not np.allclose(canonical.affine, adc_grid.affine, atol=0.01, rtol=0):
        raise ValueError("ADC and DWI must be aligned before running the notebook checkpoint.")

    _, prepared = preprocess_case_rigorous({
        "case_id": dwi.name,
        "domain": "inference",
        "uda_split": "inference",
        "dwi_path": dwi,
        "adc_path": adc,
        "flair_path": flair,
    }, model.preprocessing, TargetMaskVault())

    return native, canonical, prepared


def predict(model, image):
    import torch
    inputs_tensor = torch.from_numpy(image).to(device=model.device, dtype=torch.float32).unsqueeze(0)
    with torch.inference_mode():
        return model.network(inputs_tensor).sigmoid()[0, 0].cpu().numpy()


def write_prediction(model, native, canonical, prepared, probability, output):
    if not np.isfinite(probability).all():
        raise ValueError("The checkpoint returned non-finite probabilities.")
    binary = (probability >= model.threshold).astype(np.uint8)
    binary &= prepared["brain_mask"]
    binary = remove_small_components(binary, model.preprocessing.min_lesion_volume_ml, model.preprocessing.target_spacing)
    mask = restore_native_mask(binary, prepared["brain_mask_phys"], canonical, native)
    header = native.header.copy()
    header.set_data_dtype(np.uint8)
    image = nib.Nifti1Image(mask, native.affine, header)
    image.header.set_slope_inter(1, 0)

    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_name(f".{uuid4().hex}.nii.gz")
    try:
        nib.save(image, temporary)
        temporary.replace(output)
    finally:
        temporary.unlink(missing_ok=True)

    foreground = int(np.count_nonzero(mask))
    _, cluster_count = ndimage.label(mask, structure=ndimage.generate_binary_structure(3, 1))
    voxel_volume_ml = abs(np.linalg.det(native.affine[:3, :3])) / 1000
    voxel_spacing_mm = native.header.get_zooms()[:3]
    return {
        "shape": list(mask.shape),
        "voxel_spacing_mm": [round(float(value), 6) for value in voxel_spacing_mm],
        "lesion_voxels": foreground,
        "lesion_volume_ml": round(float(foreground * voxel_volume_ml), 6),
        "cluster_count": int(cluster_count),
        "condition": model.condition,
        "threshold": model.threshold,
        "checkpoint_sha256": model.sha256,
        "smoke_test": model.smoke_test,
    }


def main() -> None:
    from .inference.model_loader import load_model
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkpoint", required=True, type=Path)
    parser.add_argument("--sha256", help="Expected checkpoint SHA-256")
    parser.add_argument("--device", default="auto")
    for sequence in ("dwi", "adc", "flair", "output"):
        parser.add_argument(f"--{sequence}", required=True, type=Path)
    args = parser.parse_args()
    model = load_model(args.checkpoint, args.device, args.sha256)
    result = run_inference(model, args.dwi, args.adc, args.flair, args.output)
    from .clinical_output import enrich
    result = enrich(args.output, result, source_paths=(args.dwi, args.adc, args.flair))
    print(json.dumps({"output": str(args.output), **result}, indent=2))


if __name__ == "__main__":
    main()
