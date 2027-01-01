"""Prepare the two supplied archives, then build per-DWI research candidates."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import time
from zipfile import ZipFile

import SimpleITK as sitk
from apps.ai_pipeline.pipeline.stage7 import LIU_SHA as LIU, MNI_SHA as MNI, _image, _register, same_grid
from .evaluate_stage7 import cases

SOURCE = Path("notes/report/model")
ROOT = Path(".cache/stage7-atlas")
NATIVE = ROOT / "native-v1"


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def prepare():
    mni = SOURCE / "mni_icbm152_nlin_sym_09a_nifti.zip"
    liu = SOURCE / "ArterialAtlas.nii"
    if digest(mni) != MNI or digest(liu) != LIU:
        raise ValueError("Atlas version changed. Verify the grid and label table before use.")
    with ZipFile(mni) as archive:
        for name in ("COPYING", "mni_icbm152_nlin_sym_09a/mni_icbm152_t2_tal_nlin_sym_09a.nii.gz",
                     "mni_icbm152_nlin_sym_09a/mni_icbm152_t1_tal_nlin_sym_09a_mask.nii.gz"):
            dest = ROOT / "icbm152_2009" / name
            dest.parent.mkdir(exist_ok=True, parents=True)
            dest.write_bytes(archive.read(name))
    atlas = ROOT / "Arterial_Atlas/data/Atlas_182/ArterialAtlas.nii"
    atlas.parent.mkdir(exist_ok=True, parents=True)
    shutil.copyfile(liu, atlas)
    NATIVE.mkdir(exist_ok=True, parents=True)


def run(*, start=1, prepared=False):
    if not prepared:
        prepare()
    sitk.ProcessObject.SetGlobalDefaultNumberOfThreads(3)
    os.environ.setdefault("UDA_ATLAS_MIN_DICE", "0.90")
    minimum = float(os.environ["UDA_ATLAS_MIN_DICE"])
    if not .90 <= minimum <= 1:
        raise ValueError("Invalid support overlap threshold")
    for n, (case, paths) in enumerate(cases(), 1):
        if n < start:
            continue
        key = digest(paths[0])
        dst = NATIVE / (key + ".nii.gz")
        meta = NATIVE / (key + ".json")
        if meta.is_file() and dst.is_file():
            old = json.loads(meta.read_text())
            if (old.get("sha256") == digest(dst) and old.get("min_support_dice") == minimum
                    and old.get("dwi_sha256") == key and old.get("status") == "registered_candidate"):
                continue
        t = time.monotonic()
        image = _image(paths[0])
        tmp = NATIVE / (key + ".tmp.nii.gz")
        try:
            mapped, result = _register(image, ROOT, tmp, match_spacing=True)
            if mapped is None and min(image.header.get_zooms()[:3]) >= 1.99:
                mapped, result = _register(image, ROOT, tmp)
            if mapped:
                if not same_grid(image, _image(mapped)):
                    raise ValueError("Native grid mismatch")
                mapped.replace(dst)
                result["sha256"] = digest(dst)
        except (RuntimeError, ValueError) as exc:
            result = {"status": "registration_failed", "error": str(exc)[:250]}
        result.update(case=case, dwi_sha256=key, mni=MNI, liu=LIU, min_support_dice=minimum)
        temp = meta.with_suffix(".tmp")
        temp.write_text(json.dumps(result, allow_nan=False))
        temp.replace(meta)
        print(n, case, result["status"], result.get("support_dice"), round(time.monotonic()-t,1), flush=True)


if __name__ == "__main__":
    run()
