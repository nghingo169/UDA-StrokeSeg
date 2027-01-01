"""Offline retained-cohort check. Never enqueue jobs or modify clinical records."""
import hashlib
import json
from pathlib import Path

import nibabel as nib
import numpy as np

ROOT = Path(".cache/scientific-60")
OUT = Path("artifacts/stage7-check/retained")
SHA = "e55d5fee7429bb9031d7b2289aa38346b4bf1c3fcaa260e20d03a39d5abb1592"


def cases():
    rows = json.loads((ROOT / "baseline.json").read_text())["inputs"]
    for study in sorted({r["study_id"] for r in rows}):
        group = [r for r in rows if r["study_id"] == study]
        series = {r["sequence_type"]: r for r in group}
        if len(group) != 3 or set(series) != {"DWI", "ADC", "FLAIR"}:
            raise ValueError("Ambiguous study")
        paths = []
        for modality in ("DWI", "ADC", "FLAIR"):
            row = series[modality]
            path = ROOT / "inputs" / row["object_key"]
            if not path.resolve().is_relative_to((ROOT / "inputs").resolve()) or hashlib.sha256(path.read_bytes()).hexdigest() != row["file_hash"]:
                raise ValueError("Unverified input")
            paths.append(path)
        case = paths[0].name.split("_")[0]
        if not all(path.name.startswith(case + "_") for path in paths):
            raise ValueError("Mixed series")
        yield case, paths


def evaluate():
    import torch
    from apps.ai_pipeline.pipeline.clinical_output import enrich
    from apps.ai_pipeline.pipeline.inference.model_loader import load_model
    from apps.ai_pipeline.pipeline.runner import run_inference
    torch.set_num_threads(3)
    model = load_model(Path("notes/report/model/scientific-proposed-uda-strokeseg-best.pt"), "cpu", SHA)
    for case, paths in cases():
        folder = OUT / case
        folder.mkdir(exist_ok=True, parents=True)
        mask = folder / "mask.nii.gz"
        saved = folder / "metrics.json"
        result = json.loads(saved.read_text()) if saved.exists() else {}
        hashes = [hashlib.sha256(p.read_bytes()).hexdigest() for p in paths]
        if (result.get("checkpoint_sha256") != SHA or not mask.exists()
                or result.get("mask_sha256") != hashlib.sha256(mask.read_bytes()).hexdigest()
                or result.get("input_sha256", hashes) != hashes):
            result = run_inference(model, *paths, mask)
        result["input_sha256"] = hashes
        result = enrich(mask, result, source_paths=paths)
        # Read references only after inference, never as a model input.
        ref = next((Path("src/data/ISLES-2022/derivatives") / case).rglob("*_msk.nii.gz"))
        a, b = nib.load(mask), nib.load(ref)
        if a.shape != b.shape or not np.allclose(a.affine, b.affine, atol=1e-4, rtol=0):
            raise ValueError("Incompatible reference")
        pred, truth = (np.asarray(img.dataobj) > 0 for img in (a,b))
        total = int(pred.sum() + truth.sum())
        result["reference_dice"] = float(2 * (pred & truth).sum() / total) if total else None
        result["mask_sha256"] = hashlib.sha256(mask.read_bytes()).hexdigest()
        temp = saved.with_suffix(".tmp")
        temp.write_text(json.dumps(result, allow_nan=False))
        temp.replace(saved)
        print(case, result["reference_dice"], flush=True)


def publish_local_index():
    """Bind local measurements to the original artifact AND all three source hashes."""
    import statistics
    index = {}
    scores = []
    for case, paths in cases():
        folder = OUT / case
        data = json.loads((folder / "metrics.json").read_text())
        digest = hashlib.sha256((folder / "mask.nii.gz").read_bytes()).hexdigest()
        hashes = [hashlib.sha256(p.read_bytes()).hexdigest() for p in paths]
        if (data["mask_sha256"] != digest or data["checkpoint_sha256"] != SHA
                or data["input_sha256"] != hashes or digest in index):
            raise ValueError("Invalid or ambiguous prediction")
        index[digest] = dict(checkpoint=SHA, inputs=dict(zip(("DWI", "ADC", "FLAIR"), hashes)),
                             measurements=data["automated_measurements"], suggestion=data["suggested_text"])
        if data["reference_dice"] is not None:
            scores.append(data["reference_dice"])
    if len(index) != 60:
        raise ValueError("Incomplete retained cohort")
    dest = OUT.parent / "measurements.json"
    temp = dest.with_suffix(".tmp")
    temp.write_text(json.dumps(index, allow_nan=False), encoding="utf-8")
    temp.replace(dest)
    print("Dice", len(scores), statistics.mean(scores), statistics.median(scores))


if __name__ == "__main__":
    evaluate()
    publish_local_index()
