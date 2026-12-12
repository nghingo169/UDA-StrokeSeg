# Scientific UDA-StrokeSeg modules

This package is the import-safe Python extraction of
`notes/model/UDA_StrokeSeg_Rigorous_Scientific_Pipeline.ipynb`.

- `interfaces.py`: shared dependencies, configuration, device, and domain constants.
- `data.py`: download helpers, cohort partitioning, registration, preprocessing, and dataset class.
- `models.py`: 3D network, FDA transform, and training losses.
- `metrics.py`: segmentation and lesion-level metrics.
- `train.py`: single-condition training loop.
- `evaluate.py`: model evaluation and statistical analysis.
- `figures.py`: profiling, atlas/territory analysis, and clinical overlays.
- `publish.py`: clean result packaging.

Notebook-only execution blocks are deliberately excluded from module import time. Call the functions explicitly from a notebook, experiment runner, or CLI after configuring data paths and dependencies.

## Run a notebook checkpoint

Use a separate Python environment for the worker and install
`apps/ai_pipeline/requirements.txt`. From the repository root, run the model on
one study with its aligned DWI and ADC plus FLAIR. The command uses the notebook
preprocessing and threshold and writes a binary NIfTI on the original DWI grid.

```powershell
python -m apps.ai_pipeline.pipeline.runner --checkpoint path/to/scientific_proposed_uda_strokeseg_best.pt --dwi path/to/dwi.nii.gz --adc path/to/adc.nii.gz --flair path/to/flair.nii.gz --output path/to/predicted_mask.nii.gz
```

## Connect the worker to the app

1. Use an approved model version with the checkpoint's SHA-256 stored in
   `model_version.hyperparameters.checkpoint_sha256`. The worker verifies this
   hash before loading weights. Use the version UUID from
   `GET /api/v1/model-registry`.
2. Set `UDA_DATABASE_URL` in the worker environment to the target PostgreSQL
   database. Set `UDA_INFERENCE_ARTIFACT_DIR` in the API environment to the
   absolute artifact directory shared with the worker.
3. As IT, send `POST /api/v1/studies/{study_id}/inference` with
   `{"model_version_id": "<version UUID>"}` for a study linked to stored DWI,
   ADC and FLAIR. The endpoint returns the queued task ID.
4. Start the worker. Use `--input-root` for local files or
   `--source-base-url` for the corresponding object storage prefix.

```powershell
python -m apps.event_bus.workers.inference_dispatch_worker --checkpoint path/to/scientific_proposed_uda_strokeseg_best.pt --model-version-id <version-uuid> --input-root src/data/ISLES-2022 --artifact-dir path/to/inference-artifacts --artifact-base-url http://127.0.0.1:8000/api/v1/series/inference-artifacts --poll-seconds 5
```

Omit `--poll-seconds` to process one queued task and exit. A successful task
publishes an `AI_DRAFT` mask and a `LesionMeasurement` row. The existing series
endpoint returns the generated mask URL to the viewer.

For a hosted API with an ephemeral filesystem, run the worker and artifact
hosting on a separate host with persistent storage. Pass that host's public
artifact base URL to the worker.
