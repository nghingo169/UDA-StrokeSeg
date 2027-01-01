# Council Q&A • UDA-StrokeSeg

Practice questions based on the project evidence and assessment criteria. Start with the direct answer. Open the cited slide only if the council asks for detail. Use the linked index on slide 52.

## Contribution and scope

**1. What did you actually contribute?** • 15, 36–39  
We compared seven conditions on identical held-out studies and built a prototype that links a radiologist’s correction to a signed mask. The experiment reveals a trade-off between boundary distance and volume error. The software gives us a way to inspect and trace those errors.

**2. What is new if U-Net, Mean Teacher and Fourier transfer already exist?** • 53–57  
We do not claim those algorithms as inventions. We evaluated their particular combination with selective channel transfer and diffusion-guided sampling for stroke MRI. A controlled sampling experiment is still needed to attribute the effect to that rule.

**3. Why build software when commercial platforms exist?** • 14–15  
We need an experimental workflow where we can vary a model and trace its output through a correction to a specific release. The commercial descriptions informed the design. We have no evidence of product superiority or of missing features in those platforms.

**4. Does the system diagnose stroke or choose treatment?** • 12, 35  
It proposes a binary lesion mask and measurements for review. The radiologist signs the findings and the physician makes treatment decisions. We did not evaluate diagnostic accuracy at patient level or treatment outcomes.

**5. Who benefits and how do you know?** • 8, 47  
The intended benefit for readers is inspecting and correcting the draft with the source images. Physicians should be able to retrieve the approved evidence. We have engineering checks. Demonstrating time savings would require a separately designed comparison with unaided reading.

## Data and experimental validity

**6. How do you get 246 studies?** • 11  
D1 has 118 training and 29 validation cases. D3 has 37 adaptation and 17 test cases. D2 adds 45 zero-shot cases. The acquisition groups come from the same ISLES 2022 dataset. They are not three independent hospital validations.

**7. Did anyone see target labels?** • 11, 57  
Yes. The supervised reference used 30 labeled D3 cases for training and seven for validation. The diffusion-gate audit also inspected adaptation labels for diagnostic analysis. The UDA optimizer did not fit to those masks. The 17 test cases were held out. For replication we will freeze gate settings first and log all label access.

**8. Could the audit still bias the result?** • 45, 55  
Yes, if its findings influence later settings. Separate the audit from selection, version the configuration before inspecting diagnostic output and document any change. Repeat the comparison on untouched data if a setting changes.

**9. Why use D2 at all?** • 11, 57  
D2 tests a different FLAIR acquisition without adaptation to D2. Full UDA obtained 0.7011 mean Dice there. The cohort differs from D3, so the score gap cannot be attributed to a single scanner property.

**10. Why keep full UDA if another model has better Dice?** • 38–39, 57  
Full UDA had mean HD95 of 8.74 mm. Without the contrastive component, HD95 rose to 11.25 mm, while Dice improved to 0.8005 and AVD fell to 1.414 mL. We will keep both candidates and specify the endpoint before evaluating them again.

**11. Is your improvement statistically significant?** • 58  
None of the 20 non-oracle comparisons passed Holm correction at 0.05. For lesion F1 against source only, the raw p-value was 0.0030 and the adjusted value was 0.0594. We report the observed gain of 0.1059 and the uncertainty. This also does not prove equivalence.

**12. Why a paired comparison?** • 57–58  
Each condition predicts the same studies. Pairing compares methods within each case, so differences in lesion burden across patients do not change the composition of the compared samples. The unit is a study, not an individual voxel.

**13. Why can Dice be high when a lesion is missed?** • 40, 58  
A large correctly segmented region dominates voxel overlap. A missed satellite lesion may contribute very few voxels. Lesion F1 tests detection by lesion, and HD95 captures boundary disagreement but may also miss a very small outlier. We inspect individual scans as well.

**14. Why does 8.74 mm not mean every boundary is within 8.74 mm?** • 38, 58  
We compute the 95th percentile of surface distances within each case, then average those values across cases. That mean is neither the worst individual error nor a clinical tolerance.

## Model and failure analysis

**15. What exactly enters and leaves the model?** • 56, 75–77  
The input has three aligned channels. DWI and ADC describe diffusion, while fluid-attenuated inversion recovery supplies tissue context. The network estimates a lesion probability per voxel. Thresholding and component filtering produce the draft mask on the original DWI grid.

**16. Why preserve ADC during Fourier transfer?** • 54–55  
ADC provides quantitative diffusion values for the selection rule. We transfer low-frequency amplitude on DWI and FLAIR and retain source phase. Altering ADC could change which voxels meet the gate. This is a design rationale, not a demonstrated optimum.

**17. What does the teacher do at inference?** • 54, 76  
Teacher weights track the student by an exponential moving average during training. The target consistency signal helps training without target supervision. The review worker loads a fixed checkpoint and does not retrain on the current patient.

**18. Why add a distance head?** • 53, 55  
The binary mask identifies the inside and outside of a lesion. Signed distance provides a continuous target around the boundary. Its individual effect would require a dedicated ablation.

**19. Could postprocessing erase a genuine small focus?** • 56, 75  
Yes. A probability threshold of 0.40 and a minimum component volume of 0.05 mL can suppress small true lesions. Compare predictions before and after filtering by lesion size on development data, freeze the rule, then evaluate on held-out cases.

**20. What will the eighth experiment isolate?** • 45, 54  
Sample uniformly from the same negative pool instead of using exponential weighting. Keep the contrastive loss and other training choices fixed. The current ablation removed both the loss and the sampling rule, so it cannot answer that narrower question.

**21. Will three folds solve external validation?** • 42, 45, 48  
No. Rotating the held-out cases tests split sensitivity within the same 54 D3 studies. Exclude each test fold from adaptation and checkpoint selection. Independent acquisition sites, vendors and field strengths remain a separate evaluation.

**22. Which errors would you inspect first?** • 40, 48  
Start with anterior cerebral artery cases 0197 and 0241. Compare aligned sequences with the reference and prediction. Record whether missed foci or distant false positives explain the largest distances. The cases shown on slide 40 are separate illustrations.

## Software and accountability

**23. What if the model never responds?** • 46, 65  
The planned monitor starts at complete receipt, including queue time. At 180 seconds without a draft it should alert the reader and allow manual work. The acceptance test releases a delayed job after a manual save and verifies the saved mask and measurements survive.

**24. Why use a queue and what does it cost?** • 19–34, 67  
A queue decouples a long worker job from the interactive request. It adds monitoring, duplicate handling and recovery work. We need receipt, claim and completion timestamps to locate delays.

**25. Can two readers overwrite each other?** • 36, 31, 70  
An edit names its parent version. Once a newer revision exists, a stale save returns HTTP 409. The client reloads the latest state before another attempt. Consultation participation alone does not grant signing rights.

**26. How do you know a PDF matches the signed mask?** • 46, 33  
That end-to-end check is still open. Request an older release after a correction. Match the signer, version, findings, measurements and mask against the stored snapshot. Attempt an unrelated account and a rendering failure as negative tests.

**27. Is physician feedback complete?** • 42, 46  
The current pathway associates feedback with a study. UC-14 needs the specific release and responsible reader. We will verify receipt in a second session, private comment visibility and unchanged treatment status until the physician records a plan.

**28. Did the prototype meet the latency requirements?** • 41, 62  
The compressed run measured a draft p95 of 27.681 seconds. The 82.5 ms figure measured synthetic label updates. A full-day run with ten concurrent users and 50 studies plus actual image repaint measurements is still required.

**29. How do you handle model upgrades?** • 47, 72  
A failed readiness check must leave dispatch unchanged. After successful activation, verify the actor, time and version in the audit trail. The next job should use the new model and a historical release should retain its original provenance. This is a planned acceptance check.

**30. Can patient data go to external dictation services?** • 66, 72  
The design requires verification of the permitted integration and processing location. If those cannot be confirmed, disable dictation and retain typing. We make no claim of regulatory approval or authorization to process hospital data.

## Delivery and risks

**31. How will you divide the work?** • 44–48, 64  
Nghi coordinates partitions, services, intake and export. Thien coordinates native-grid reproduction and model comparisons. Ngan coordinates the physician workflow, review and usability. Integration and final evidence review are shared. These are planned responsibilities. For past contributions, each member should cite work they personally completed.

**32. What if time or GPU capacity runs out?** • 44–45  
Protect the fixed seven-condition comparison and retain configuration and case IDs for each completed run. Mark missing comparisons explicitly. The three-fold study and additional sampling condition are extensions. Never fill a missing run with simulated values.

**33. Are five users enough?** • 47, 62  
Five is the minimum for the planned task-completion check. After at most 15 minutes of orientation, divide unassisted completions by attempted tasks. Report counts and where help was needed. This cannot demonstrate patient benefit or represent all clinical users.

**34. What happens if recruitment is delayed?** • 47–48  
Rehearse with fixtures to check the instructions and record the recruitment gap. Keep NFR-12 unmeasured until approved sessions with representative users take place. Team rehearsals cannot count toward the target.

**35. What counts as a successful graduation project if UDA does not win?** • 43–48  
A reproducible comparison can establish that the evidence remains inconclusive. We will deliver the paired results, explain failure cases and demonstrate whether a reviewed release can be recovered. We will report any unmet software criteria separately.

**36. What is the final acceptance demonstration?** • 48, 64  
Reproduce a de-identified example from the release package, recover the signed snapshot and verify its mask digest. Map all 44 use cases and four research questions to evidence or open issues. Passing that exercise supports engineering handover. Clinical evaluation remains separate.

## Live follow-ups from the CO4029 rehearsal

These are adaptations for MRI review. The time codes refer to the software engineering defense at https://youtu.be/grgLs_ZNPTw. The wording below is original. The recording covers other projects. Use the questions in sequence, with one teammate interrupting to ask for the supporting slide.

**37. Open your diagram. If one study has two signed reports, how do you retrieve the earlier contour?** • 1:08:51–1:09:56  
Open slides 27 and 28. Start with the study ID. Select the requested signed release and follow its reference to one mask revision and the corresponding measurements. The study ID alone cannot choose between releases. Open slide 33 for the signing sequence. If the council asks for proof of PDF consistency, identify it as the planned UC-16 check.

**38. You say the system adapts. What changes after a reader corrects a mask?** • 42:04–42:48  
Open slides 26 and 27. Domain adaptation changes model parameters during offline training. A clinical edit creates a mask revision and refreshes measurements. It does not update the deployed weights. Ask the next speaker to point to the checkpoint in the training diagram and the parent revision in the edit sequence.

**39. Who establishes whether the corrected answer is right?** • 44:54–45:16  
Open slides 11 and 58. Research metrics compare predictions with reference annotations on held-out studies. The radiologist takes responsibility for the signed interpretation in the prototype. Signature establishes authorship and approval. It cannot turn a correction into independent ground truth for model evaluation.

**40. What is the difference between a study, its individual versions and the model version?** • 1:31:10–1:31:52  
Open slides 25 through 28. A study identifies the examination. A model version identifies the checkpoint behind an inference. A mask revision identifies a particular segmentation. A signed release fixes the evidence used for a finding. An upgrade should change future inference while preserving that history.

**41. What is your first priority if you have only one more sprint?** • 4:30–4:41  
Our proposed priority is to trace a corrected release across two authorized sessions. This exposes the current ambiguity in study-level feedback. We would record the selected release, confirm receipt by the responsible reader and verify that the treatment status stays unchanged. We would report remaining workload and external validation gaps separately.

**Rehearsal drill**  
Give the first answer in 20 seconds. Let the examiner interrupt with “Show me where.” Use the appendix index to find the evidence. If the diagram describes a proposed behavior, state which acceptance test would establish it.
