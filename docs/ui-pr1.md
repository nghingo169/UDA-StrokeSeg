# PR1 shared foundation · local verification · 2026-12-28

**Blocked.** See the [Step 2 reconciliation and review evidence](ui-step2.md) for the current results. The sections below preserve the earlier pre-mobile run. No baseline update, commit or PR2.

## Evidence

The historical report recorded 75,071 errors. A fresh pre-edit audit at b79eaa41d0207bec5099a4406a790535b26d86c3 measured 74903 errors and 1913 warnings. The combined check measured 4381 errors and 1520 warnings. Reduction 70522 errors. Ratchet failures 0. Added keys 0.

Captured 812 images across 59 routes. Step 2 had 0 full-size opens, 339 thumbnails and 473 inherited hash matches. No hashes were missing. See [dated observations](ui-review-log.md) and artifacts/ui/manifest.json. Every unlogged image still needs review. No independent untouched sample was certified.

Viewports 1440×900, 1280×720, 1024×768 and 390×844. Standard routes have default, loading, empty, error, long, one and many. Additional dialogs, rooms and drawers have default only. The fixtures do not prove every backend state or permission. Each route has artifacts/ui/contact/<route>.png and artifacts/ui/<route>/<viewport>-<state>.png.

Web typecheck, build, 30 frontend tests, synthetic UI tests and 13 browser role scenarios passed. The build reported large bundles and browser compatibility warnings. Role coverage includes opening My schedule, IT navigation restrictions and six chair actions in seeded sessions. Login compares decoded pixels of the original hovered sign-in card at all four sizes. Full landing backgrounds and cross-platform CI rendering are unverified.

## Changes and removals

The shared shell uses a 248px navigation column and token-derived active fill and edge. The meeting rail defaults to 400px. Reused list, tab, statistic and viewer controls. Added shared feedback, header, KPI, status and dialog rendering. A native dialog manages focus, Escape and restoration. Verify every overlay before release.

See [replacement inventory](ui-pr1-replacements.tsv) and [pre-change inventory](ui-fix-plan.md). Removed duplicated sidebar sizing and icon overrides, local modal and status markup, the 360px meeting default, duplicate grid declarations, important flags and obsolete lint suppression. Replaced inline sizing properties with scoped CSS consuming measured values. The inventory covers mechanical replacements. Complete dead-rule and duplicate-component removal remains unverified.

Critique, audit and polish guidance was applied through source review, browser measurements and screenshot review. Accepted hierarchy, wrapping, keyboard access and token checks. No standalone slash commands were executed. Rejected palette changes, workspace effects and layout recomposition because Login tokens and board structure take precedence.

## Per-route ratchet and review

| Route | Keys | Errors before | After | Δ | Warnings before | After | Matching log entries |
|---|---|---|---|---|---|---|---|
| hod-assign-chair | 4 | 387 | 102 | -285 | 19 | 11 | 4 |
| hod-assignment | 28 | 2494 | 100 | -2394 | 66 | 49 | 28 |
| hod-awaiting | 4 | 147 | 44 | -103 | 9 | 9 | 4 |
| hod-cases | 28 | 5472 | 20 | -5452 | 66 | 49 | 28 |
| hod-consultation | 28 | 2216 | 147 | -2069 | 86 | 49 | 28 |
| hod-dashboard | 28 | 2217 | 21 | -2196 | 66 | 49 | 28 |
| hod-decision | 4 | 771 | 65 | -706 | 13 | 13 | 4 |
| hod-details | 4 | 329 | 16 | -313 | 15 | 7 | 4 |
| hod-doctors | 28 | 2921 | 20 | -2901 | 66 | 49 | 28 |
| hod-end | 4 | 674 | 47 | -627 | 5 | 5 | 4 |
| hod-external | 4 | 769 | 57 | -712 | 5 | 5 | 4 |
| hod-finalize | 4 | 831 | 70 | -761 | 17 | 17 | 4 |
| hod-home | 28 | 3075 | 20 | -3055 | 76 | 59 | 28 |
| hod-invite | 4 | 764 | 60 | -704 | 5 | 5 | 4 |
| hod-join | 4 | 86 | 42 | -44 | 3 | 3 | 4 |
| hod-leave | 4 | 382 | 5 | -377 | 10 | 7 | 4 |
| hod-minutes | 4 | 117 | 30 | -87 | 9 | 9 | 4 |
| hod-opinions | 4 | 676 | 60 | -616 | 13 | 13 | 4 |
| hod-org-chart | 4 | 274 | 4 | -270 | 10 | 7 | 4 |
| hod-people | 4 | 692 | 60 | -632 | 5 | 5 | 4 |
| hod-reassign | 4 | 734 | 71 | -663 | 10 | 7 | 4 |
| hod-room | 4 | 669 | 51 | -618 | 5 | 5 | 4 |
| hod-schedule | 28 | 3551 | 405 | -3146 | 70 | 53 | 28 |
| hod-secretary | 4 | 766 | 60 | -706 | 5 | 5 | 4 |
| it-accounts | 28 | 1124 | 0 | -1124 | 53 | 49 | 28 |
| it-audit | 28 | 811 | 0 | -811 | 53 | 49 | 28 |
| it-enable | 4 | 266 | 132 | -134 | 8 | 7 | 4 |
| it-home | 28 | 867 | 15 | -852 | 53 | 49 | 28 |
| it-models | 28 | 1088 | 0 | -1088 | 53 | 49 | 28 |
| it-ops | 28 | 1188 | 22 | -1166 | 53 | 49 | 28 |
| it-quarantine | 28 | 1031 | 84 | -947 | 53 | 49 | 28 |
| it-restore | 4 | 243 | 84 | -159 | 8 | 7 | 4 |
| it-schedule | 28 | 701 | 0 | -701 | 53 | 49 | 28 |
| physician-cases | 28 | 1939 | 9 | -1930 | 82 | 67 | 28 |
| physician-consultation | 28 | 2718 | 159 | -2559 | 76 | 55 | 28 |
| physician-emergency-chair | 4 | 623 | 53 | -570 | 13 | 8 | 4 |
| physician-home | 28 | 2009 | 0 | -2009 | 84 | 54 | 28 |
| physician-invitation | 4 | 352 | 31 | -321 | 10 | 7 | 4 |
| physician-notifications | 4 | 332 | 43 | -289 | 10 | 7 | 4 |
| physician-result | 4 | 343 | 1 | -342 | 13 | 11 | 4 |
| physician-room | 4 | 639 | 51 | -588 | 6 | 6 | 4 |
| physician-schedule | 28 | 2634 | 300 | -2334 | 88 | 73 | 28 |
| physician-status | 4 | 168 | 8 | -160 | 11 | 8 | 4 |
| physician-worklist | 28 | 2996 | 0 | -2996 | 87 | 72 | 28 |
| radiologist-consultation | 28 | 2185 | 146 | -2039 | 72 | 49 | 28 |
| radiologist-decision | 4 | 751 | 55 | -696 | 6 | 6 | 4 |
| radiologist-duplicate | 4 | 311 | 16 | -295 | 12 | 7 | 4 |
| radiologist-home | 28 | 3383 | 0 | -3383 | 60 | 49 | 28 |
| radiologist-in-person | 4 | 400 | 49 | -351 | 12 | 7 | 4 |
| radiologist-opinions | 4 | 663 | 64 | -599 | 14 | 14 | 4 |
| radiologist-people | 4 | 670 | 54 | -616 | 6 | 6 | 4 |
| radiologist-reading-station | 4 | 694 | 148 | -546 | 0 | 0 | 4 |
| radiologist-reports | 28 | 2810 | 141 | -2669 | 60 | 49 | 28 |
| radiologist-request | 4 | 400 | 49 | -351 | 12 | 7 | 4 |
| radiologist-room | 4 | 634 | 50 | -584 | 6 | 6 | 4 |
| radiologist-schedule | 28 | 3381 | 589 | -2792 | 60 | 49 | 28 |
| radiologist-sent | 4 | 311 | 16 | -295 | 12 | 7 | 4 |
| radiologist-sign-off | 4 | 830 | 165 | -665 | 0 | 0 | 4 |
| radiologist-worklist | 28 | 4394 | 270 | -4124 | 60 | 49 | 28 |

## Ratchet failures

None at the configured tolerance. The stricter update check also disallows any warning increase.

## Remaining audit findings

| Rule | Occurrences |
|---|---|
| ERROR control | 1640 |
| WARN inverted-Y | 1500 |
| ERROR overlap | 501 |
| ERROR target | 457 |
| ERROR viewport | 357 |
| ERROR uneven-Y | 311 |
| ERROR numerals | 216 |
| ERROR edge | 208 |
| ERROR scale-Y | 182 |
| ERROR scale-X | 127 |
| ERROR covered | 87 |
| ERROR radius | 56 |
| ERROR uneven-X | 55 |
| ERROR backdrop | 44 |
| ERROR layout-shift | 43 |
| ERROR grid-width | 22 |
| WARN inverted-X | 20 |
| ERROR text-clip | 16 |
| ERROR footer | 12 |
| ERROR token-backgroundColor | 8 |
| ERROR scroll-lock | 8 |
| ERROR focus-trap | 8 |
| ERROR alignment-X | 7 |
| ERROR focus-ring | 6 |
| ERROR focus-return | 4 |
| ERROR alignment-Y | 4 |
| ERROR container-clip-X | 1 |
| ERROR container-clip-Y | 1 |

## Lint findings (0)

| File | Line | Rule | Finding |
|---|---|---|---|

## Sketch deviations

All 60 boards contain off-scale styling and 19 have clipping in the original sanity report. Retain Login colors, scaled spacing and responsive stacking. No sketch was edited. Diff images are diagnostic only. Structural mismatches below remain open unless separately justified. 60 of 60 comparisons failed.

| Board | Region or field | Reference | Rendered | Delta or issue |
|---|---|---|---|---|
| physician-home | detail | - | - | app |
| physician-home | tabs | Signed, Plan recorded, Plan pending, Live, Invitation |  | mismatch |
| physician-home | buttons | Open result, Open result, Record plan, Record plan, Join, View consultations, Open my schedule | Open result, Record plan, Join, View consultations, CON-1226-001, Open my schedule | mismatch |
| physician-home | order | header, content, toolbar | header, content | mismatch |
| physician-worklist | detail | 172 | 392.390625 | 220.390625 |
| physician-worklist | buttons | My schedule, Filter, Open result, View status, Open result, View status, Open result, Join, Open my schedule | My schedule, STU-2026-0042, Open result, AIS-2022-0126, View status, Open result, Join, Open my schedule | mismatch |
| physician-worklist | order | header, toolbar, content | header, content, toolbar | mismatch |
| physician-cases | buttons | Open result, Open result, Open result, Open result, Open result, Edit decision, Request consultation | STU-2026-0042, Open result, Record plan, Request consultation | mismatch |
| physician-result | detail | 220 | 392.390625 | 172.390625 |
| physician-result | tabs | Signed off, DWI, ADC, FLAIR, Assessment & feedback, Consultation |  | mismatch |
| physician-result | buttons | Request consultation, Export signed PDF, Send feedback, Record plan | Request consultation, Export signed PDF, Send private comment, Send feedback, Refresh messages, Record plan | mismatch |
| physician-result | order | header, toolbar, content | header, content | mismatch |
| physician-consultation | panel | - | - | board |
| physician-consultation | detail | - | - | app |
| physician-consultation | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| physician-consultation | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation | Notifications, Request consultation, Join meeting, Open MRI study | mismatch |
| physician-schedule | buttons | Today, Previous week, Next week, Join consultation, Open MRI study | Today, Previous week, Next week, Join meeting, Open MRI study, 14:30 · CON-1226-001Clinical-imaging mismatch | mismatch |
| physician-schedule | order | header, toolbar, content | header, content | mismatch |
| physician-room | buttons | Consultations, Take control, Send, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, Take control, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), −, +, Jump to lesion (L), Send, Retry media, Leave meeting | mismatch |
| physician-room | order | header, content | header, content, toolbar | mismatch |
| physician-status | detail | - | - | app |
| hod-home | detail | - | - | app |
| hod-home | buttons | Reassign, Reassign, Assign, See details, See details, See details, Join, View consultations, Review, Review, Open my schedule | Reassign, See details, Join, View consultations, Open my schedule | mismatch |
| hod-dashboard | detail | - | - | app |
| hod-dashboard | buttons | View all | My schedule, AIS-2022-0126, View all | mismatch |
| hod-dashboard | order | header, toolbar, content | header, content | mismatch |
| hod-cases | tabs | All, Overdue, Unassigned, Awaiting review |  | mismatch |
| hod-cases | order | header, toolbar, content | header, content | mismatch |
| hod-doctors | tabs | Manage doctors, Organization chart, Leave requests |  | mismatch |
| hod-doctors | buttons | Export, Assignment policy, Filter, See details, ⋮, See details, ⋮, See details, ⋮, See details, ⋮, See details, ⋮, See details, ⋮, See assigned cases | Export, Assignment policy, Manage doctors, Organization chart, Leave requests, LMDr. Lena Morgan, See details, See assigned cases | mismatch |
| hod-doctors | order | toolbar, header, content | header, content | mismatch |
| hod-org-chart | tabs | Manage doctors, Organization chart, Leave requests |  | mismatch |
| hod-org-chart | buttons | Export, Assignment policy | Export, Assignment policy, Manage doctors, Organization chart, Leave requests, LMDr. Lena Morgan31 open | mismatch |
| hod-org-chart | order | toolbar, header, content | header, content | mismatch |
| hod-leave | tabs | Manage doctors, Organization chart, Leave requests |  | mismatch |
| hod-leave | buttons | Export, Assignment policy, Filter, Approve, Reject, Approve, Reject, Edit, Edit, Edit, Approve, Reject, Review open cases | Export, Assignment policy, Manage doctors, Organization chart, Leave requests, New request | mismatch |
| hod-leave | order | toolbar, header, content | header, content | mismatch |
| hod-assignment | detail | 360 | 393.109375 | 33.109375 |
| hod-assignment | order | header, toolbar, content | header, content | mismatch |
| hod-schedule | buttons | Today, Previous week, Next week, Join consultation, Open MRI study | Today, Previous week, Next week, Join consultation, Open MRI study, Sat 14:30 · CON-1226-001Chair · Clinical-imaging mismatch | mismatch |
| hod-schedule | order | header, toolbar, content | header, content | mismatch |
| hod-consultation | panel | - | - | board |
| hod-consultation | detail | - | - | app |
| hod-consultation | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| hod-consultation | buttons | Request consultation, Assign chair, View details, Join meeting, View details, View minutes, Assign chair & participants | Notifications, Request consultation, Join meeting, Invite clinician, Open MRI study | mismatch |
| hod-room | buttons | Consultations, End meeting, Send, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), −, +, Jump to lesion (L), Send, Retry media, Leave meeting | mismatch |
| hod-room | order | header, content | header, content, toolbar | mismatch |
| hod-reassign | tabs | All, Overdue, Unassigned, Awaiting review |  | mismatch |
| hod-reassign | order | header, toolbar, content | header, content | mismatch |
| it-home | detail | - | - | app |
| it-home | buttons | Details, Details, Details, Details, Details, Details, Open, Open, Open my schedule | My schedule, Details, Details, Open, Open, Open my schedule | mismatch |
| it-home | order | header, content | content, header | mismatch |
| it-ops | detail | - | - | app |
| it-ops | columns | Study, Reason, Failed | Study, Reason, Failed, Action | mismatch |
| it-ops | buttons | View all, Details, Details, Details | My schedule, Details | mismatch |
| it-ops | order | header, toolbar, content | content, header | mismatch |
| it-accounts | tabs | All, Missing a role, Locked |  | mismatch |
| it-accounts | buttons | Sync from HRM, Sync now | Sync from HRM, Manage access, Sync now | mismatch |
| it-accounts | order | header, toolbar, content | content, header | mismatch |
| it-models | detail | 234.671875 | 391.671875 | 157 |
| it-models | order | header, toolbar, content | content, header | mismatch |
| it-quarantine | buttons | Reprocess, Reprocess, Reprocess, Verify integrity, Restore… | Back up now, Verify integrity, Request recovery | mismatch |
| it-quarantine | order | header, toolbar, content | content, header | mismatch |
| it-audit | buttons | Last 24 hours, Open read-only case history |  | mismatch |
| it-audit | order | header, toolbar, content | content, header | mismatch |
| it-schedule | buttons | Today, Previous week, Next week, Open quarantine & backups | Plan task, Today, Previous week, Next week | mismatch |
| it-schedule | order | header, toolbar, content | content, header | mismatch |
| it-enable | detail | 234.671875 | 391.671875 | 157 |
| it-enable | buttons | Import version, Run readiness check, Enable, Cancel, Enable v2.3 | Import version, Run readiness check, Enable, Cancel, Enable | mismatch |
| it-enable | order | header, toolbar, content | content, header | mismatch |
| it-restore | buttons | Reprocess, Reprocess, Reprocess, Verify integrity, Restore…, Cancel, Restore | Back up now, Verify integrity, Request recovery, Cancel, Request recovery | mismatch |
| it-restore | order | header, toolbar, content | content, header | mismatch |
| radiologist-home | detail | - | - | app |
| radiologist-home | buttons | Review, Review, Review, Continue, Continue, Continue, View all drafts, Join, View consultations, Open my schedule | My schedule, Review, Join meeting, View consultations | mismatch |
| radiologist-worklist | tabs | Pending219, Drafts9, Signed today0, Manual read0 | Pending, Drafts, Signed today, Manual read | mismatch |
| radiologist-worklist | buttons | Filter worklist, Start reviewing | Refresh studies, AIS-2022-0126, Start reviewing | mismatch |
| radiologist-reading-station | panel | - | - | app |
| radiologist-reading-station | buttons | ← Worklist, Request consultation, Next case →, Sign report (Ctrl+Enter) | ← Worklist, Request consultation, Next case →, ›, Flag critical finding, Diffusion (DWI + ADC)No segmented core is available; a negative mask alone does not exclude ischemia., FLAIRFLAIR unavailable; DWI–FLAIR mismatch cannot be assessed., Core & scoreVolume unavailable. DWI-ASPECTS pending region-by-region review., HemorrhageSWI/GRE not performed; microbleeds or early hemorrhagic transformation cannot be definitively excluded., Mass effectNot read yet., VesselsIntracranial MR angiography was not included in this examination., + Add finding, •Suspected ischemic lesion in undetermined side MCA; acute infarction remains unconfirmed., •Hemorrhage not excluded., •Vessel status unknown., + Add impression, •Correlate with NIHSS and exact symptom onset before acute stroke treatment decisions., •Obtain DWI to assess acute restricted diffusion., •Obtain ADC or clinical correlation to exclude T2 shine-through., •If needed before treatment, add SWI/GRE and vessel imaging (MRA or CTA)., + Add recommendation, Sign report (Ctrl+Enter) | mismatch |
| radiologist-reading-station | order | header, content, toolbar | content | mismatch |
| radiologist-reports | columns | Study, Patient, Signed, Physician feedback, Locked report |  | mismatch |
| radiologist-reports | buttons | Open locked report, Export signed PDF, Open locked report, Export signed PDF, Open locked report, Export signed PDF | Print, Export PDF, STU-2026-0042Dec 26, 2026, 8:14 AMUnavailable, Refresh messages | mismatch |
| radiologist-consultation | panel | - | - | board |
| radiologist-consultation | detail | - | - | app |
| radiologist-consultation | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| radiologist-consultation | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation | Notifications, Request consultation, Join meeting, Open MRI study | mismatch |
| radiologist-room | buttons | Consultations, Take control, Send, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, Take control, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), −, +, Jump to lesion (L), Send, Retry media, Leave meeting | mismatch |
| radiologist-room | order | header, content | header, content, toolbar | mismatch |
| radiologist-schedule | detail | - | - | app |
| radiologist-schedule | buttons | Today, Previous week, Next week, Join consultation, Open MRI study | Today, ‹, ›, ‹, › | mismatch |
| radiologist-schedule | order | header, toolbar, content | header, content | mismatch |
| radiologist-request | content | 32 | 0 | -32 |
| radiologist-request | panel | - | - | board |
| radiologist-request | detail | - | - | app |
| radiologist-request | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1, In person, Remote, Routine, Urgent | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| radiologist-request | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation, Cancel, Send request | Notifications, Request consultation, Join meeting, Open MRI study, Close, Start dictation, Cancel, Send request | mismatch |
| radiologist-sign-off | panel | - | - | app |
| radiologist-sign-off | tabs | Accepted, Edited, Rejected |  | mismatch |
| radiologist-sign-off | buttons | ← Worklist, Request consultation, Next case →, Sign report (Ctrl+Enter), Cancel, Sign report | ← Worklist, Request consultation, Next case →, ›, Flag critical finding, Diffusion (DWI + ADC)No segmented core is available; a negative mask alone does not exclude ischemia., FLAIRFLAIR unavailable; DWI–FLAIR mismatch cannot be assessed., Core & scoreVolume unavailable. DWI-ASPECTS pending region-by-region review., HemorrhageSWI/GRE not performed; microbleeds or early hemorrhagic transformation cannot be definitively excluded., Mass effectNot read yet., VesselsIntracranial MR angiography was not included in this examination., + Add finding, •Suspected ischemic lesion in undetermined side MCA; acute infarction remains unconfirmed., •Hemorrhage not excluded., •Vessel status unknown., + Add impression, •Correlate with NIHSS and exact symptom onset before acute stroke treatment decisions., •Obtain DWI to assess acute restricted diffusion., •Obtain ADC or clinical correlation to exclude T2 shine-through., •If needed before treatment, add SWI/GRE and vessel imaging (MRA or CTA)., + Add recommendation, Sign report (Ctrl+Enter), Close sign-off, Keep editing, Sign and release | mismatch |
| radiologist-sign-off | order | header, content, toolbar | content | mismatch |
| physician-emergency-chair | content | 32 | 0 | -32 |
| physician-emergency-chair | panel | - | - | board |
| physician-emergency-chair | detail | - | - | app |
| physician-emergency-chair | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1, In person, Remote, Routine, Urgent | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| physician-emergency-chair | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation, Cancel, Send request | Notifications, Request consultation, Join meeting, Open MRI study, Close, Start dictation, Cancel, Send request | mismatch |
| hod-assign-chair | content | 32 | 0 | -32 |
| hod-assign-chair | panel | - | - | board |
| hod-assign-chair | detail | - | - | app |
| hod-assign-chair | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1, Dr. Tran Minh Khoa · requester, Dr. Le Hoang Anh ✕, + Add | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| hod-assign-chair | buttons | Request consultation, Assign chair, View details, Join meeting, View details, View minutes, Assign chair & participants, Cancel, Confirm assignment | Notifications, Request consultation, Open MRI study, Cancel, Confirm assignment | mismatch |
| physician-invitation | content | 32 | 0 | -32 |
| physician-invitation | detail | - | - | app |
| physician-invitation | columns | Case, Chair, Form, Status, Scheduled, Members |  | mismatch |
| physician-invitation | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| physician-invitation | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation, Decline, Accept invitation | Notifications, Request consultation, Close, Decline, Accept invitation, Scheduled26 Dec 2026, 14:30CON-1226-001Dr. Nguyen Thanh HaInter-department · Remotepending | mismatch |
| radiologist-opinions | buttons | Consultations, Take control, Submit opinion, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, Take control, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Submit opinion, Retry media, Leave meeting | mismatch |
| radiologist-decision | buttons | Consultations, Take control, Submit assessment, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, Take control, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), −, +, Jump to lesion (L), Start dictation, Submit assessment, Retry media, Leave meeting | mismatch |
| radiologist-decision | order | header, content | header, content, toolbar | mismatch |
| hod-people | buttons | Consultations, End meeting, + Invite, Assign as secretary, Invite clinician, Add external participant, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Invite clinician, Add external participant, Assign as secretary, Retry media, Leave meeting | mismatch |
| hod-invite | buttons | Consultations, End meeting, + Invite, Assign as secretary, Invite clinician, Add external participant, Unmute, Start camera, Share screen, Raise hand, React, Leave, Cancel, Send invitation | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Invite clinician, Add external participant, Assign as secretary, Cancel, Send invitation, Retry media, Leave meeting | mismatch |
| hod-end | buttons | Consultations, End meeting, Send, Unmute, Start camera, Share screen, Raise hand, React, Leave, Cancel, End meeting | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Send, Retry media, Leave meeting, Cancel, End meeting | mismatch |
| hod-awaiting | panel | - | - | app |
| hod-awaiting | tabs | Chat, Opinions, Decision, People |  | mismatch |
| hod-awaiting | buttons | Consultations, Finalize consensus | Consultation, Export PDF, Finalize consensus, Edit, Review MRI | mismatch |
| hod-awaiting | order | header, content | content | mismatch |
| hod-minutes | sidebar | - | - | app |
| hod-minutes | content | 32 | 0 | -32 |
| hod-minutes | tabs | Finalized, Read-only |  | mismatch |
| hod-minutes | buttons | Open MRI study | Consultation, Export PDF, Review MRI | mismatch |
| hod-minutes | order | header, toolbar, content | content | mismatch |
| physician-notifications | content | 32 | 0 | -32 |
| physician-notifications | columns | Consultation, Invited by, Form, Scheduled, Invitation, Action |  | mismatch |
| physician-notifications | tabs | 2, All5, Invitations1, Waiting for chair1, Live1, Finalized1 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| physician-notifications | buttons | 2, Request consultation, Decline, Accept invitation, Join meeting, View | Notifications, Invitation · CON-1226-001, Request consultation, Scheduled26 Dec 2026, 14:30CON-1226-001Dr. Nguyen Thanh HaInter-department · Remotepending | mismatch |
| radiologist-consultation:empty | tabs | All0, Invitations0, Waiting for chair0, Live0, Finalized0 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| radiologist-consultation:empty | buttons | Request consultation, Request consultation | Notifications, Request consultation, Request consultation | mismatch |
| radiologist-consultation:empty | order | header, toolbar, content | content, header, toolbar | mismatch |
| hod-details | content | 32 | 0 | -32 |
| hod-details | panel | - | - | board |
| hod-details | columns |  | Case, Chair, Form, Status, Scheduled, Members | mismatch |
| hod-details | tabs | Assigned | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| hod-details | buttons | Open MRI study, Start meeting, Join meeting | Notifications, Request consultation, Start meeting, Invite clinician, Open MRI study | mismatch |
| hod-join | sidebar | - | - | app |
| hod-join | content | 32 | 0 | -32 |
| hod-join | detail | - | - | app |
| hod-join | columns | Case, Chair, Form, Status, Scheduled, Members |  | mismatch |
| hod-join | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1 |  | mismatch |
| hod-join | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation, Cancel, Join meeting | Consultation, Unmute, Start camera, Test sound, Join meeting | mismatch |
| hod-join | order | header, toolbar, content | content | mismatch |
| radiologist-duplicate | content | 32 | 0 | -32 |
| radiologist-duplicate | panel | - | - | board |
| radiologist-duplicate | detail | - | - | app |
| radiologist-duplicate | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| radiologist-duplicate | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation, Cancel, Open session, Close | Notifications, Request consultation, Join meeting, Open MRI study | mismatch |
| radiologist-in-person | content | 32 | 0 | -32 |
| radiologist-in-person | panel | - | - | board |
| radiologist-in-person | detail | - | - | app |
| radiologist-in-person | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1, In person, Remote, Routine, Urgent | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| radiologist-in-person | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation, Cancel, Send request | Notifications, Request consultation, Join meeting, Open MRI study, Close, Start dictation, Cancel, Send request | mismatch |
| radiologist-sent | content | 32 | 0 | -32 |
| radiologist-sent | panel | - | - | board |
| radiologist-sent | detail | - | - | app |
| radiologist-sent | tabs | All5, Invitations1, Waiting for chair1, Live1, Finalized1 | All, Waiting for chair, Assigned, Live, Awaiting conclusion, Finalized, Invitations | mismatch |
| radiologist-sent | buttons | Request consultation, View request, View details, Join meeting, Finalize consensus, View minutes, Join consultation | Notifications, Request consultation, Join meeting, Open MRI study | mismatch |
| hod-opinions | tabs | Chat, Opinions, Decision, People, Myself, On behalf of external participant | Chat, Opinions, Decision, People | mismatch |
| hod-opinions | buttons | Consultations, End meeting, Submit opinion, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), −, +, Jump to lesion (L), Submit opinion, Retry media, Leave meeting | mismatch |
| hod-decision | buttons | Consultations, End meeting, Finalize consensus, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Start dictation, Submit assessment, Finalize consensus, Retry media, Leave meeting | mismatch |
| hod-decision | order | header, content | header, content, toolbar | mismatch |
| radiologist-people | buttons | Consultations, Take control, Unmute, Start camera, Share screen, Raise hand, React, Leave | Consultations, Take control, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), −, +, Jump to lesion (L), Retry media, Leave meeting | mismatch |
| hod-external | buttons | Consultations, End meeting, + Invite, Assign as secretary, Invite clinician, Add external participant, Unmute, Start camera, Share screen, Raise hand, React, Leave, Cancel, Add participant | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Invite clinician, Add external participant, Assign as secretary, Cancel, Add participant, Retry media, Leave meeting | mismatch |
| hod-secretary | buttons | Consultations, End meeting, + Invite, Assign as secretary, Invite clinician, Add external participant, Unmute, Start camera, Share screen, Raise hand, React, Leave, Cancel, Assign secretary | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Invite clinician, Add external participant, Assign as secretary, Cancel, Assign secretary, Retry media, Leave meeting | mismatch |
| hod-finalize | buttons | Consultations, Finalize consensus, Cancel, Confirm and finalize | Consultations, End meeting, Undo, Redo, Measure▸, Navigate▸, Display▸, Reset outline, Full screen (F11), DWI, ADC, FLAIR, −, +, Jump to lesion (L), Start dictation, Submit assessment, Finalize consensus, Retry media, Leave meeting, Cancel, Confirm and finalize | mismatch |

## Open questions and remaining checks

Login spacing lint and the image review were completed in the subsequent run. Check viewer fallback colors against actual rendering. Validate background stability, focus and scrolling on all dialogs and panels. Retain the original baseline while gates remain blocked.

## Follow-up checks

The previous shared-foundation run measured 29,008 errors, 1,554 warnings and 49 lint findings. An intermediate run measured 8,358 errors and 1,557 warnings. All subsequent comparisons use the original pre-edit baseline. The audit thresholds, reference images and sketch boards were left unchanged.

The Login password button now fills the available 48px field height. Login and Landing spacing uses the existing spacing scale and accounts for control borders. The overlay renderer uses the canonical mask and muted text tokens as fallbacks. Workspace type, buttons and tabular numerals are scoped separately. Week events reuse available lanes and retain their start and duration. The workspace owns the page gutter. The meeting tool rail and drawer use shared control sizing and scroll locking.

### Original warning regressions

| Route at 1024×768, default | Baseline | Prior | Current |
|---|---:|---:|---:|
| physician-room | 1 | 2 | 1 |
| hod-room | 0 | 1 | 0 |
| hod-people | 0 | 1 | 0 |
| hod-invite | 0 | 1 | 0 |
| hod-end | 0 | 1 | 0 |
| hod-opinions | 2 | 3 | 2 |
| hod-decision | 2 | 3 | 2 |
| hod-external | 0 | 1 | 0 |
| hod-secretary | 0 | 1 | 0 |
| hod-finalize | 3 | 4 | 3 |

Downward-only update dry run found 1 failures. No baseline was written.

- physician-consultation / 390x844 / error warnings 1 -> 2

### Intermediate to current measurements

| Rule | Intermediate | Current |
|---|---:|---:|
| ERROR alignment-X | 7 | 7 |
| ERROR alignment-Y | 4 | 4 |
| ERROR backdrop | 44 | 44 |
| ERROR container-clip-X | 0 | 1 |
| ERROR container-clip-Y | 1 | 1 |
| ERROR control | 2776 | 1640 |
| ERROR covered | 92 | 87 |
| ERROR edge | 791 | 208 |
| ERROR focus-return | 4 | 4 |
| ERROR focus-ring | 10 | 6 |
| ERROR focus-trap | 8 | 8 |
| ERROR footer | 12 | 12 |
| ERROR grid-width | 40 | 22 |
| ERROR layout-shift | 42 | 43 |
| ERROR numerals | 1674 | 216 |
| ERROR overlap | 488 | 501 |
| ERROR radius | 56 | 56 |
| ERROR scale-X | 700 | 127 |
| ERROR scale-Y | 215 | 182 |
| ERROR scroll-lock | 24 | 8 |
| ERROR target | 368 | 457 |
| ERROR text-clip | 16 | 16 |
| ERROR token-backgroundColor | 8 | 8 |
| ERROR type | 80 | 0 |
| ERROR uneven-X | 148 | 55 |
| ERROR uneven-Y | 434 | 311 |
| ERROR viewport | 316 | 357 |
| WARN inverted-X | 20 | 20 |
| WARN inverted-Y | 1537 | 1500 |
