# Local checkpoint inference demonstration

The scientific notebook trains the model offline. The [checkpoint loader](../../../apps/ai_pipeline/pipeline/inference/model_loader.py) verifies the digest when one is supplied. The [runner](../../../apps/ai_pipeline/pipeline/runner.py) accepts DWI, ADC, and FLAIR and writes a binary mask on the native DWI grid. The [dispatch worker](../../../apps/event_bus/workers/inference_dispatch_worker.py) uses a registered checkpoint digest and writes an AI draft with volume and component count. The worker stores default values for laterality and territory. These fields do not establish anatomical localization. Stage 7 runs separately in the notebook.

## Standalone public-case run

Run from the repository root with the inference dependencies installed. The example uses ISLES-2022 case sub-strokecase0001 on the CPU and writes a new file for comparison.

```powershell
python -m apps.ai_pipeline.pipeline.runner `
  --checkpoint notes\report\model\scientific-proposed-uda-strokeseg-best.pt `
  --sha256 e55d5fee7429bb9031d7b2289aa38346b4bf1c3fcaa260e20d03a39d5abb1592 `
  --device cpu `
  --dwi src\data\ISLES-2022\sub-strokecase0001\ses-0001\dwi\sub-strokecase0001_ses-0001_dwi.nii.gz `
  --adc src\data\ISLES-2022\sub-strokecase0001\ses-0001\dwi\sub-strokecase0001_ses-0001_adc.nii.gz `
  --flair src\data\ISLES-2022\sub-strokecase0001\ses-0001\anat\sub-strokecase0001_ses-0001_FLAIR.nii.gz `
  --output reproduced_prediction_sub-strokecase0001.nii.gz
```

The supplied checkpoint records condition proposed_uda_strokeseg, validation Dice 0.8015 at epoch 57, and threshold 0.40. The [saved prediction](demo-prediction-sub-strokecase0001.nii.gz) is an unsigned 8-bit binary mask with the original DWI affine and dimensions of 112 × 112 × 73. It contains 590 foreground voxels in 15 components with 26-neighbor connectivity. This is a technical input-to-mask check for one case. Held-out model accuracy and Stage 7 registration remain unverified.

## Database demonstration

The [local demo instructions](../../../README.md#local-checkpoint-to-mask-demo) describe registering the checkpoint, queueing the task, and loading a reviewable mask in the application. In the README’s helper and worker commands, point both checkpoint arguments to `notes/report/model/scientific-proposed-uda-strokeseg-best.pt`. The helper directly marks the checkpoint as deployed in the local demo database. The institutional approval workflow and complete database-to-viewer execution require their own verification.
