# PR9.3 meeting review — 2027-01-01

Round `2026-12-31T18:59:16.762Z`. The meeting audit is clean. Full verification is still open. No baseline update or gate change.

## Evidence

The 14 routes below each have a default capture at 1440×900, 1280×720, 1024×768 and 390×844. Dialogs and tabs have their own route keys. The 56 reports contain zero current errors, warnings, inverted-Y warnings or reported layout shifts. The previous run had 56 inverted-Y warnings.

| Route | Error delta against tracked baseline |
| --- | ---: |
| physician-room | -138 |
| hod-room | -138 |
| hod-people | -151 |
| hod-invite | -164 |
| hod-end | -144 |
| hod-opinions | -156 |
| hod-decision | -170 |
| hod-external | -167 |
| hod-secretary | -167 |
| hod-finalize | -195 |
| radiologist-room | -137 |
| radiologist-opinions | -152 |
| radiologist-decision | -162 |
| radiologist-people | -141 |

See [the review log](ui-review-log.md) for paths, hashes and observations. All 56 PNGs match the manifest. Reviewed the 14 changed mobile originals and hod-external at 1440×900 against their contact sheets. The other 41 hashes match earlier reviews. Across 812 keys the log now indicates 15 full, 0 thumb, 443 inherited and 354 outstanding. The generated review status predates these entries and reports 369 outstanding with no missing keys.

The owner's run passed preflight, typecheck, build, synthetic tests, role checks, all four Login comparisons and standalone ratchet. Lint reported zero violations. Combined check and review status exited 1. Global errors stayed at 3,003 and warnings fell from 132 to 76. Ratchet compared 5,532 errors and 952 warnings against 3,003 and 76 without failures. Original rules reported 2,130 errors, 76 warnings and 58 regressions outside the meeting routes. In scope the original rules still flag 14 stacked panels at 342px instead of 400px and four dock overlaps in hod-decision on desktop. The stacked width follows 390 minus two 24px gutters. The current visible-region check reports no overlap.

## Sketch deviations

The 55 global parity findings remain in the report. For each of the 14 routes above, desktop panel width is 400px (delta 0). Content padding is 24px (delta +24) to keep the workspace inset. Button comparisons include the running viewer's sequence, slice and tool controls. The unavailable-media fixture offers Retry media and Leave meeting in place of live media actions. The finalize board counts dialog actions alone while the capture also includes the underlying workspace.

- physician-room and all four radiologist routes offer Follow chair in independent view. Take control would imply a different permission.
- hod-people, hod-invite, hod-external and hod-secretary distinguish clinician invitations from external attendance instead of a single + Invite action.
- Both roles' opinions and decision routes plus hod-finalize report header/content/toolbar instead of header/toolbar/content. The tab toolbar belongs inside the consultation panel alongside the viewer. Decision forms also expose dictation controls. The HoD decision flow includes assessment submission before finalization.
- hod-opinions uses a selector for the author so the four workspace tabs remain separate from the choice of participant.

## Open questions

The radiologist-room mobile capture shows only part of the study ID at the top. The measured header starts at y = -25px with height 177px. Physician and HoD room captures start farther down at y = -451px. These scrolled views cannot establish top-of-page clipping. Check the initial scroll position on the next capture.

This review changed the log and corrected the elapsed-time reference in `scripts/ui-pr.mjs`. No product styles, thresholds, tests or baseline were changed and no components were removed. No design commands or verification scripts were run during this review. The timer correction is pending runtime verification.
