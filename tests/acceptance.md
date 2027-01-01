# Appendix G · Detailed acceptance cases

Run each numbered variation independently from the given preconditions. All cases are P0 design checks, **Not run** in this catalogue. Record actual results per variation in [execution logs](reports/execution-logs/README.md).

- Sample image A — Synthetic 128×128×64 image with isotropic 1 mm voxels. The AI mask contains two 10×10×10-voxel cubes in the left hemisphere (blocks A and B), separated by 10 voxels. Reference result: 2,000 voxels, 2.000 mL, two components, left-sided.
- Case states — Received, processing, failed, awaiting review, and signed off. A failed case always carries a reason: validation failed (image check not passed) or processing failed (AI processing error). A failed case stays in the assigned Radiologist's worklist, is read without AI, keeps the failed status until sign-off, and retains its reason afterwards.

## TC-AUT-01

Positive: successful login [FR-01 to FR-04]

- **Preconditions** — Radiologist A has an active account.
- **Input** — Radiologist A's correct username and password.
- **Steps** — 1. Log in.<br> 2. Open the case list.
- **Expected** — Login succeeds, creates a session with the Radiologist role, and opens the Radiologist home page. The list contains only cases assigned to Radiologist A.
- **Postconditions** — One login event is recorded in the audit log.

## TC-AUT-02

Negative: failed login does not reveal account information [FR-02 to FR-04, FR-06, UC-01]

- **Preconditions** — A Radiologist A account, an inactive account, an account without a role, and a nonexistent username are available.
- **Input** — An arbitrary incorrect password; username ``nonexistent''; valid credentials for the inactive account and the account without a role.
- **Steps** — 1. Log in with a valid username and an incorrect password.<br> 2. Log in with a nonexistent username.<br> 3. Log in to the inactive account with its correct password.<br> 4. Log in to the account without a role with its correct password.<br> 5. Compare the four responses.
- **Expected** — All four attempts are rejected with the same generic message, which does not reveal whether an account exists, is inactive, or has no role. No home page is opened, no session is issued, and no case data are returned.
- **Postconditions** — Four failed-login events are recorded in the audit log; no new session exists.

## TC-AUT-03

Negative: invalid or ended session [FR-01 to FR-04, FR-12]

- **Preconditions** — Radiologist A has a valid session.
- **Input** — (a) No credentials.<br> (b) Malformed session token.<br> (c) Session token modified to assign the IT Administrator role.<br> (d) Token of a session ended by logout.
- **Steps** — 1. Open the case list using each of the four cases (a)--(d).
- **Expected** — All four requests are rejected and return no case data. A modified role is never accepted.
- **Postconditions** — No new session is created; case (d) requires the user to log in again.

## TC-AUT-04

Negative: inactivity timeout [FR-11]

- **Preconditions** — The user is logged in. The L4 server policy test uses a 15-minute default independently of browser locking. For step 3, the IT Administrator has configured a 5-minute timeout; only IT Administrators may change this setting, within the 5-to-30-minute range.
- **Input** — Timeout values: 14:59, 15:01, 4:59, and 5:01.
- **Steps** — 1. Remain inactive for 14 minutes 59 seconds, then send a request.<br> 2. Remain inactive for 15 minutes 01 second, then send a request.<br> 3. With the 5-minute setting, repeat at 4 minutes 59 seconds and 5 minutes 01 second.
- **Expected** — Requests sent before the timeout are processed normally; requests sent after it are rejected and require a new login. The server measures inactivity from the most recent request.
- **Postconditions** — The expired session is terminated; the user must log in again to continue.

## TC-AUT-05

Negative: enforce role and case-assignment permissions [FR-08, FR-14, FR-27]

- **Preconditions** — A case awaiting review is assigned to Radiologist A.
- **Input** — Authenticated sessions for each role; an edited mask and any valid image set. Only the PACS service account may submit studies, and it may not view results.
- **Steps** — 1. (a) A Stroke Physician attempts to save a mask edit.<br> 2. (b) Radiologist B, who is not assigned, opens the case.<br> 3. (c) The Head of Department, the Stroke Physician, the IT Administrator, and the PACS service account each attempt to sign off the case.<br> 4. (d) Radiologist A and the Stroke Physician each attempt to submit a valid image set to the intake interface.<br> 5. (e) The PACS service account attempts to open the case list and the case.
- **Expected** — Every prohibited action is denied. No case data are exposed, and no mask, sign-off, or new case record is created.
- **Postconditions** — The case remains awaiting review; every denied attempt is audited with the user, role, action, and case ID.

## TC-QC-01

Positive: valid image set is accepted and processed automatically [FR-15, FR-17, FR-25]

- **Preconditions** — A PACS simulator is configured with the PACS service account.
- **Input** — Valid sample image A.
- **Steps** — 1. The PACS simulator sends the DWI, ADC, and FLAIR image set to the intake interface.<br> 2. Monitor the case until processing finishes.
- **Expected** — The case moves from received to processing and then to awaiting review without manual intervention, and appears in the assigned Radiologist's worklist.
- **Postconditions** — Every state transition is recorded in the audit log; the stored checksum matches the submitted file.

## TC-QC-02

Negative: missing or unreadable files [FR-15, FR-16, FR-88, DR-01]

- **Preconditions** — A PACS simulator is configured with the PACS service account; a waiting period is configured.
- **Input** — (a) Image set missing ADC.<br> (b) FLAIR file truncated to half its size.<br> (c) Zero-byte FLAIR file.<br> (d) Random content named as a .nii.gz file.<br> (e) File exceeding the size limit.
- **Steps** — 1. The PACS simulator sends each case (a)--(e) to the intake interface.<br> 2. For (a), advance the test clock past the waiting period.
- **Expected** — (a) The case fails validation when the waiting period ends, with the missing series stated. (b)--(d) become failed cases (reason: validation failed) with the finding ``unreadable image'' identifying the failed series. (a)--(d) appear in the assigned Radiologist's worklist and the IT Administrator's failed jobs. (e) is rejected immediately.
- **Postconditions** — (a)--(d): the cases are in the failed state and are not queued for AI processing. (e): no new data.

## TC-QC-03

Negative: inconsistent image geometry or metadata (equivalence classes) [FR-15, FR-16]

- **Preconditions** — A PACS simulator is configured with the PACS service account.
- **Input** — (a) ADC dimensions or voxel spacing differ from DWI.<br> (b) ADC has a different orientation (LPS instead of RAS).<br> (c) Spatial units are missing.<br> (d) The affine geometry matrix is singular.<br> (e) FLAIR is from another examination (different scan date and examination ID).
- **Steps** — 1. The PACS simulator sends image sets with each defect (a)--(e) to the intake interface.
- **Expected** — Each set in (a)--(e) becomes a failed case (reason: validation failed) with the matching defect stated. Each failed case appears in the assigned Radiologist's worklist with the failed check.
- **Postconditions** — No AI task is created for these cases.

## TC-QC-04

Positive: a case that fails validation is read and signed off without AI [FR-16, FR-36, FR-44 to FR-51, FR-88]

- **Preconditions** — The failed case from TC-QC-03 (c), with readable images, is assigned to Radiologist A.
- **Input** — Authenticated sessions for Radiologist A, the IT Administrator, and the ordering Stroke Physician; a synthesized impression.
- **Steps** — 1. Radiologist A opens the case from the worklist.<br> 2. The IT Administrator views the failed jobs.<br> 3. Inspect the AI queue, mask-version table, and storage.<br> 4. Radiologist A enters an impression, re-enters the password, and signs off.<br> 5. The ordering Stroke Physician opens the result and exports the report.
- **Expected** — Step 1 shows the failed status, the failed check, and that no AI result is available. Step 2 shows the failure reason without patient images. No AI task, mask, or suggested impression exists. Step 4 changes the case to signed off. Step 5 shows no AI data; the report contains no mask or model version, volume, lesion count, or laterality.
- **Postconditions** — The report records EditClass as NO_SUGGESTION and ImplicitEvaluation as NOT_APPLICABLE; the mask and Dice-coefficient fields of the signed report are empty; the failure reason is retained.

## TC-QC-05

Negative: AI processing failure is distinct from a valid empty result [FR-19, FR-25 to FR-26, FR-88]

- **Preconditions** — A valid sample image A is available.
- **Input** — Valid sample image A.
- **Steps** — 1. (a) Simulate a failure during AI processing.<br> 2. (b) Execute inference with a verified test checkpoint configured to return an all-zero prediction.
- **Expected** — (a) The case enters the failed state with the reason processing failed (distinct from validation failed); no empty mask, measurements, or suggested impression are saved. The case remains in the assigned Radiologist's worklist, and the case view states that no AI result is available. The IT Administrator can see the failed processing stage.<br> (b) The case enters awaiting review with 0.000 mL and zero components and appears in the worklist. The suggested impression states that the model detected no lesion and that this does not exclude stroke.
- **Postconditions** — (a) The case is read without AI; a replacement transfer from PACS creates a new study intake attempt.<br> (b) The case still requires Radiologist review.

## TC-MSK-01

Positive: save an edited mask and recompute measurements [FR-20, FR-28, FR-29, FR-89, UC-07]

- **Preconditions** — The awaiting-review case (sample image A) is assigned to Radiologist A; the original mask measures 2.000 mL, has two components, and is left-sided.
- **Input** — Mask containing only block A (1,000 voxels); reason: ``remove noisy region''.
- **Steps** — 1. Radiologist A deletes block B.<br> 2. Enter an edit reason and save.<br> 3. Reopen the case.
- **Expected** — A new mask version is created with 1.000 mL, one component, left-sided. The suggested impression is regenerated from these values with a new suggestionId. Reopening the case shows the same measurements; the case remains awaiting review.
- **Postconditions** — The original version remains unchanged (2.000 mL, two components). The new version identifies Radiologist A as its editor. The audit log records the reason and both versions. The revision records the difference from the previous revision (1,000 voxels removed, -1.000 mL). No ImplicitEvaluation or Report sign-off record is created before sign-off.

## TC-MSK-02

Positive: measurements update after mask edits, including an empty mask [FR-28 to FR-30, FR-89]

- **Preconditions** — A case with the original version of sample image A is awaiting review and assigned to Radiologist A.
- **Input** — A 10-voxel bridge; a 125-voxel block; an all-zero mask.
- **Steps** — 1. (a) Draw and save a 1-voxel-wide, 10-voxel-long bridge between blocks A and B.<br> 2. (b) Delete the bridge and save.<br> 3. (c) Starting from the version saved in (b), add and save a 5 × 5 × 5 block (125 voxels) in the right hemisphere.<br> 4. (d) Delete all mask voxels, enter an edit reason, and save.
- **Expected** — (a) 2.010 mL, one component.<br> (b) 2.000 mL, two components.<br> (c) 2.125 mL, three components; laterality changes to the value that the reference script assigns to a lesion in both hemispheres.<br> (d) The save succeeds with 0.000 mL and zero components.<br> After each save, the suggested impression matches the new measurements.
- **Postconditions** — Each save creates a new version; earlier versions remain unchanged. The case remains awaiting review, and no sign-off record is created.

## TC-MSK-03

Negative: prevent direct edits to signed-off cases [FR-37]

- **Preconditions** — A case is already signed off.
- **Input** — Any valid mask edit; the signed-off case ID.
- **Steps** — 1. Radiologist A attempts to save a working mask edit on the signed-off case and to revert it to an unsigned state.
- **Expected** — Both attempts are rejected (HTTP 409) and audited.
- **Postconditions** — The signed-off case and report remain unchanged. Corrections to a signed-off study require appending a new report_version via `POST /sign-offs/{study_id}/corrections` with expected_report_version, password verification, and correction_reason, linked by supersedes_report_id.

## TC-RPT-01

Negative: reject sign-off when prerequisites are not met [FR-30 to FR-32, FR-38, UC-10]

- **Preconditions** — A case awaiting review with an AI result is assigned to Radiologist A.
- **Input** — (a) Empty or whitespace-only impression.<br> (b) Stale version.<br> (c) Incorrect password.<br> (d) Impression not confirmed.
- **Steps** — 1. Radiologist A attempts sign-off with each condition (a)--(d); all other prerequisites are met.<br> For (b), another session saves version 3 while Radiologist A signs off version 2.
- **Expected** — All four attempts are rejected with a clear reason, and no sign-off is recorded.
- **Postconditions** — The case remains awaiting review; no signed Report or ImplicitEvaluation record is created.

## TC-RPT-02

Negative: block report export by role and authentication status [FR-08, FR-52]

- **Preconditions** — A case signed off by Radiologist A exists.
- **Input** — A signed-off case; PDF format; authenticated sessions for each role.
- **Steps** — 1. Radiologist B, who did not sign the case, exports it.<br> 2. A Stroke Physician who did not order the study exports it.<br> 3. The Head of Department exports the case.<br> 4. The IT Administrator exports the case.<br> 5. An unauthenticated user exports the case.
- **Expected** — All five attempts are denied (step 5 requires login first). No report is created, and case content is not exposed.
- **Postconditions** — No new report is created. Each of steps 1--4 is recorded as a denied attempt in the audit log.

## TC-RPT-03

Negative: no report export before sign-off; the Stroke Physician sees only the original series [FR-44 to FR-46, FR-52, UC-11, UC-16]

- **Preconditions** — Cases ordered by the Stroke Physician and assigned to Radiologist A exist in the awaiting-review, failed (validation failed), failed (processing failed), and processing states, each with readable DWI, ADC, and FLAIR series.
- **Input** — Authenticated sessions for the Stroke Physician and Radiologist A; PDF format; an official-status claim in step 5.
- **Steps** — 1. The Stroke Physician opens the patient worklist.<br> 2. The Stroke Physician opens the awaiting-review case, then attempts to export it.<br> 3. The Stroke Physician does the same for the failed (both reasons) and processing cases.<br> 4. Radiologist A opens each of the four cases, looks for the export action, and submits a direct export request.<br> 5. Radiologist A submits an export request that claims the awaiting-review case is ``approved'' or ``signed off''.
- **Expected** — Step 1 lists these studies as awaiting reading. Steps 2 and 3 show only the original DWI, ADC, and FLAIR series, without mask, heatmap, measurements, findings, or impression; every export attempt is denied. Step 4 offers no export action, and every request is denied because no case is signed off. In step 5, the claim is ignored and the request is denied. No PDF is generated.
- **Postconditions** — No new report is created; every denied attempt is recorded in the audit log.

## TC-RPT-04

Positive: successful sign-off [FR-31 to FR-38, FR-44 to FR-46, UC-10]

- **Preconditions** — Radiologist A is assigned to an awaiting-review case with the original AI mask.
- **Input** — Correct password; the suggested impression, unchanged.
- **Steps** — 1. Turn on the AI result and select Sign off.<br> 2. Confirm the suggested impression.<br> 3. Re-enter the password to sign off the current version.<br> 4. Attempt to sign off the same case again.
- **Expected** — Step 3 changes the case to signed off; the signed version is the current version, the mask is locked, and the signed report derives EditClass as UNCHANGED and ImplicitEvaluation as ACCEPTED with the initial mask, final mask, and a Dice similarity coefficient of 1. Step 4 is rejected or replays the identical receipt when the request fingerprint matches.
- **Postconditions** — The audit log records the awaiting-review to signed-off transition, impression, and image, mask, and model versions. The ordering Stroke Physician sees result available. The signed-off version and impression remain unchanged.

## TC-RPT-05

Positive: export a report after sign-off [FR-44 to FR-52, UC-16]

- **Preconditions** — A case with a used AI result has been signed off by Radiologist A.
- **Input** — PDF format.
- **Steps** — 1. The ordering Stroke Physician exports a PDF report.<br> 2. The Stroke Physician and Radiologist A each export another PDF.
- **Expected** — Step 1 produces a report with processing metadata, the decision-support statement, report-version ID, findings (when written), signed impression, signing Radiologist, sign-off time, AI result disposition, bound image, mask, and model versions, lesion volume, lesion count, and laterality. It contains neither the initial suggested text nor the derived EditClass or ImplicitEvaluation.
- **Postconditions** — Every export is recorded in the audit log with its version references; the first report remains unchanged.

## TC-RPT-06

Positive: sign-off without using the AI result; the report excludes AI measurements [FR-32 to FR-36, FR-44 to FR-51, FR-92, UC-10, UC-16]

- **Preconditions** — An awaiting-review case with an AI result is assigned to Radiologist A.
- **Input** — A synthesized impression, e.g., ``acute infarction, left hemisphere''.
- **Steps** — 1. Radiologist A turns on the AI result and marks it not used, leaving the reason empty.<br> 2. Enter and confirm an impression, re-enter the password, and sign off.<br> 3. The ordering Stroke Physician opens the result and exports a PDF report.
- **Expected** — Step 1 removes the unedited suggested text. Step 2 changes the case to signed off, with EditClass set to NO_SUGGESTION and ImplicitEvaluation set to NOT_APPLICABLE. Step 3 shows no AI data; the report states the manual disposition and contains no AI-derived volume, lesion count, or laterality.
- **Postconditions** — The audit log records the transition, the impression, and the not-used choice. The case remains distinguishable from cases that failed validation or processing.

## TC-SUG-01

Positive: sign off an unedited suggestion [FR-89, FR-90, FR-93]

- **Preconditions** — Radiologist A is assigned to the case.
- **Input** — The suggested impression, unchanged; correct password.
- **Steps** — 1. Open the case with the AI result off.<br> 2. Turn on the AI result.<br> 3. Confirm the suggestion and sign off.
- **Expected** — Step 1 shows no suggestion. Step 2 shows an editable draft that matches the measurements. Step 3 records EditClass as UNCHANGED and ImplicitEvaluation as ACCEPTED.
- **Postconditions** — The suggested and final texts are stored and identical.

## TC-SUG-02

Positive: wording edit [FR-93]

- **Preconditions** — The AI result is turned on.
- **Input** — A rephrased sentence with the same side, territory, volume, count, and conclusion.
- **Steps** — 1. Reword the suggestion without changing its meaning.<br> 2. Confirm and sign off.
- **Expected** — EditClass is WORDING_ONLY and ImplicitEvaluation is ACCEPTED.
- **Postconditions** — The suggested and final texts are both stored.

## TC-SUG-03

Positive: change of the main conclusion [FR-93]

- **Preconditions** — Two such cases have the AI result turned on.
- **Input** — (a) ``left'' changed to ``right''.<br> (b) The conclusion changed to state that there is no acute lesion.
- **Steps** — 1. Edit the suggestion as in (a) or (b).<br> 2. Confirm and sign off.
- **Expected** — EditClass is SEMANTIC and ImplicitEvaluation is NEEDS_REVIEW in both cases.
- **Postconditions** — The suggested and final texts are both stored.

## TC-SUG-04

Positive: a mask revision keeps edited text [FR-29, FR-91]

- **Preconditions** — The AI result is turned on.
- **Input** — Any edited sentence.
- **Steps** — 1. Edit the suggested impression.<br> 2. Delete block B and save the mask.
- **Expected** — The edited text is unchanged. A new suggestion stating 1.000 mL and one focus is shown beside it with a new suggestionId.
- **Postconditions** — No sign-off is recorded.

## TC-SUG-05

Negative: statistics are restricted and contain no clinical text [FR-08, FR-94]

- **Preconditions** — Cases with each EditClass are signed off.
- **Input** — Authenticated sessions for each role.
- **Steps** — 1. The IT Administrator opens the suggestion statistics.<br> 2. A Radiologist, a Stroke Physician, and the Head of Department each request them.
- **Expected** — Step 1 shows counts by EditClass, ImplicitEvaluation, template version, and model version, without clinical text or patient identifiers. Every request in step 2 is denied.
- **Postconditions** — Each denied attempt is recorded in the audit log.
