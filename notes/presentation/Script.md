# UDA-StrokeSeg defense script

Use the 51-slide talk or stop at slide 51 in the full deck. The schedule is a rehearsal target. Allow pauses for figures and a live demonstration. Speaker assignments are suggestions. Stop by 19:15 to keep 45 seconds in reserve.

## Nghi  -  0:00–3:25  -  The clinical question

### 1. Opening
Good morning, members of the council. We are Nghi, Thien and Ngan. Under the supervision of Associate Professor Vo Thi Ngoc Chau, we are developing UDA-StrokeSeg, a research prototype for reviewing acute ischemic stroke MRI.

### 2. Overview
We will follow one decision through the project. First, how do we produce a proposed lesion contour? Then, how can a physician know which contour the radiologist actually approved? We will spend the last part on how we plan to test both answers.

### 3. Acute ischemic stroke and MRI
These images show the same slice in three MRI sequences. Look at the bright region on DWI and find the corresponding dark area on the ADC map. Now compare it with FLAIR. To estimate lesion volume, the reader has to trace the boundary across slices. What happens to that estimate if the reader corrects the contour?

### 4. Existing problems
These are published results from Alis and colleagues. Each model was trained on scans from one MRI vendor. The filled dot shows its median Dice on the same vendor, and the open dot shows its score on the other vendor before fine-tuning. A Dice score of one means perfect overlap with the expert mask. Model A fell from 0.858 to 0.734, and B from 0.857 to 0.756. That loss of overlap motivates our cross-center evaluation.

### 5. Motivation
A hospital may have many scans and few expert contours. Unsupervised domain adaptation lets us use the images during training without fitting to their target masks. A radiologist still needs to check for missed lesions, and we need a way to keep the original mask when the reader corrects it.

### 6. Introduction
The first image tells us that a lesion is present. The box in the middle tells us roughly where it is. On the right, the reference contour shows the level of detail we need to estimate volume. Our model proposes a mask, and a radiologist reviews it before signing the report.

### 7. Objectives
Our research objective is a controlled comparison of seven training conditions. For the software, we want a reader to correct a contour without losing their own report text. At release, we want the physician to retrieve the same evidence that the reader approved.

### 8. Significance
Suppose the radiologist corrects a contour after signing a report. The physician should still be able to recover the earlier mask and its measurements. On the research side, we compare the same scans across configurations. A smaller boundary error can coincide with a larger volume error. To explain that difference, we need to separate the effect of sampling from the loss itself.

### 9. Research problems
Slice thickness changes the physical meaning of a voxel. Image appearance also changes, but we want to preserve quantitative diffusion information. At a lesion edge, even the background examples we choose during training may matter. Finally, a revised finding needs a history.

### 10. Research questions
The first question compares the full model with baselines. The next two ask what changes when we remove Fourier transfer or the contrastive component. The fourth asks whether we can enforce access and retrieve the signed mask. Thien will explain how we separated the data.

## Thien  -  3:25–5:25  -  Evidence and positioning

### 11. Data
The counts add up to 246 studies. D1 supplies 118 labeled training scans and 29 validation scans. We divide the 54 D3 scans into 37 for adaptation and 17 for testing. We leave all 45 D2 scans outside adaptation to test a different FLAIR acquisition. Only the supervised reference fits to target labels.

### 12. Clinical scope
The evidence comes from public scans and simulated services. We can test whether a mask aligns and whether access rules work. We cannot estimate patient benefit or claim readiness for hospital use from those tests.

### 13. Scientific studies
Two choices came directly from prior work. Self-ensembling gives us a Mean Teacher comparator. Fourier adaptation gives us a way to change appearance while retaining the source phase. We keep ADC unchanged. Unlike a source-free setting, we have access to the labeled source cohort.

### 14. Related systems
RapidAI illustrates perfusion assessment, Brainomix illustrates reviewing MRI sequences together, and Viz illustrates sharing perfusion results. Their tasks and data differ. We use them to understand workflow choices. We have no head-to-head performance comparison.

### 15. Positioning
Our contribution is to connect a controlled segmentation experiment to a review process where a correction can be traced to a release. A product description alone cannot establish whether another system supports every step. Nghi will now follow one study through our proposed design.

## Nghi  -  5:25–9:40  -  The proposed system

### 16. System boundary
The imaging service sends the MRI series under a single study identifier. Our service checks that the sequences belong together before it requests a draft. Clinical staff retain responsibility for interpreting the images and deciding what happens next.

### 17. Clinical workflow
Follow the radiologist’s lane. A completed prediction leads to review. If it is overdue, the reader needs access to the original images and a manual route. Both routes end with the same responsibility for sign-off.

### 18. Requirements
For example, an incomplete set of images should stay out of the inference queue. An old edit should never overwrite a newer one. The numbers here are acceptance targets. We will show exactly what the timing tests measured.

### 19. Alternatives
Running inference inside the request would be simpler, but would tie the reader to the duration of that request. We queue the job. Keeping every revision also costs storage. That cost buys us the ability to retrieve the exact evidence behind an earlier release.

### 20. Technology stack for the proposed system
Cornerstone3D keeps contours aligned with the MRI while a separate PyTorch worker processes the study. FastAPI checks access. PostgreSQL records the job and the approved revision. Object keys link each scan to its files, and the SQL registry identifies the model checkpoint. Kafka is part of the proposed event architecture. The watchdog flags overdue jobs so a reader can proceed manually.

### 21. Architecture
Follow the request from the reading station to the API, then down to the inference worker.

### 22. Study processing and clinical review
Start at the browser, follow its request to the API, then follow the queued job to the worker. The result comes back with a study identifier. The design separates a potentially slow computation from the interactive review session.

### 23. Database design
Start at Study in the middle. Follow its links to the patient, MRI series and mask revisions.

### 24. One account can hold several roles
The user role table links one account to several roles. The session belongs to the account, so a clinician can use one session across roles.

### 25. Each study links a patient, scanner and MRI series
Start with the study in the center. It links the patient to a scanner and site. Each series points to the stored images.

### 26. Each inference task records the model version
The inference task tells us which model produced a draft. The adaptation record connects the source and target versions.

### 27. Each mask revision retains its measurement history
Follow the parent mask ID back to the earlier contour. A mask ID and measurement number identify the measurements behind a suggestion.

### 28. The signed report identifies the approved mask
The report identifies the signer and approved mask. Consultation members and minutes document the discussion separately from the release.

### 29. Audit events refer to the original study
Several actions can refer to the same study ID. This preserves an audit history without duplicating the MRI data.

### 30. Study records and mask revisions
The study identifier connects the images to the clinical record. Each correction creates a distinct revision. The report references the approved revision so the physician can retrieve the evidence used at sign-off.

### 31. Saving a mask revision
Follow the edit from the reading station to the service that checks the parent mask.

### 32. Revision checks and measurement updates
The service compares the submitted revision with the current revision. If another reader has already saved a change, the system preserves that edit and asks the radiologist to review the conflict.

### 33. Report release
This sequence starts with radiologist approval and ends when the physician retrieves the report.

### 34. Report signing and retrieval
The radiologist checks the measurements and approves a specific revision. The physician then receives that version. We will verify this association across separate sessions in the graduation project.

### 35. Machine learning task
For each voxel, the model answers a binary question. Does this voxel belong to the lesion? We learn from labeled source scans and adapt with unlabeled target images offline. At review time the worker uses a fixed checkpoint and maps the draft back to the original diffusion image.

### 36. Revision conflict
Suppose two sessions open revision one. The first saves revision two. The second still refers to revision one, so the service returns a conflict. The reader must reload. If the assigned radiologist signs revision two, the physician should retrieve revision two even after a later correction.

### 37. Implementation
The upper row shows offline training. For the integration test, we followed the lower row with ISLES 2022 case 0002. We retrieved the original images and the predicted mask through an authenticated request and checked the overlay across all three sequences. Thien will now discuss how accurately the mask matched the expert reference.

## Thien  -  9:40–11:30  -  Model evaluation

### 38. Boundary error
Read the first and last rows together. We compute a 95th-percentile boundary distance for each case, then average across 17 studies. It was 19.51 millimeters for source-only training and 8.74 for full UDA. Lesion F1 also increased. None of the 20 non-oracle tests crossed the five percent threshold after Holm correction. We treat these as observed differences.

### 39. Ablations
Removing Fourier transfer raised mean boundary distance to 12.90 millimeters. Removing the contrastive component had a different effect. Dice rose to 0.8005 and volume error fell to 1.414 milliliters, while boundary distance rose by 2.51 millimeters. We should keep both candidates for further testing.

### 40. Lesion examples
Look at the last row. Yellow shows agreement, green shows missed tissue and red shows additional predictions. A large region can dominate Dice even if a separate focus is missed. Looking across slices is essential to explain an individual error. Ngan will now cover what we tested in the software.

## Ngan  -  11:30–13:15  -  Limits and conclusion

### 41. System tests
The 15 scenarios cover individual behaviors, with the checkpoint result retained from an earlier run. The compressed workload produced a draft p95 of about 28 seconds. The 82.5 millisecond measurement covers a synthetic slice label update. Neither measurement establishes full-day performance or full image repaint time.

### 42. Limitations
We have one dataset and a small target test set. We also removed two training choices together. On the software side, feedback currently points to a study. When a study has two releases, that is ambiguous. We still need representative users to try the workflow unaided.

### 43. Conclusion
Recall the volume estimate from the opening example. The physician should see the mask linked to the signed release, even when a newer draft exists. We have demonstrated parts of that path. The remaining challenge is to preserve the link across sessions, exports and recovery. Nghi will explain how we plan to verify it.

## Nghi  -  13:15–17:20  -  Graduation project

### 44. Schedule
The blue bars show 15 working weeks. The two shaded columns mark the Lunar New Year break. We must preserve the week 3 reference mask so that Thien can compare the models in weeks 6 and 7. The dates from week 13 are provisional. We can prepare the interface while the experiments run. Load tests depend on a stable intake path, and reader sessions depend on stable editing and retrieval. We will use the same study and release identifiers across these checks.

### 45. Research plan
The first name in each row identifies the coordinator. I will freeze the case lists and verify that no held-out case enters adaptation. Thien will reproduce a reference mask on the original grid and rerun the seven configurations. We will retain paired scores even if the result remains inconclusive.

There is also a separate research extension. Rotate the held-out fold across all 54 D3 studies. Then change only the way we sample negatives, keeping the loss fixed. This eighth condition would tell us more about sampling than our current ablation can.

### 46. Integration
Imagine a valid study arriving twice. We expect one job. Now delay that job for 180 seconds. The radiologist begins manually and saves an edit. When the worker returns, we reopen the case and verify the saved mask and measurement.

Next, we request an earlier signed PDF after a correction. We compare it with the stored snapshot. Ngan and I will then test whether feedback reaches the responsible reader in a second session while the treatment status stays unchanged.

### 47. Acceptance
In week 13 we will measure the actual viewer action and verify that a failed model check keeps the previous version active. In week 14 we will spread 50 studies across a full day with ten concurrent users. We will also restore a signed case and verify the linked files.

In week 15 Ngan will lead the approved usability sessions. The denominator is attempted tasks. At least 90 percent should be completed without assistance. With five or more representative users, this checks usability only. It cannot establish diagnostic benefit.

### 48. Handover
In the last two weeks, we will distinguish a failed check from one we could not measure. Every use case and research question will have evidence or an explicit gap. The handover test is whether someone can reproduce a de-identified case from the package and retrieve the signed mask.

Beyond that release, we want to examine two difficult cases and seek independent scanner data. If access is delayed, we will keep external validation open.

### 49. References
These are the dataset, methods and software descriptions that informed our design. Ngan will finish with the case workflow.

## Ngan  -  17:20–19:15  -  Demo and close

### 50. Demo
*Before presenting, prepare a de-identified test study and a previously signed example in authorized demo sessions. Use a disposable sandbox for edits. Never sign a real case. If a step is unavailable, describe the intended behavior and use the fallback.*

Here is the source image. I will toggle the overlay so we can see what the model added. As we move through the slices, notice that the contour follows the anatomy. Now compare the draft with the saved correction and check its measurement. Finally, in the physician view, look at the released result. Can we still see the contour the radiologist approved?

*If the site stalls for ten seconds, use slides 37 and 36, then return to 51.*

In the integration test, we retrieved the images and mask with an authenticated request. The two-session example illustrates the expected behavior when edits conflict and a report is released.

### 51. Acknowledgements
We thank Associate Professor Vo Thi Ngoc Chau for her guidance, and the council for your time. We welcome your questions.

*Pause here. Use slide 52 in the full deck to jump to supporting evidence.*