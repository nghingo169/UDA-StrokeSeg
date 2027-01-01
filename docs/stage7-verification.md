# Stage 7 verification

## What the system records

The regular worker, retained CPU worker and CLI measure the native binary mask. The worker stores its generated text in diagnostic_suggestion and saves mask-specific measurements under clinical_data.findings.automated_measurements on a primary result. The comparison branch leaves the active mask alone. Reviewed fields, including clinician-entered signal categories, stay separate. A saved revision replaces the generated measurements using the registered DWI geometry and verified local ISLES inputs.

The ratio is the median positive finite intensity inside the mask divided by the median at corresponding reflected positions. The reflection uses the image midpoint along the left–right axis. Coordinates map through the NIfTI affines, with linear interpolation. The comparison omits overlapping mask voxels and requires eight pairs and coverage of at least half the mask. These are technical sampling guards. Image asymmetry, oblique acquisition, poor registration, pathology on both sides or non-brain voxels can bias the comparison. Inspect the source images. A direction-of-change flag is only a review prompt. It cannot confirm mismatch, stroke age, hemorrhage, vessel occlusion, mass effect or ASPECTS.

## Local evaluation

Run `python -m ops.scripts.demo36.evaluate_stage7` from the repository root in the inference environment with the retained manifest, source files, checkpoint and ISLES references present. The evaluator checks input hashes, reuses intact predictions, updates the derived measurements, and compares each mask to its reference only after inference. To force fresh inference, select a fresh output directory in the evaluator. The reference masks and Dice scores never enter the local API index.

This run covered 60 retained cases. All 60 compressed predictions matched earlier artifacts byte-for-byte. Mean segmentation Dice was 0.748109 and median was 0.813852. Six scores were below 0.5. This cohort has no established independent holdout status. There were 57 full signal comparisons, one partial and two empty predictions. Replaying each unchanged mask through the revision path reproduced all 60 measurement records.

| ISLES case | Predicted voxels | Reference voxels | Overlap |
| --- | ---: | ---: | ---: |
| 0030 | 38 | 64 | 0 |
| 0117 | 0 | 6 | 0 |
| 0139 | 0 | 70 | 0 |
| 0151 | 7 | 0 | 0 |

The local API reads `artifacts/stage7-check/measurements.json` for matching original drafts only. It checks the selected task, artifact digest, checkpoint, source hashes, measurements and review state. The local index never modifies PostgreSQL. The cloud API ignores the index. No remote migration or deployment is included.

## Atlas inputs

Set `UDA_REGISTERED_ATLAS_DIR` to a trusted directory of native Liu level-1 label maps named `<DWI file SHA-256>.nii.gz`. The shape and affine must match the DWI. For on-demand registration, install SimpleITK, set `UDA_ATLAS_ROOT` to the notebook atlas root and provide a validated `UDA_ATLAS_MIN_DICE` for support overlap. Use the same configuration for the worker and revision service. Template files expected under the root are

- `icbm152_2009/mni_icbm152_nlin_sym_09a/mni_icbm152_t2_tal_nlin_sym_09a.nii.gz`
- `icbm152_2009/mni_icbm152_nlin_sym_09a/mni_icbm152_t1_tal_nlin_sym_09a_mask.nii.gz`
- `Arterial_Atlas/data/Atlas_182/ArterialAtlas.nii` with the notebook's 182 × 218 × 182 FSL geometry

The affine registration smoke test used a synthetic phantom. No clinical atlas was available for this run. A candidate territory still requires inspection of the registered overlay. Support overlap alone cannot validate an arterial territory.

## Verification limits

The isolated PostgreSQL tests need UDA_TEST_DATABASE_URL. The browser preflight needs permitted Chromium loopback access. Both checks remain outstanding. No gate or baseline was changed.
