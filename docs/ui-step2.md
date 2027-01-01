# PR1 · Step 2 · 28 December 2026

**Blocked.** The full check exited 1. The two audit totals below describe the same 812 captures. Both retain all 59 routes and all baseline keys. No baseline update, waiver, product edit, sketch edit or Step 3 triage.

## Measurements

| Run | Keys | Errors | Warnings | Meaning |
|---|---|---|---|---|
| Historical report | 812 | 75071 | 1913 | docs/ui-baseline.md, separate earlier run |
| PR1 baseline v1 | 812 | 74903 | 1913 | Pre-edit audit and frozen baseline, all keys and by-rule counts match |
| Initial shared foundation | 812 | 31319 | 2684 | First combined run, 49 lint errors |
| Shared foundation follow-up | 812 | 29008 | 1554 | Prior PR1 result, 49 lint errors, not the starting baseline |
| Typography, controls, calendar and meeting spacing | 812 | 8358 | 1557 | Intermediate gate, lint clean |
| Shell gutters, rail and panel polish | 812 | 4381 | 1520 | Before the mobile tab adjustment |
| Step 2 current rules (v2) | 812 | 4362 | 1513 | New capture after the mobile tab adjustment |
| Step 2 original rules (v1 comparison) | 812 | 12175 | 1513 | Replayed original checks on the same rendered pages before keyboard interaction |

Use 74,903 → 12,175 for the comparable reduction of 62,728 occurrences (83.75%). Warnings fell by 400. The 29,008 result came after shared navigation, components, token and overlay work, not a smaller dataset. The first two combined runs are preserved as aggregate log evidence only. Do not attribute their changes to CSS alone.

The historical report differs from the fresh pre-edit capture by 168 errors. Its table includes 306 more type findings and 172 fewer edge findings. The old raw run is insufficient to establish a cause for each delta. No route or state was removed. The pre-edit commit ID is b79eaa41d0207bec5099a4406a790535b26d86c3. The SHA-256 of the frozen file before and after is 3168e75f6883e4c8e5c0a79d6b9d9b4674a107e6d0bc379b91fb959301876491.

## Baseline v2 · diagnostic reference only

The v2 measurement is recorded in artifacts/ui/check.json. The comparable v1 measurement is in artifacts/ui/original-rules.json. The original artifacts/ui/baseline.json remains the sole ratchet baseline. No alternate baseline has been authorized for updates. The configured limits and 24 literal palette values matched across this check. Four historical edits were reconstructed from the saved prepare and refine scripts. The complete earlier working tree was not versioned, so this is a reconstruction of the known differences.

| Rule | Original definition | Existing definition | Original now | Existing now | Difference |
|---|---|---|---|---|---|
| Selection colors | Literal token palette | Also resolve selection fill and edge | 7429 | 8 | 7421 |
| Control | 6px radius for audited controls | Pill radius on .rad-shift .rad-primary | 1967 | 1631 | 336 |
| Panel width | Exactly 400px | Parent content width if stacked, tolerance 1px | 56 | 0 | 56 |
| Panel toolbar | All intersecting toolbars | Exclude contained toolbars | 0 | 0 | 0 |

Stacked means .desk-panel below 1100px width or .consult-rail at width ≤1000px or height ≤600px. The selection delta is 2,185 background findings and 1,309 on each border side. These differences total 7,813 unresolved occurrences. No rule change is approved by this comparison. The original and existing checks both block on errors. Both ratchets passed including strict dry runs with zero missing, duplicate, extra or regressing keys. All 59 route totals decreased against v1. No update command was used.

## Gate and coverage

One npm run ui:preflight passed. npm run ui:check completed 812 fresh PNGs with zero capture failures, 4,362 errors across 465 keys and 52 routes, 1,513 warnings, 60/60 structural comparisons failing, zero lint findings and 4/4 pixel-identical hovered Login cards. The full check recorded 126 unreviewed images before observations were added. No full-background comparison was performed. npm run ui:test, npm run ui:lint, npm run typecheck, npm run build, npm run ui:roles (13) and node --experimental-strip-types --test tests/frontend/*.test.mjs (30) passed. Build warnings included browser externalization and large chunks.

Physician Consultation at 390×844, error state, moved from 4 errors and 2 warnings to 1 error and 1 warning under the existing rules. The original rules count six additional color errors. The baseline has 1 warning. The tab row now fits. The desk-grid edge finding remains.

Before refresh 803 hashes matched and 9 PNGs differed from the old manifest. After capture 686 matched and 126 required review (10 physician, 36 HoD, 50 IT and 30 radiologist). All nine earlier paths are included. Step 2 coverage was 0 full-size opens, 339 thumbnail opens and 473 inherited by hash, with zero missing keys. The combined gate summary remains an unmodified pre-review snapshot.

Viewed 339 distinct current screenshots on scaled sheets, including all 236 default images, all changes and the random sample. The other 473 rely on prior hash-identical observations. This was a layout review, not full-resolution verification of all text. Some MRI fixtures showed loading or missing series. Key visual issues include the cut-off request footer at 1280×720, cropped mobile table columns, sidebar names at the bottom edge and the notification popup over filters.

## Random spot check

20 paths drawn without replacement via crypto.randomInt from the sorted pre-capture manifest, before inspecting their new content. Each was reopened and described again. The last dated row for the path matches both the manifest and disk digest in [the review log](ui-review-log.md).

| Route | Viewport | State | PNG path | Observation |
|---|---|---|---|---|
| it-quarantine | 390x844 | long | [artifacts/ui/it-quarantine/390x844-long.png](../artifacts/ui/it-quarantine/390x844-long.png) | Top navigation wraps above Backup now. The PACS badge is right aligned, and the Backups heading is cut at the bottom. |
| radiologist-decision | 1280x720 | default | [artifacts/ui/radiologist-decision/1280x720-default.png](../artifacts/ui/radiologist-decision/1280x720-default.png) | Consultations at top left, missing series across three panes. The vote tally fits in the right rail above Leave meeting. |
| it-models | 1440x900 | error | [artifacts/ui/it-models/1440x900-error.png](../artifacts/ui/it-models/1440x900-error.png) | Model versions highlighted on the left. Amber message and Retry replace the list. The right and lower workspace are empty. |
| it-quarantine | 1024x768 | one | [artifacts/ui/it-quarantine/1024x768-one.png](../artifacts/ui/it-quarantine/1024x768-one.png) | Quarantine selected, Backup now at top right. Empty studies above disconnected PACS and a verified backup. Retention near bottom. |
| physician-schedule | 1024x768 | long | [artifacts/ui/physician-schedule/1024x768-long.png](../artifacts/ui/physician-schedule/1024x768-long.png) | My schedule active, week controls top right. Saturday 14:30 Live block fits. Long account name wraps beside the selected panel below. |
| it-quarantine | 1024x768 | empty | [artifacts/ui/it-quarantine/1024x768-empty.png](../artifacts/ui/it-quarantine/1024x768-empty.png) | Quarantine active, disconnected PACS at right. The backup date is a dash with No backup above the retention row. |
| physician-worklist | 390x844 | empty | [artifacts/ui/physician-worklist/390x844-empty.png](../artifacts/ui/physician-worklist/390x844-empty.png) | Worklist selected in wrapped navigation. Four zero metrics lead to search and No matching studies, with the next schedule heading cut below. |
| hod-home | 1280x720 | empty | [artifacts/ui/hod-home/1280x720-empty.png](../artifacts/ui/hod-home/1280x720-empty.png) | Home active, four empty metrics above overdue and workload cards. Consultations, leave and schedule stack at right without overlapping. |
| radiologist-home | 390x844 | long | [artifacts/ui/radiologist-home/390x844-long.png](../artifacts/ui/radiologist-home/390x844-long.png) | Home highlighted above a five-line greeting. Metrics form two columns. Review stays on the right of the priority case near the bottom. |
| hod-cases | 390x844 | default | [artifacts/ui/hod-cases/390x844-default.png](../artifacts/ui/hod-cases/390x844-default.png) | Department cases active in top navigation. Radiologist column cut at right after Patient. Case details begin below two rows. |
| it-quarantine | 390x844 | empty | [artifacts/ui/it-quarantine/390x844-empty.png](../artifacts/ui/it-quarantine/390x844-empty.png) | Backup now below the wrapped header. No records above PACS, disconnected badge on the right, Backups title partly below view. |
| radiologist-worklist | 1280x720 | error | [artifacts/ui/radiologist-worklist/1280x720-error.png](../artifacts/ui/radiologist-worklist/1280x720-error.png) | Worklist highlighted, Refresh at top right. Retry beside failed load and a separate empty detail prompt. Queue unavailable above Settings. |
| hod-consultation | 1024x768 | loading | [artifacts/ui/hod-consultation/1024x768-loading.png](../artifacts/ui/hod-consultation/1024x768-loading.png) | Consultation selected, Request at top right. Three blank loading rows below search and a second panel continuing below view. |
| radiologist-schedule | 390x844 | default | [artifacts/ui/radiologist-schedule/390x844-default.png](../artifacts/ui/radiologist-schedule/390x844-default.png) | My schedule highlighted. Week and Month beside the name. Only Monday and Tuesday fit, with noon near the bottom. |
| radiologist-reports | 1024x768 | empty | [artifacts/ui/radiologist-reports/1024x768-empty.png](../artifacts/ui/radiologist-reports/1024x768-empty.png) | Reports active, search ends at the right edge of filters. No signed reports strip above a blank area, No critical cases above Settings. |
| it-audit | 1280x720 | default | [artifacts/ui/it-audit/1280x720-default.png](../artifacts/ui/it-audit/1280x720-default.png) | Audit log selected, All dates beside the heading. Empty event table and unselected right panel extend almost to the bottom. |
| radiologist-worklist | 1024x768 | empty | [artifacts/ui/radiologist-worklist/1024x768-empty.png](../artifacts/ui/radiologist-worklist/1024x768-empty.png) | Refresh at top right over zero urgency counts. No matching studies and selection prompt stack under search, profile fully visible at bottom. |
| hod-home | 1280x720 | long | [artifacts/ui/hod-home/1280x720-long.png](../artifacts/ui/hod-home/1280x720-long.png) | Long welcome wraps over the metrics. Join visible in right rail. Schedule action and long sidebar name clipped at the bottom. |
| hod-doctors | 1024x768 | one | [artifacts/ui/hod-doctors/1024x768-one.png](../artifacts/ui/hod-doctors/1024x768-one.png) | Doctors selected, Assignment policy at upper right. One row above 31 open cases, profile fields continue below viewport. |
| radiologist-worklist | 390x844 | many | [artifacts/ui/radiologist-worklist/390x844-many.png](../artifacts/ui/radiologist-worklist/390x844-many.png) | Worklist highlighted in top navigation. Critical 18, Urgent 0 and Routine 0 stacked vertically. Filter worklist near bottom, no rows yet visible. |

## All 126 paths requiring review after recapture

The first nine were already out of sync before the full run. All entries below have matching observations at thumbnail resolution.

| Route | Viewport | State | PNG path | Observation |
|---|---|---|---|---|
| physician-consultation | 390x844 | error | [artifacts/ui/physician-consultation/390x844-error.png](../artifacts/ui/physician-consultation/390x844-error.png) | Consultation has a blue focus ring in the top navigation. Retry appears above the title. The two-line Awaiting conclusion now aligns with Finalized on the right. Blank space follows search. |
| physician-consultation | 390x844 | empty | [artifacts/ui/physician-consultation/390x844-empty.png](../artifacts/ui/physician-consultation/390x844-empty.png) | Zero badges span the top navigation. Request is to the right of Notifications. No consultations yet sits near the bottom with the lower Request action partly below the fold. |
| physician-consultation | 390x844 | default | [artifacts/ui/physician-consultation/390x844-default.png](../artifacts/ui/physician-consultation/390x844-default.png) | The selected case wraps under Case. Chair is visible, the next column is cut at the right edge, and a green Live strip begins below the row. |
| physician-consultation | 390x844 | long | [artifacts/ui/physician-consultation/390x844-long.png](../artifacts/ui/physician-consultation/390x844-long.png) | The long patient name fills three lines under the selected study ID. The Chair column starts beyond the visible right edge. Only the top of the Live panel is visible below. |
| physician-consultation | 390x844 | one | [artifacts/ui/physician-consultation/390x844-one.png](../artifacts/ui/physician-consultation/390x844-one.png) | Navigation shows one Consultation. One selected row sits below search, the right edge cuts the next column after Chair, and Live spans the panel below. |
| physician-emergency-chair | 390x844 | default | [artifacts/ui/physician-emergency-chair/390x844-default.png](../artifacts/ui/physician-emergency-chair/390x844-default.png) | Auto-save and dictation controls sit at the top of the scrolled dialog. The checkbox is checked below the date field and Cancel and disabled Send are fully visible at bottom right. |
| physician-invitation | 390x844 | default | [artifacts/ui/physician-invitation/390x844-default.png](../artifacts/ui/physician-invitation/390x844-default.png) | The dimmed navigation stays visible above the centered pending invitation. Close, Decline and blue Accept fit across its bottom, with a pending card visible behind. |
| physician-notifications | 390x844 | default | [artifacts/ui/physician-notifications/390x844-default.png](../artifacts/ui/physician-notifications/390x844-default.png) | The invitation popup hangs below Notifications and covers the left filter and part of Waiting for chair. The pending card remains visible below the tabs. |
| physician-consultation | 390x844 | many | [artifacts/ui/physician-consultation/390x844-many.png](../artifacts/ui/physician-consultation/390x844-many.png) | Top navigation shows 36 worklist and 18 consultations. The Chair column is at the right edge. The second study row continues below the viewport. |
| physician-cases | 1440x900 | many | [artifacts/ui/physician-cases/1440x900-many.png](../artifacts/ui/physician-cases/1440x900-many.png) | Cases highlighted on left, plan pending down table, recorded decision panel with two actions on right. Rows continue below viewport. |
| hod-home | 1280x720 | default | [artifacts/ui/hod-home/1280x720-default.png](../artifacts/ui/hod-home/1280x720-default.png) | Home greeting above four metrics. Consultations and schedule stack on right with Open my schedule fully visible at bottom. |
| hod-dashboard | 1280x720 | default | [artifacts/ui/hod-dashboard/1280x720-default.png](../artifacts/ui/hod-dashboard/1280x720-default.png) | Dashboard has paired Saturday bars left and one-case donut right. Overdue table starts at bottom edge. |
| hod-doctors | 1280x720 | default | [artifacts/ui/hod-doctors/1280x720-default.png](../artifacts/ui/hod-doctors/1280x720-default.png) | Manage doctors tab selected, detail rail on right with 31 open. Assigned cases button flush with bottom. |
| hod-home | 1024x768 | loading | [artifacts/ui/hod-home/1024x768-loading.png](../artifacts/ui/hod-home/1024x768-loading.png) | Home selected. Loading department near top left of otherwise blank workspace. Settings and account pinned low on rail. |
| hod-dashboard | 1024x768 | loading | [artifacts/ui/hod-dashboard/1024x768-loading.png](../artifacts/ui/hod-dashboard/1024x768-loading.png) | Dashboard highlighted, Loading department alone above empty main area. Profile stays bottom left. |
| hod-consultation | 1280x720 | default | [artifacts/ui/hod-consultation/1280x720-default.png](../artifacts/ui/hod-consultation/1280x720-default.png) | Consultation selected, Scheduled header cut beside Live panel, Assigned step reaches bottom below three actions. |
| hod-cases | 1024x768 | loading | [artifacts/ui/hod-cases/1024x768-loading.png](../artifacts/ui/hod-cases/1024x768-loading.png) | Loading department alone at top, Department cases highlighted on left. Profile beside blank lower workspace. |
| hod-doctors | 1024x768 | loading | [artifacts/ui/hod-doctors/1024x768-loading.png](../artifacts/ui/hod-doctors/1024x768-loading.png) | Doctors highlighted. Loading department at upper left of blank main area. Sidebar profile near bottom. |
| hod-home | 1024x768 | default | [artifacts/ui/hod-home/1024x768-default.png](../artifacts/ui/hod-home/1024x768-default.png) | Home highlighted, four tiles above full-width cards. Reassign and Join align right, Leave requests partly visible at bottom. |
| hod-assignment | 1024x768 | loading | [artifacts/ui/hod-assignment/1024x768-loading.png](../artifacts/ui/hod-assignment/1024x768-loading.png) | Loading department above empty workspace. Assignment policy highlighted and profile remains bottom left. |
| hod-dashboard | 1024x768 | empty | [artifacts/ui/hod-dashboard/1024x768-empty.png](../artifacts/ui/hod-dashboard/1024x768-empty.png) | Dashboard selected. Four zero or blank metrics across top, no data messages in stacked charts down to reviewer coverage. |
| hod-schedule | 1024x768 | default | [artifacts/ui/hod-schedule/1024x768-default.png](../artifacts/ui/hod-schedule/1024x768-default.png) | Today and week navigation at upper right. Grid shows Thursday to Sunday, selected Saturday 14:30 block above partially visible detail panel. |
| hod-cases | 1024x768 | empty | [artifacts/ui/hod-cases/1024x768-empty.png](../artifacts/ui/hod-cases/1024x768-empty.png) | Department cases selected. Zero tabs above empty table with Waiting at right, blank below. |
| hod-doctors | 1024x768 | empty | [artifacts/ui/hod-doctors/1024x768-empty.png](../artifacts/ui/hod-doctors/1024x768-empty.png) | Doctors selected with zero badges. Filter at right, No matches over unselected detail prompt and blank space below. |
| hod-consultation | 1280x720 | error | [artifacts/ui/hod-consultation/1280x720-error.png](../artifacts/ui/hod-consultation/1280x720-error.png) | Tabs remain above search. Unavailable and Retry centered, empty right side and escalation unavailable above settings. |
| hod-assignment | 1024x768 | error | [artifacts/ui/hod-assignment/1024x768-error.png](../artifacts/ui/hod-assignment/1024x768-error.png) | Assignment policy selected. Unavailable and Retry at top, blank right side, escalation warning above settings. |
| hod-home | 1280x720 | long | [artifacts/ui/hod-home/1280x720-long.png](../artifacts/ui/hod-home/1280x720-long.png) | Long welcome wraps over the metrics. Join visible in right rail. Schedule action and long sidebar name clipped at the bottom. |
| hod-doctors | 1280x720 | long | [artifacts/ui/hod-doctors/1280x720-long.png](../artifacts/ui/hod-doctors/1280x720-long.png) | Single selected doctor row and 31 open on right. Long account name cut off beneath Help and support. |
| hod-assignment | 1280x720 | long | [artifacts/ui/hod-assignment/1280x720-long.png](../artifacts/ui/hod-assignment/1280x720-long.png) | Validation moved right of method and threshold. Long profile wraps down to lower edge beneath Help. |
| hod-home | 1280x720 | one | [artifacts/ui/hod-home/1280x720-one.png](../artifacts/ui/hod-home/1280x720-one.png) | One overdue case with Reassign at right, one reviewer underneath. Schedule action visible beneath Leave requests in right column. |
| hod-consultation | 1280x720 | long | [artifacts/ui/hod-consultation/1280x720-long.png](../artifacts/ui/hod-consultation/1280x720-long.png) | Long selected patient wraps in first column, scheduled date cut beside Join panel and profile clipped at bottom left. |
| hod-consultation | 1280x720 | one | [artifacts/ui/hod-consultation/1280x720-one.png](../artifacts/ui/hod-consultation/1280x720-one.png) | Single Live row under filters. Scheduled header squeezed at right before details and session progress cut after Assigned. |
| hod-home | 1024x768 | one | [artifacts/ui/hod-home/1024x768-one.png](../artifacts/ui/hod-home/1024x768-one.png) | One open and one overdue at top. View consultations spans card below Join, leave content clipped below viewport. |
| hod-dashboard | 1024x768 | one | [artifacts/ui/hod-dashboard/1024x768-one.png](../artifacts/ui/hod-dashboard/1024x768-one.png) | Four dashboard tiles end in 1 of 1 on right. Saturday bars above blue Overdue donut near bottom. |
| hod-doctors | 1024x768 | one | [artifacts/ui/hod-doctors/1024x768-one.png](../artifacts/ui/hod-doctors/1024x768-one.png) | Doctors selected, Assignment policy at upper right. One row above 31 open cases, profile fields continue below viewport. |
| hod-doctors | 1280x720 | many | [artifacts/ui/hod-doctors/1280x720-many.png](../artifacts/ui/hod-doctors/1280x720-many.png) | Left rail shows 18 consultations but doctor table has one visible row. Right detail panel reaches bottom at blue action. |
| hod-assignment | 1024x768 | one | [artifacts/ui/hod-assignment/1024x768-one.png](../artifacts/ui/hod-assignment/1024x768-one.png) | One overdue beside the workload card. By specialty selected and validation extends below screen. |
| hod-cases | 1024x768 | many | [artifacts/ui/hod-cases/1024x768-many.png](../artifacts/ui/hod-cases/1024x768-many.png) | 36 All and 18 overdue above scrolling table. Details buttons at right align with red badges. Next row clipped below. |
| hod-assignment | 1024x768 | many | [artifacts/ui/hod-assignment/1024x768-many.png](../artifacts/ui/hod-assignment/1024x768-many.png) | 18 overdue on left. Threshold 45 on right and Validation cut at bottom below workload bar. |
| hod-schedule | 1024x768 | many | [artifacts/ui/hod-schedule/1024x768-many.png](../artifacts/ui/hod-schedule/1024x768-many.png) | Schedule active on left. Weekday and clock labels mostly outside view. Fifth simultaneous event cut at right above selected detail. |
| hod-people | 1440x900 | default | [artifacts/ui/hod-people/1440x900-default.png](../artifacts/ui/hod-people/1440x900-default.png) | Missing series spans three panes between toolbar and People list. Four members and zero external participants above bottom controls. |
| hod-end | 1440x900 | default | [artifacts/ui/hod-end/1440x900-default.png](../artifacts/ui/hod-end/1440x900-default.png) | End meeting confirmation centered over dark three-pane viewer. Cancel and End on right, dim chat composer at bottom. |
| hod-people | 390x844 | default | [artifacts/ui/hod-people/390x844-default.png](../artifacts/ui/hod-people/390x844-default.png) | Gray loading panel below stacked tools. People active on right and two invite controls fit above In meeting heading at bottom. |
| hod-end | 390x844 | default | [artifacts/ui/hod-end/390x844-default.png](../artifacts/ui/hod-end/390x844-default.png) | End meeting message wraps above two actions. Missing series text crowds sequence area just below dialog. Chat below slider. |
| hod-decision | 1440x900 | default | [artifacts/ui/hod-decision/1440x900-default.png](../artifacts/ui/hod-decision/1440x900-default.png) | Toolbar left of gray loading area. Decision rail shows assessment and conclusion, with Finalize above bottom media bar. |
| hod-opinions | 390x844 | default | [artifacts/ui/hod-opinions/390x844-default.png](../artifacts/ui/hod-opinions/390x844-default.png) | End meeting at top right, missing-series notice crosses DWI/ADC/FLAIR area. Opinions selected and Myself near bottom edge. |
| it-ops | 1280x720 | default | [artifacts/ui/it-ops/1280x720-default.png](../artifacts/ui/it-ops/1280x720-default.png) | Ops selected, line chart left and 246 ring right. First failed job reaches lower edge. |
| it-home | 1280x720 | loading | [artifacts/ui/it-home/1280x720-loading.png](../artifacts/ui/it-home/1280x720-loading.png) | Home selected beside loading label. Right workspace empty and Refresh stays low in sidebar. |
| it-models | 1280x720 | default | [artifacts/ui/it-models/1280x720-default.png](../artifacts/ui/it-models/1280x720-default.png) | Three tiles above inactive row, Version detail at right with Lifecycle near bottom and profile near edge. |
| it-accounts | 1280x720 | loading | [artifacts/ui/it-accounts/1280x720-loading.png](../artifacts/ui/it-accounts/1280x720-loading.png) | Loading system data near upper left opposite Accounts rail, rest of workspace empty down to profile. |
| it-quarantine | 1280x720 | loading | [artifacts/ui/it-quarantine/1280x720-loading.png](../artifacts/ui/it-quarantine/1280x720-loading.png) | Quarantine highlighted. Loading label above blank workspace, profile at lower left. |
| it-ops | 1280x720 | empty | [artifacts/ui/it-ops/1280x720-empty.png](../artifacts/ui/it-ops/1280x720-empty.png) | Zero queue and failures. No data on both chart panels and service details continue at bottom right. |
| it-audit | 1280x720 | loading | [artifacts/ui/it-audit/1280x720-loading.png](../artifacts/ui/it-audit/1280x720-loading.png) | Audit log selected, loading line alone at top, Refresh and profile below navigation, blank right side. |
| it-schedule | 1280x720 | default | [artifacts/ui/it-schedule/1280x720-default.png](../artifacts/ui/it-schedule/1280x720-default.png) | Plan task above empty time grid, truncated day at right before Upcoming panel. Clock extends to lower edge. |
| it-home | 1024x768 | default | [artifacts/ui/it-home/1024x768-default.png](../artifacts/ui/it-home/1024x768-default.png) | Home selected with four metrics, backup time wraps on right. Stacked services reach Quarantine at bottom. |
| it-models | 1280x720 | empty | [artifacts/ui/it-models/1280x720-empty.png](../artifacts/ui/it-models/1280x720-empty.png) | Zero versions and empty table. Empty right detail column extends nearly to bottom. |
| it-home | 1024x768 | loading | [artifacts/ui/it-home/1024x768-loading.png](../artifacts/ui/it-home/1024x768-loading.png) | Home active over Accounts and Model versions. Loading at top, no metrics or detail rail, profile at bottom. |
| it-ops | 1024x768 | default | [artifacts/ui/it-ops/1024x768-default.png](../artifacts/ui/it-ops/1024x768-default.png) | Four metrics above line chart, 246 donut with percentages at right, Failed jobs starts at bottom. |
| it-ops | 1024x768 | loading | [artifacts/ui/it-ops/1024x768-loading.png](../artifacts/ui/it-ops/1024x768-loading.png) | Ops dashboard selected. Loading at top of otherwise blank area. Refresh and profile near lower left. |
| it-accounts | 1024x768 | loading | [artifacts/ui/it-accounts/1024x768-loading.png](../artifacts/ui/it-accounts/1024x768-loading.png) | Accounts highlighted. Loading system data at upper left, blank right side, Refresh above Settings. |
| it-audit | 1280x720 | empty | [artifacts/ui/it-audit/1280x720-empty.png](../artifacts/ui/it-audit/1280x720-empty.png) | Audit filters above No matching events, right rail shows no selection. Large empty table below. |
| it-accounts | 1024x768 | default | [artifacts/ui/it-accounts/1024x768-default.png](../artifacts/ui/it-accounts/1024x768-default.png) | Accounts active. Sync from HRM at right, Missing a role row over details. HRM synchronization cut at bottom. |
| it-models | 1024x768 | loading | [artifacts/ui/it-models/1024x768-loading.png](../artifacts/ui/it-models/1024x768-loading.png) | Model versions highlighted on left, loading by logo level. No model cards at right or below. |
| it-home | 1280x720 | error | [artifacts/ui/it-home/1280x720-error.png](../artifacts/ui/it-home/1280x720-error.png) | Home highlighted. Amber unavailable message and Retry near top, profile reaches lower edge, blank right. |
| it-quarantine | 1024x768 | default | [artifacts/ui/it-quarantine/1024x768-default.png](../artifacts/ui/it-quarantine/1024x768-default.png) | Quarantine selected with empty studies table. PACS badge right, backup date below, retention near bottom. |
| it-audit | 1024x768 | loading | [artifacts/ui/it-audit/1024x768-loading.png](../artifacts/ui/it-audit/1024x768-loading.png) | Audit log highlighted. Loading text at upper left, blank right, Refresh and profile low in sidebar. |
| it-ops | 1024x768 | empty | [artifacts/ui/it-ops/1024x768-empty.png](../artifacts/ui/it-ops/1024x768-empty.png) | Queue and failures both zero, empty chart messages above Failed jobs. Service status visible below on right. |
| it-schedule | 1024x768 | loading | [artifacts/ui/it-schedule/1024x768-loading.png](../artifacts/ui/it-schedule/1024x768-loading.png) | Schedule highlighted under Audit log, loading at top of blank workspace. Refresh stays low on left. |
| it-accounts | 1280x720 | error | [artifacts/ui/it-accounts/1280x720-error.png](../artifacts/ui/it-accounts/1280x720-error.png) | Accounts selected. Amber unavailable text and Retry at top of empty body. Profile remains at lower left. |
| it-accounts | 1024x768 | empty | [artifacts/ui/it-accounts/1024x768-empty.png](../artifacts/ui/it-accounts/1024x768-empty.png) | Zero account tabs above empty table, HRM metrics below show dashes with Sync now across bottom. |
| it-schedule | 1024x768 | default | [artifacts/ui/it-schedule/1024x768-default.png](../artifacts/ui/it-schedule/1024x768-default.png) | My schedule selected, Plan task at left over clock and Mon to Thu. Next day clipped at right and no task selected below. |
| it-schedule | 1024x768 | empty | [artifacts/ui/it-schedule/1024x768-empty.png](../artifacts/ui/it-schedule/1024x768-empty.png) | No alert card in rail. Empty Mon to Thu grid with partial next day and Selected section below. |
| it-ops | 1280x720 | long | [artifacts/ui/it-ops/1280x720-long.png](../artifacts/ui/it-ops/1280x720-long.png) | Logo clipped above Home. Long failure reason reaches table edge, outcome ring on right, sidebar profile truncated below. |
| it-home | 1280x720 | one | [artifacts/ui/it-home/1280x720-one.png](../artifacts/ui/it-home/1280x720-one.png) | One listed failure and account. Right column ends with Open my schedule, profile low on left. |
| it-accounts | 1280x720 | long | [artifacts/ui/it-accounts/1280x720-long.png](../artifacts/ui/it-accounts/1280x720-long.png) | Logo cut at top left, repeated name fills first column and wraps in right detail. HRM continues below viewport. |
| it-ops | 1280x720 | one | [artifacts/ui/it-ops/1280x720-one.png](../artifacts/ui/it-ops/1280x720-one.png) | Two peaks in load chart and 246 ring right. One failed row just visible below charts. |
| it-models | 1280x720 | long | [artifacts/ui/it-models/1280x720-long.png](../artifacts/ui/it-models/1280x720-long.png) | Repeated version wraps in inactive tile, right panel still shows Lifecycle, long user name cut below Help. |
| it-accounts | 1280x720 | one | [artifacts/ui/it-accounts/1280x720-one.png](../artifacts/ui/it-accounts/1280x720-one.png) | Single account row ends in dash. Details and HRM metrics occupy right rail, errors line near bottom. |
| it-models | 1280x720 | one | [artifacts/ui/it-models/1280x720-one.png](../artifacts/ui/it-models/1280x720-one.png) | Single v2.2 row beneath Import version. Right rail lists dashes, then Lifecycle ending in Passed. |
| it-quarantine | 1280x720 | one | [artifacts/ui/it-quarantine/1280x720-one.png](../artifacts/ui/it-quarantine/1280x720-one.png) | Backup now above empty studies table with PACS below. Right backup rail shows history and verification actions. |
| it-audit | 1280x720 | one | [artifacts/ui/it-audit/1280x720-one.png](../artifacts/ui/it-audit/1280x720-one.png) | Audit log with All dates and no events. Right panel has no selection, failed jobs card above low profile. |
| it-schedule | 1280x720 | one | [artifacts/ui/it-schedule/1280x720-one.png](../artifacts/ui/it-schedule/1280x720-one.png) | Schedule active, alert at lower left. Grid ends in a partial day beside No upcoming maintenance. |
| it-home | 1280x720 | many | [artifacts/ui/it-home/1280x720-many.png](../artifacts/ui/it-home/1280x720-many.png) | 18 missing roles shown. Three job rows over accounts, schedule card bottom right, last account cut off. |
| it-home | 1024x768 | one | [artifacts/ui/it-home/1024x768-one.png](../artifacts/ui/it-home/1024x768-one.png) | One missing role metric and Details at right of account row. Quarantine follows service card at bottom. |
| it-ops | 1024x768 | one | [artifacts/ui/it-ops/1024x768-one.png](../artifacts/ui/it-ops/1024x768-one.png) | 219 queued beside 6 failures, line chart above outcome ring, bottom shows only Failed jobs heading. |
| it-accounts | 1024x768 | one | [artifacts/ui/it-accounts/1024x768-one.png](../artifacts/ui/it-accounts/1024x768-one.png) | One account selected with Missing a role. Manage access below details and HRM panel continues past bottom. |
| it-models | 1024x768 | one | [artifacts/ui/it-models/1024x768-one.png](../artifacts/ui/it-models/1024x768-one.png) | Import version at upper right, v2.2 inactive in single row, detail fields below reach Adapted Dice. |
| it-models | 1280x720 | many | [artifacts/ui/it-models/1280x720-many.png](../artifacts/ui/it-models/1280x720-many.png) | 18 inactive models beneath Import version. Right lifecycle aligned with long table continuing below screen. |
| it-quarantine | 1024x768 | one | [artifacts/ui/it-quarantine/1024x768-one.png](../artifacts/ui/it-quarantine/1024x768-one.png) | Quarantine selected, Backup now at top right. Empty studies above disconnected PACS and a verified backup. Retention near bottom. |
| it-audit | 1024x768 | one | [artifacts/ui/it-audit/1024x768-one.png](../artifacts/ui/it-audit/1024x768-one.png) | One account on rail. All users and All events beside search. No event selected under empty table. |
| it-schedule | 1024x768 | one | [artifacts/ui/it-schedule/1024x768-one.png](../artifacts/ui/it-schedule/1024x768-one.png) | One account and schedule highlighted. Empty hours, partial column after Thu, no selection below. |
| it-schedule | 1280x720 | many | [artifacts/ui/it-schedule/1280x720-many.png](../artifacts/ui/it-schedule/1280x720-many.png) | 18 accounts in rail, time grid cropped beside Upcoming panel on right. Lower sidebar profile close to bottom. |
| it-home | 1024x768 | many | [artifacts/ui/it-home/1024x768-many.png](../artifacts/ui/it-home/1024x768-many.png) | 18 missing roles atop stacked panels. Details buttons line right of three jobs and accounts, service panel begins below. |
| it-accounts | 1024x768 | many | [artifacts/ui/it-accounts/1024x768-many.png](../artifacts/ui/it-accounts/1024x768-many.png) | 18 accounts on left. Repeated Missing a role badges and Last active dashes run to a partially cut bottom row. |
| radiologist-home | 1280x720 | default | [artifacts/ui/radiologist-home/1280x720-default.png](../artifacts/ui/radiologist-home/1280x720-default.png) | Reading station greeting over four metrics, Priority left and Consultations right. Feedback at lower right. |
| it-audit | 1024x768 | many | [artifacts/ui/it-audit/1024x768-many.png](../artifacts/ui/it-audit/1024x768-many.png) | Accounts shows 18, Audit log active. All dates on right, No matching events above inline event details, blank below. |
| radiologist-worklist | 1280x720 | default | [artifacts/ui/radiologist-worklist/1280x720-default.png](../artifacts/ui/radiologist-worklist/1280x720-default.png) | Worklist selected. Needs a closer look beside triage, one blue study row and black unavailable preview at right. |
| it-schedule | 1024x768 | many | [artifacts/ui/it-schedule/1024x768-many.png](../artifacts/ui/it-schedule/1024x768-many.png) | 18 accounts beside empty grid. Next weekday cut beyond Thursday, Selected panel begins below 13:00. |
| radiologist-home | 1280x720 | loading | [artifacts/ui/radiologist-home/1280x720-loading.png](../artifacts/ui/radiologist-home/1280x720-loading.png) | Priority and drafts show loading under welcome. Consultations and signed panels on right, loading notice above Settings. |
| radiologist-home | 1024x768 | default | [artifacts/ui/radiologist-home/1024x768-default.png](../artifacts/ui/radiologist-home/1024x768-default.png) | Welcome above four metrics. Review at right, Join below empty drafts. Recently signed clipped at bottom. |
| radiologist-reports | 1280x720 | empty | [artifacts/ui/radiologist-reports/1280x720-empty.png](../artifacts/ui/radiologist-reports/1280x720-empty.png) | No matching reports strip stretches below filters and right search box. No critical cases low in sidebar. |
| radiologist-schedule | 1280x720 | loading | [artifacts/ui/radiologist-schedule/1280x720-loading.png](../artifacts/ui/radiologist-schedule/1280x720-loading.png) | Loading notice above grid. December calendar and filters visible right, loading alert at lower left. |
| radiologist-reports | 1024x768 | loading | [artifacts/ui/radiologist-reports/1024x768-loading.png](../artifacts/ui/radiologist-reports/1024x768-loading.png) | Search on right of filter row, Loading reports below, matching loading message above Settings. |
| radiologist-schedule | 1024x768 | default | [artifacts/ui/radiologist-schedule/1024x768-default.png](../artifacts/ui/radiologist-schedule/1024x768-default.png) | Week active at right, Mon to Thu visible with sliver of next day. Calendar and filter headings start at bottom. |
| radiologist-schedule | 1280x720 | empty | [artifacts/ui/radiologist-schedule/1280x720-empty.png](../artifacts/ui/radiologist-schedule/1280x720-empty.png) | Empty assignment notice above weekdays. Month and two filters on right, No critical cases above Settings. |
| radiologist-worklist | 1024x768 | empty | [artifacts/ui/radiologist-worklist/1024x768-empty.png](../artifacts/ui/radiologist-worklist/1024x768-empty.png) | Refresh at top right over zero urgency counts. No matching studies and selection prompt stack under search, profile fully visible at bottom. |
| radiologist-reports | 1024x768 | empty | [artifacts/ui/radiologist-reports/1024x768-empty.png](../artifacts/ui/radiologist-reports/1024x768-empty.png) | Reports active, search ends at the right edge of filters. No signed reports strip above a blank area, No critical cases above Settings. |
| radiologist-consultation | 1024x768 | empty | [artifacts/ui/radiologist-consultation/1024x768-empty.png](../artifacts/ui/radiologist-consultation/1024x768-empty.png) | Zero tabs wrap above search. Request at upper right repeats in empty center, No critical cases near lower left. |
| radiologist-worklist | 1280x720 | error | [artifacts/ui/radiologist-worklist/1280x720-error.png](../artifacts/ui/radiologist-worklist/1280x720-error.png) | Worklist highlighted, Refresh at top right. Retry beside failed load and a separate empty detail prompt. Queue unavailable above Settings. |
| radiologist-reports | 1024x768 | error | [artifacts/ui/radiologist-reports/1024x768-error.png](../artifacts/ui/radiologist-reports/1024x768-error.png) | Reports active, Retry tight against failure text below tabs. No report panel, critical queue unavailable at lower left. |
| radiologist-consultation | 1024x768 | error | [artifacts/ui/radiologist-consultation/1024x768-error.png](../artifacts/ui/radiologist-consultation/1024x768-error.png) | Consultation active. Retry centered below filters, critical queue unavailable in lower sidebar and no details on right. |
| radiologist-reports | 1280x720 | one | [artifacts/ui/radiologist-reports/1280x720-one.png](../artifacts/ui/radiologist-reports/1280x720-one.png) | One signed report in right panel beside detail and physician correspondence. Audit trail at base of main card. |
| radiologist-home | 1024x768 | long | [artifacts/ui/radiologist-home/1024x768-long.png](../artifacts/ui/radiologist-home/1024x768-long.png) | Long welcome wraps into three lines next to My schedule. Sidebar account wraps and Recently signed barely starts below. |
| radiologist-worklist | 1024x768 | long | [artifacts/ui/radiologist-worklist/1024x768-long.png](../artifacts/ui/radiologist-worklist/1024x768-long.png) | One critical study. Long identifier wraps in selected row, account fills lower sidebar. Critical detail starts at bottom. |
| radiologist-schedule | 1280x720 | one | [artifacts/ui/radiologist-schedule/1280x720-one.png](../artifacts/ui/radiologist-schedule/1280x720-one.png) | Week selected. No events in visible time range. December calendar and checked filters right of grid. |
| radiologist-worklist | 1024x768 | one | [artifacts/ui/radiologist-worklist/1024x768-one.png](../artifacts/ui/radiologist-worklist/1024x768-one.png) | Pending one below urgency and filter panels. Single selected study above detail, preview below edge. |
| radiologist-reports | 1024x768 | one | [artifacts/ui/radiologist-reports/1024x768-one.png](../artifacts/ui/radiologist-reports/1024x768-one.png) | Print and Export at upper right. One selected report above signed detail with audit line along bottom. |
| radiologist-schedule | 1024x768 | long | [artifacts/ui/radiologist-schedule/1024x768-long.png](../artifacts/ui/radiologist-schedule/1024x768-long.png) | Long name wraps above Week selector. Account wraps at bottom left, grid to 13:00 with next day clipped beyond Thu. |
| radiologist-consultation | 1024x768 | one | [artifacts/ui/radiologist-consultation/1024x768-one.png](../artifacts/ui/radiologist-consultation/1024x768-one.png) | One Live case ends at Members on right. Wide Join below table, Chair at lower edge. |
| radiologist-schedule | 1024x768 | one | [artifacts/ui/radiologist-schedule/1024x768-one.png](../artifacts/ui/radiologist-schedule/1024x768-one.png) | Critical review action on left, no event visible through Thu, December grid partly below viewport. |
| radiologist-consultation | 1280x720 | many | [artifacts/ui/radiologist-consultation/1280x720-many.png](../artifacts/ui/radiologist-consultation/1280x720-many.png) | 18 Live rows indicated. Scheduled clipped next to right Join rail, more rows continue below. |
| radiologist-request | 1280x720 | default | [artifacts/ui/radiologist-request/1280x720-default.png](../artifacts/ui/radiologist-request/1280x720-default.png) | Close icon at top right of centered form, urgency across top. Footer actions cut below date and helper text. |
| radiologist-opinions | 1440x900 | default | [artifacts/ui/radiologist-opinions/1440x900-default.png](../artifacts/ui/radiologist-opinions/1440x900-default.png) | Gray loading viewer beside left tools. Opinions rail at right with blue submit and no submissions. Media retry below. |
| radiologist-opinions | 390x844 | default | [artifacts/ui/radiologist-opinions/390x844-default.png](../artifacts/ui/radiologist-opinions/390x844-default.png) | Left Back and right Take control wrap in header. Three loading panes above slider. My opinion field starts at lower edge. |
| radiologist-decision | 390x844 | default | [artifacts/ui/radiologist-decision/390x844-default.png](../artifacts/ui/radiologist-decision/390x844-default.png) | Back and study ID above blue Take control. Missing series text spans tiny panes. Decision active, only first answer visible at bottom. |
| radiologist-people | 1440x900 | default | [artifacts/ui/radiologist-people/1440x900-default.png](../artifacts/ui/radiologist-people/1440x900-default.png) | Left tool column and three black panes with missing MRI text. People rail lists four present members. Media controls and Leave at bottom. |

## Route totals

| Route | Keys | Baseline errors | Original rules today | Existing rules today | Baseline warnings | Warnings today |
|---|---|---|---|---|---|---|
| hod-assign-chair | 4 | 387 | 145 | 102 | 19 | 11 |
| hod-assignment | 28 | 2494 | 333 | 100 | 66 | 49 |
| hod-awaiting | 4 | 147 | 44 | 44 | 9 | 9 |
| hod-cases | 28 | 5472 | 353 | 20 | 66 | 49 |
| hod-consultation | 28 | 2216 | 390 | 147 | 86 | 49 |
| hod-dashboard | 28 | 2217 | 254 | 21 | 66 | 49 |
| hod-decision | 4 | 771 | 74 | 65 | 13 | 13 |
| hod-details | 4 | 329 | 59 | 16 | 15 | 7 |
| hod-doctors | 28 | 2921 | 285 | 20 | 66 | 49 |
| hod-end | 4 | 674 | 58 | 49 | 5 | 5 |
| hod-external | 4 | 769 | 66 | 57 | 5 | 5 |
| hod-finalize | 4 | 831 | 79 | 70 | 17 | 17 |
| hod-home | 28 | 3075 | 253 | 20 | 76 | 59 |
| hod-invite | 4 | 764 | 69 | 60 | 5 | 5 |
| hod-join | 4 | 86 | 42 | 42 | 3 | 3 |
| hod-leave | 4 | 382 | 46 | 5 | 10 | 7 |
| hod-minutes | 4 | 117 | 30 | 30 | 9 | 9 |
| hod-opinions | 4 | 676 | 74 | 65 | 13 | 13 |
| hod-org-chart | 4 | 274 | 53 | 4 | 10 | 7 |
| hod-people | 4 | 692 | 64 | 55 | 5 | 5 |
| hod-reassign | 4 | 734 | 132 | 71 | 10 | 7 |
| hod-room | 4 | 669 | 60 | 51 | 5 | 5 |
| hod-schedule | 28 | 3551 | 638 | 405 | 70 | 53 |
| hod-secretary | 4 | 766 | 69 | 60 | 5 | 5 |
| it-accounts | 28 | 1124 | 233 | 0 | 53 | 49 |
| it-audit | 28 | 811 | 233 | 0 | 53 | 49 |
| it-enable | 4 | 266 | 173 | 132 | 8 | 7 |
| it-home | 28 | 867 | 248 | 15 | 53 | 49 |
| it-models | 28 | 1088 | 233 | 0 | 53 | 49 |
| it-ops | 28 | 1188 | 255 | 22 | 53 | 49 |
| it-quarantine | 28 | 1031 | 317 | 84 | 53 | 49 |
| it-restore | 4 | 243 | 125 | 84 | 8 | 7 |
| it-schedule | 28 | 701 | 233 | 0 | 53 | 49 |
| physician-cases | 28 | 1939 | 262 | 9 | 82 | 67 |
| physician-consultation | 28 | 2718 | 422 | 141 | 76 | 49 |
| physician-emergency-chair | 4 | 623 | 105 | 50 | 13 | 7 |
| physician-home | 28 | 2009 | 233 | 0 | 84 | 54 |
| physician-invitation | 4 | 352 | 73 | 28 | 10 | 7 |
| physician-notifications | 4 | 332 | 85 | 40 | 10 | 7 |
| physician-result | 4 | 343 | 46 | 1 | 13 | 11 |
| physician-room | 4 | 639 | 60 | 51 | 6 | 6 |
| physician-schedule | 28 | 2634 | 533 | 300 | 88 | 73 |
| physician-status | 4 | 168 | 49 | 8 | 11 | 8 |
| physician-worklist | 28 | 2996 | 253 | 0 | 87 | 72 |
| radiologist-consultation | 28 | 2185 | 434 | 146 | 72 | 49 |
| radiologist-decision | 4 | 751 | 70 | 61 | 6 | 6 |
| radiologist-duplicate | 4 | 311 | 59 | 16 | 12 | 7 |
| radiologist-home | 28 | 3383 | 278 | 0 | 60 | 49 |
| radiologist-in-person | 4 | 400 | 92 | 49 | 12 | 7 |
| radiologist-opinions | 4 | 663 | 73 | 64 | 14 | 14 |
| radiologist-people | 4 | 670 | 63 | 54 | 6 | 6 |
| radiologist-reading-station | 4 | 694 | 152 | 148 | 0 | 0 |
| radiologist-reports | 28 | 2810 | 575 | 141 | 60 | 49 |
| radiologist-request | 4 | 400 | 92 | 49 | 12 | 7 |
| radiologist-room | 4 | 634 | 59 | 50 | 6 | 6 |
| radiologist-schedule | 28 | 3381 | 1427 | 589 | 60 | 49 |
| radiologist-sent | 4 | 311 | 59 | 16 | 12 | 7 |
| radiologist-sign-off | 4 | 830 | 169 | 165 | 0 | 0 |
| radiologist-worklist | 28 | 4394 | 732 | 270 | 60 | 49 |
