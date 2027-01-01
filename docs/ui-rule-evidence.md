# Decisions pending · PR1

The original and current columns are the two pre-existing evaluations on the same 812 renders. No proposed rule has been applied. Keep 12,175 original errors visible alongside 4,362 current and 7,813 unresolved differences. See [the selector ledger](ui-error-ledger.md) and [the opened evidence](ui-triage-evidence.md).

## Telemetry correction

The local source matching dc.services.visualstudio.com is PowerShell 7.7.0 shipped with Codex, using Microsoft.ApplicationInsights 2.23.0 for startup telemetry. No PID-to-socket trace was retained, so the sending process cannot be established conclusively. POWERSHELL_TELEMETRY_OPTOUT=1 and DO_NOT_TRACK=1 are set in .env.example, .vscode/settings.json, .github/workflows/ui-verification.yml and scripts/ui-env.mjs. The parent process also requires the user's Codex config.toml settings before startup. These repository edits are uncommitted. The localhost preflight passed.

## Selection · 7,429 → 8 · 7,421 unresolved

Original palette parses hex and rgb(a) declarations and transparency. Current code adds only computed --ds-selection-fill and --ds-selection-edge from apps/web/src/styles/design-tokens.css, action over canvas at 20% and 64%. The old background count was 2,193. Four borders contributed 1,309 each. All eight remaining fills are modal backdrops on hod-finalize and radiologist-sign-off across four widths.

The isolated browser probe on radiologist-home rejected a red/blue 17% mix and rgb(1,2,3) in both versions. Only the current version accepted both the named fill and an inline copy of its formula. Value equality does not prove token provenance. Reject blanket mix exceptions. Require a CSS declaration check tracing references back to the two names, including existing --rad-selected and --rad-selected-line references. Reject undeclared literals, inline mixes even when equal, and unapproved custom properties. Retain computed checks. Inspect active nav, the context card and callouts. No count for this stricter proposal yet.

| Selector | 1440 evidence | sRGB channels |
|---|---|---|
| .rad-nav nav button.active | radiologist-home default | .141176 .200784 .243137 fill, .33098 .513098 .631373 edge |
| .rad-nav-bottom .rad-shift | radiologist-home default | .141176 .200784 .243137 fill, .33098 .513098 .631373 edge |
| .ph-bar:nth-child(3) .ph-filters button:first-child | physician-worklist empty | .141176 .200784 .243137 |
| .ph-bar:nth-child(2) .ph-filters button:first-child | physician-cases empty | .141176 .200784 .243137 |
| .desk-tools .desk-tabs button:first-child | physician-consultation error | .141176 .200784 .243137 |

[Full sidebar](../artifacts/ui/radiologist-home/1440x900-default.png) shows the active Home and context fills incorrectly rejected by v1. [Remaining dimmer](../artifacts/ui/hod-finalize/1440x900-default.png) is separate.

## Control · 1,967 → 1,631 · 336 unresolved

Original checks height, radius 6 and top border 1 on eligible inputs, selects and buttons outside nav. Current accepts any radius at least half the height on .rad-shift .rad-primary. All 336 disappearing rows are that pill. Proposal restricts the template to the measured nav 6, context 8 and exact Review pill 999. Enforce 6 elsewhere on controls, 8 on panels. Neither existing check validates every nav control. Keep the remaining 56 square clinical rail radius findings open.

| Radiologist Home selector at 1440 | x,y,w,h | Radius |
|---|---|---|
| .rad-nav nav button.active | 12,59,223,40 | 6 |
| .rad-nav nav button:nth-child(2) | 12,103,223,40 | 6 |
| .rad-nav nav button:nth-child(3) | 12,147,223,40 | 6 |
| .rad-nav-bottom .rad-shift | 12,608,223,119 | 8 |
| .rad-shift .rad-primary | 25,674,76.03,40 | 999 |

[Sidebar template](../artifacts/ui/radiologist-home/1440x900-default.png) shows the pill inside the lower card. The rule currently conflates it with table actions and calendar entries.

## Panel width · 56 → 0 · 56 unresolved

Original requires exactly 400 for marked panels. Current compares with inner parent width for desk below 1100 or consultation rail at width ≤1000 or height ≤600, otherwise 400, with 1px tolerance. All 56 are stacked, 21 at 728, 21 at 342 and 14 at 390. [1024 consultation](../artifacts/ui/radiologist-consultation/1024x768-default.png) shows a panel below a full-width list, where a fixed 400 leaves 328 unused.

| Selector | Route and condition | Width |
|---|---|---:|
| .desk-grid:nth-child(3) > aside.desk-panel | physician-consultation 1024 default | 728 |
| .desk-grid:nth-child(3) > div.desk-panel | hod-consultation 1024 loading | 728 |
| .desk-grid:nth-child(4) > aside.desk-panel | radiologist-duplicate 1024 default | 728 |
| .consultation-layout > aside.clinical-panel | physician-room 390 default | 390 |
| .viewer-layout > aside.clinical-panel | radiologist-reading-station 1440 default, outside marked-panel gate | 424.08 |

Only four distinct failing selector strings exist. [Complete measured width inventory](ui-panel-widths.md) includes the fifth comparison. Meeting uses --ds-meeting-width 400 at 1440, 1280 and 1024 and takes 390 when stacked. The 360 preview is Worklist. Propose three shared widths only, side 360, detail 392 and meeting 400. Stacked regions use available space. Decide whether Consultation desk should follow the implemented 400 or the board's 380 before assigning it. No page-specific tokens.

## Panel-toolbar · 0 → 0

Original tests every marked panel against [role=toolbar] or .toolbar. Current skips contained bars. Leave both unchanged. The 1440 probe found zero matching toolbar nodes on each of the following screens. These are coverage gaps. No failing selector or wrong intersection can be supplied from a zero count.

| Route | Measured panel selector | Measured data-ui-region toolbar | Intersection px² |
|---|---|---|---:|
| radiologist-decision | .consultation-layout > aside.clinical-panel | [1041,61,399,41] | 16359 |
| radiologist-room | .consult-rail | [1041,61,399,41] | 16359 |
| radiologist-people | [data-ui-region=panel] | [1041,61,399,41] | 16359 |
| radiologist-opinions | aside.clinical-panel | [1041,61,399,41] | 16359 |
| radiologist-consultation | aside.desk-panel | [280,106,1128,92] | 0 |

The first four panels are [1040,61,400,782]. Their tabs are children. [Decision rail](../artifacts/ui/radiologist-decision/1440x900-default.png) shows why a raw intersection alone would mislabel intended containment.

## Touch targets and overlap

Original and current each flag 461 coarse-pointer visual boxes. Supplemental geometry detects absolute pseudo-element extensions with pointer events enabled and negative insets. It found zero such extensions. Across all widths 9,672 enabled controls intersecting the viewport have a dimension below 44. This includes desktop controls outside the coarse-only rule. Pairwise bounding boxes excluding nested controls produce 77 possible intersections now and 756 if every undersized target is expanded symmetrically. These are geometric candidates before occlusion and ancestor clips. They do not prove clickability. Keep desktop 40 with separate 44 hit area, and coarse or 390 visual 44. Reserve space in Button, IconButton, Tab, Chip and Link layouts first. Verify neighboring hit points with elementFromPoint, keyboard focus and no positive overlap before accepting. No hit-slop applied.

Original and current overlap both report 504. They already skip ancestors, separate overlay contexts and do not add pseudo hit-slop. In a second run 476 pairs matched by selector and area within 0.1px². Intersecting both element rectangles with viewport and ancestor scroll clips leaves 456 with no shared visible area, 16 notification popup/tab pairs and 4 password toggle/input pairs. The other 28 were not reproducible at the same area. Nested matches 0. [Schedule](../artifacts/ui/physician-schedule/1024x768-long.png) illustrates off-scroll cells. [Notification](../artifacts/ui/physician-notifications/1440x900-default.png) overlaps a tab by 1,882.5px². [Sign-off](../artifacts/ui/radiologist-sign-off/1440x900-default.png) has a 1,296px² inset toggle intersection. Confirm documented overlay intent, input text clearance and popup dismissal before any exceptions. Proposal clips text ranges as well as controls to effective bounds. Do not subtract any of the 504 without approval.

## Reachability · supplemental diagnostic only

812 distinct keys, no capture failures. All 203 route/state pairs at each required width, plus 62 at 1280, yielded 671 full pages and 380 bottom screenshots. 131 bottom screenshots included inner scroll regions. All 148 measured inner offsets reached their targets within one pixel. No document exceeded its viewport width. At 390, 184 captures had wrapping navigation, with 39 two-row, 40 three-row and 105 four-row cases. The remaining 19 had no visible portal nav. At 1024 the full sidebar is still present on portal pages.

The separate ui-triage.mjs diagnostic emits ERROR unreachable-y when hidden/clip overflow exceeds client height and visible text or controls extend beyond the clip without an intervening scroll path. Only eight hidden overflow candidates occurred, all visually hidden accessibility labels. Zero confirmed unreachable errors. This is DOM and scroll evidence, not a keyboard, zoom or occlusion guarantee. It is intentionally outside the unchanged CI audit. The [20 sample findings](ui-triage-evidence.md) include offsets and follow-up actions.

The mock in tests/e2e/sketch-service.cjs returns [] for series/STU-2026-0042. The local request completed with HTTP 200. After eight seconds the canvas reported missing DWI, ADC and FLAIR. Fixture gap confirmed. A successful Cornerstone3D data path remains untested. For error states require centered message and Retry as one accessible group within the available content area, including when the sibling detail view has no data.

## Commands and limits

Ran npm.cmd run ui:preflight, ui:review-status with --round=step2 and --round=triage, and ui:test. Ran node --experimental-strip-types on scripts/ui-reach.ts, ui-panel-probe.ts, ui-map-probe.ts, ui-board-probe.ts, ui-visibility.ts and ui-parity-triage.ts. Ran node scripts/ui-triage.mjs. Local helper scripts under artifacts/ui created contact sheets and appended observations. Compare artifacts/ui/reach/{captures.md,visibility.json,parity-triage.json,unreachable.json}. Earlier gate reports remain frozen. No full gate or product fixes in this triage round.
