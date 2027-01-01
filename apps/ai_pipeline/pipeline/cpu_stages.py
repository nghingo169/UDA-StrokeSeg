"""Run full-volume FP32 inference without loading ITK and PyTorch concurrently."""
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from types import SimpleNamespace


def invoke(stage, *args):
    env = {**os.environ, "UDA_INFERENCE_STAGE": "network" if stage in ("network", "check") else "image"}
    subprocess.run([sys.executable, "-m", "apps.ai_pipeline.pipeline.cpu_stages", stage,
                    *map(str, args)], env=env, check=True, timeout=300)


def check(checkpoint, sha):
    with TemporaryDirectory() as folder:
        invoke("check", folder, checkpoint, sha)
        return SimpleNamespace(**json.loads((Path(folder)/"model.json").read_text()))


def infer(checkpoint, model, paths, output):
    with TemporaryDirectory() as folder:
        prefix = Path(folder)
        (prefix/"model.json").write_text(json.dumps(vars(model)))
        invoke("prepare", folder, *paths, output)
        invoke("network", folder, checkpoint, model.sha256)
        invoke("finish", folder, *paths, output)
        return json.loads((prefix/"metrics.json").read_text())


def run(stage, directory, *args):
    import numpy as np
    root = Path(directory)
    if stage in ("network", "check"):
        import torch
        from .inference.model_loader import load_model
        torch.set_num_threads(2)
        model = load_model(Path(args[0]), "cpu", args[1])
        if model.smoke_test or model.condition != "proposed_uda_strokeseg":
            raise ValueError("Expected the registered scientific checkpoint")
        if stage == "check":
            fields = ("target_spacing","patch_size","clip_percentiles","min_lesion_volume_ml")
            metadata = {key:getattr(model,key) for key in ("condition","threshold","sha256","smoke_test")}
            metadata["preprocessing"] = {k:getattr(model.preprocessing,k) for k in fields}
            (root/"model.json").write_text(json.dumps(metadata))
            return
        image = np.load(root/"tensor.npy", allow_pickle=False)
        with torch.inference_mode():
            tensor = torch.from_numpy(image).float().unsqueeze(0)
            probability = model.network(tensor).sigmoid()[0,0].numpy()
        np.save(root/"probability.npy",probability)
        return

    import nibabel as nib
    from .runner import prepare_images, write_prediction
    model = SimpleNamespace(**json.loads((root/"model.json").read_text()))
    model.preprocessing = SimpleNamespace(**model.preprocessing)
    if stage == "prepare":
        _, _, data = prepare_images(model, *map(Path,args))
        np.save(root/"tensor.npy",data["image"])
        np.savez(root/"grids.npz",brain_mask=data["brain_mask"],brain_mask_phys=data["brain_mask_phys"])
    elif stage == "finish":
        from .clinical_output import enrich
        native = nib.load(args[0])
        output = Path(args[3])
        with np.load(root/"grids.npz",allow_pickle=False) as grids:
            metrics = write_prediction(model,native,nib.as_closest_canonical(native),grids,
                                       np.load(root/"probability.npy",allow_pickle=False),output)
        (root/"metrics.json").write_text(json.dumps(enrich(output, metrics, source_paths=args[:3])))
    else:
        raise ValueError(stage)


if __name__ == "__main__":
    run(*sys.argv[1:])
    if sys.platform == "linux":
        import resource
        print(sys.argv[1],"peak MiB",resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024,flush=True)
