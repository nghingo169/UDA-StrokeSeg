"""Stage 7 image measurements for an unsigned draft, separate from clinician findings."""
import hashlib
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory

import nibabel as nib
import numpy as np
from scipy.ndimage import map_coordinates


# Local development cache only. The key is the digest of the original DWI bytes.
NATIVE_CACHE = Path(__file__).resolve().parents[3] / ".cache/stage7-atlas/native-v1"
MNI_SHA = "53beb61866cf7baf24d623c386a1ec79e1587b6b8bc636e75e6ebd8503ee78d9"
LIU_SHA = "426f2c59577b4aba631b4b0e9d0c8fd27881930c754fdc46447a3847188534ba"


def _cached_candidate(folder, key):
    meta = folder / (key + ".json")
    if not meta.is_file():
        return None, {"status": "unavailable"}
    info = json.loads(meta.read_text())
    if (info.get("dwi_sha256") != key or info.get("mni") != MNI_SHA or info.get("liu") != LIU_SHA):
        raise ValueError("Atlas provenance mismatch")
    if info.get("status") != "registered_candidate":
        return None, {"status": info.get("status", "registration_failed"),
                      "support_dice": info.get("support_dice")}
    minimum = max(.90, float(info["min_support_dice"]), float(os.getenv("UDA_ATLAS_MIN_DICE", ".90")))
    if not minimum <= float(info["support_dice"]) <= 1:
        return None, {"status": "registration_needs_review", "support_dice": info["support_dice"]}
    path = folder / (key + ".nii.gz")
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != info["sha256"]:
            raise ValueError("Atlas integrity check failed")
    return path, {k: v for k, v in info.items() if k != "case"}


def _image(path):
    img = nib.squeeze_image(nib.load(path))
    if (len(img.shape) != 3 or not np.isfinite(img.affine).all()
            or abs(np.linalg.det(img.affine[:3, :3])) < 1e-8
            or not (img.header["qform_code"] or img.header["sform_code"])
            or img.header.get_xyzt_units()[0] not in ("mm", "unknown")):
        raise ValueError("Unusable image geometry")
    return img


def same_grid(a, b):
    return a.shape == b.shape and np.allclose(a.affine, b.affine, atol=1e-4, rtol=0)


def compare_signals(image, paths):
    """Sample only lesion voxels and matched reflected controls in physical space."""
    roi = np.asarray(image.dataobj) > 0
    if not roi.any():
        return {"status": "empty_mask"}
    if not paths or len(paths) != 3 or not all(paths):
        return {"status": "sources_unavailable"}
    dwi, adc, flair = map(_image, paths)
    if not same_grid(image, dwi):
        return {"status": "dwi_grid_mismatch"}
    axes = nib.aff2axcodes(image.affine)
    axis = next(i for i, code in enumerate(axes) if code in ("L", "R"))
    points = np.array(np.nonzero(roi))
    mirror = points.copy()
    mirror[axis] = roi.shape[axis] - 1 - points[axis]
    usable = ~roi[tuple(mirror)]
    result = {"status": "measured", "method": "paired_medians_image_midpoint_v1",
              "mask_voxels": int(points.shape[1]), "signals": {}}
    for name, source in zip(("dwi", "adc", "flair"), (dwi, adc, flair)):
        transform = np.linalg.solve(source.affine, image.affine)
        data = source.get_fdata(dtype=np.float32, caching="unchanged")
        def sample(coords):
            xyz = transform[:3, :3] @ coords + transform[:3, 3:4]
            return map_coordinates(data, xyz, order=1, mode="constant", cval=np.nan)
        a, b = sample(points), sample(mirror)
        valid = usable & np.isfinite(a) & np.isfinite(b) & (a > 0) & (b > 0)
        count = int(valid.sum())
        item = {"pairs": count}
        # Technical coverage guard only. No diagnostic cutoffs or inferred negatives.
        if count >= 8 and count * 2 >= len(valid):
            x, y = float(np.median(a[valid])), float(np.median(b[valid]))
            item.update(mask_median=x, reflected_median=y, ratio=round(x / y, 4))
        else:
            item["reason"] = "insufficient_paired_samples"
        result["signals"][name] = item
    ratios = [result["signals"][s].get("ratio") for s in ("dwi", "adc", "flair")]
    if None in ratios:
        result["status"] = "partial"
    else:
        d, a, f = ratios
        result["mismatch_review"] = ("dwi_higher_adc_lower_flair_not_higher"
                                     if d > 1 and a < 1 and f <= 1 else "review_required")
    return result


def _register(dwi, root, dest, *, match_spacing=False):
    """Notebook affine MI registration in physical coordinates. Labels use nearest neighbour."""
    import SimpleITK as sitk
    folder = root / "icbm152_2009/mni_icbm152_nlin_sym_09a"
    template = _image(folder / "mni_icbm152_t2_tal_nlin_sym_09a.nii.gz")
    brain = _image(folder / "mni_icbm152_t1_tal_nlin_sym_09a_mask.nii.gz")
    file = root / "Arterial_Atlas/data/Atlas_182/ArterialAtlas.nii"
    if not file.exists():
        file = root / "Arterial_Atlas/data/Atlas/ArterialAtlas.nii"
    labels = np.asarray(nib.load(file).dataobj).squeeze()
    if not same_grid(template, brain) or labels.shape != (182, 218, 182) or not np.isin(labels, np.arange(33)).all():
        raise ValueError("Unexpected Stage 7 template or atlas")
    fsl = np.array([[-1,0,0,90],[0,1,0,-126],[0,0,1,-72],[0,0,0,1]], float)

    def itk(data, affine):
        volume = sitk.GetImageFromArray(data.transpose(2, 1, 0))
        lps = np.diag([-1., -1., 1., 1.]) @ affine
        spacing = np.linalg.norm(lps[:3, :3], axis=0)
        volume.SetSpacing(tuple(spacing))
        volume.SetDirection(tuple((lps[:3, :3] / spacing).ravel()))
        volume.SetOrigin(tuple(lps[:3, 3]))
        return volume

    support = np.asarray(brain.dataobj) > 0
    fixed = itk(template.get_fdata(dtype=np.float32) * support, template.affine)
    # Avoid optimizing on a finer grid than the native 2 mm acquisition.
    # Keep the original 1 mm atlas and brain support for nearest-neighbour warping.
    if match_spacing and min(dwi.header.get_zooms()[:3]) >= 1.99:
        fixed = sitk.BinShrink(fixed, [2, 2, 2])
    raw = dwi.get_fdata(dtype=np.float32)
    moving = itk(raw, dwi.affine)
    reg = sitk.ImageRegistrationMethod()
    reg.SetNumberOfThreads(1)
    reg.SetMetricAsMattesMutualInformation(32)
    reg.SetMetricSamplingStrategy(reg.RANDOM)
    reg.SetMetricSamplingPercentage(0.2, 42)
    reg.SetInterpolator(sitk.sitkLinear)
    reg.SetOptimizerAsRegularStepGradientDescent(1., 1e-4, 300, relaxationFactor=0.5)
    reg.SetOptimizerScalesFromPhysicalShift()
    reg.SetShrinkFactorsPerLevel([2, 1, 1] if fixed.GetSpacing()[0] == 2 else [4, 2, 1])
    reg.SetSmoothingSigmasPerLevel([2, 1, 0])
    reg.SetInitialTransform(sitk.CenteredTransformInitializer(
        fixed, moving, sitk.AffineTransform(3), sitk.CenteredTransformInitializerFilter.MOMENTS))
    transform = reg.Execute(fixed, moving).GetInverse()
    origin = np.array(transform.TransformPoint((0., 0., 0.)))
    if np.linalg.det([transform.TransformPoint(tuple(v)) - origin for v in np.eye(3)]) <= 0:
        raise ValueError("Reflected registration")

    def warp(data, affine):
        aligned = sitk.Resample(itk(data.astype(np.uint8), affine), moving, transform,
                                sitk.sitkNearestNeighbor, 0)
        return sitk.GetArrayFromImage(aligned).transpose(2, 1, 0)

    mapped = warp(support, brain.affine) > 0
    valid = np.isfinite(raw) & (raw > 0)
    dice = float(2 * (mapped & valid).sum() / max(1, mapped.sum() + valid.sum()))
    # Operator-supplied QC threshold is required before accepting a candidate mapping.
    minimum = float(os.environ.get("UDA_ATLAS_MIN_DICE", "nan"))
    if not 0 < minimum <= dice:
        return None, {"status": "registration_needs_review", "support_dice": dice}
    nib.save(nib.Nifti1Image(warp(labels, fsl), dwi.affine), dest)
    return dest, {"status": "registered_candidate", "support_dice": dice,
                  "registration_spacing_mm": fixed.GetSpacing()[0], "min_support_dice": minimum}


def analyze(image, paths, atlas_path=None):
    from .clinical_output import _territory, UNKNOWN
    errors = (ValueError, OSError, RuntimeError, ImportError, TypeError, KeyError, AttributeError, nib.filebasedimages.ImageFileError,
              np.linalg.LinAlgError, EOFError)
    try:
        values = compare_signals(image, paths)
    except errors:
        values = {"status": "invalid_sources"}
    values["atlas"] = {"status": "unavailable"}
    if values["status"] == "empty_mask":
        values["atlas"] = {"status": "empty_mask"}
        return values, UNKNOWN
    try:
        with TemporaryDirectory() as tmp:
            if atlas_path is not None:
                values["atlas"] = {"status": "provided_native"}
            elif paths and paths[0] and values["status"] not in ("invalid_sources", "dwi_grid_mismatch"):
                dwi = _image(paths[0])
                if not same_grid(image, dwi):
                    return values, UNKNOWN
                folder = os.getenv("UDA_REGISTERED_ATLAS_DIR")
                root = os.getenv("UDA_ATLAS_ROOT")
                use_cache = not folder and not root and NATIVE_CACHE.is_dir()
                if folder or use_cache:
                    with open(paths[0], "rb") as handle:
                        digest = hashlib.file_digest(handle, "sha256").hexdigest()
                    if use_cache or Path(folder).resolve() == NATIVE_CACHE.resolve():
                        atlas_path, values["atlas"] = _cached_candidate(NATIVE_CACHE, digest)
                    else:
                        candidate = Path(folder) / (digest + ".nii.gz")
                        if candidate.is_file():
                            atlas_path = candidate
                            values["atlas"] = {"status": "provided_native", "dwi_sha256": digest}
                if atlas_path is None and root:
                    atlas_path, values["atlas"] = _register(dwi, Path(root), Path(tmp) / "labels.nii.gz")
            if atlas_path is not None:
                if not same_grid(image, _image(atlas_path)):
                    raise ValueError("Atlas grid mismatch")
                territory = _territory(np.asarray(image.dataobj) > 0, image, atlas_path, values["atlas"])
                values["atlas"]["territory"] = territory
                if territory == UNKNOWN:
                    values["atlas"]["status"] = "unresolved"
                return values, territory
    except errors:
        values["atlas"] = {"status": "registration_failed"}
    return values, UNKNOWN
