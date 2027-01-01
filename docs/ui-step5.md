# PR1 verification after approved triage

**BLOCKED.** Preserve the original baseline and all routes, states and viewports. Step 3 and 4 approval authorizes the seven changes in [the plan](ui-fix-plan.md). PR2 requires a separate decision.

## Measurements

Each group ran npm.cmd run ui:check and npm.cmd run ui:ratchet separately against localhost. The latter captures independently, so transient content can change the totals. See artifacts/ui/step5/{group}-check.log and {group}-ratchet.log. The original-rule column uses the comparison on the same captures. Differences across rule versions are not product improvements.

| Group | Captures | Current ERROR | WARN | Original ERROR | Structural failures | Standalone ratchet ERROR | Regressions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before Step 5 | 812 | 4,362 | 1,513 | 12,175 | 60 | — | — |
| measure | 812 | 16,034 | 1,513 | 12,187 | 57 | 16,022 | 4 |
| shell | 812 | 14,086 | 961 | 9,347 | 57 | 14,065 | 3 |
| controls | 812 | 6,764 | 961 | 9,035 | 57 | 6,765 | 0 |
| states | 812 | 6,823 | 964 | 9,223 | 57 | 6,822 | 0 |
| viewer | 812 | 6,809 | 962 | 9,209 | 57 | 6,808 | 0 |

- measure added CSS token provenance checks, target geometry on all pointer types, scroll clipping and unreachable-y. Request padding resolves to 32px, IT Home uses the first body metric, and the Pending caption excludes the child count 219. HoD Minutes still lacks its sidebar. IT Ops still has an extra Action column.
- shell uses a modal drawer at widths up to and including 1024px. scripts/ui-shell-test.ts checks focus, Escape, restoration and the right-edge cue as local scroll positions change. Reading station expanded rail measured 400px at 1440, 1280 and 1024. Shell checks found 0 document overflows and 0 unreachable-y after correcting the visibility check for text inside its own clipping box. Of 28 historical unstable overlap pairs, nine matched by selector in the mobile viewer. The other 19 did not reproduce.
- The spacing pilot used node --experimental-strip-types scripts/ui-step5-test.ts with labels spacing, hit, hit2. Across 28 samples the target count went 562 → 201 → 198 and new hit intersections went 0 → 40 → 0. The first extension exposed a tiny intersection between neighbouring mini-calendar days on both desktops. A column gap resolved it. The notification panel now participates in layout and the password toggle occupies a separate column. Check all routes independently before accepting the pilot.

- controls cleared all new hit intersections. Target errors fell from 10,835 to 3,524. The 16 alert and 4 password collisions did not recur. The 13 net extra viewport errors include mobile document offsets of −87px on physician-status and −6px on radiologist-consultation. These remain counted. No scroll resets were introduced to mask them.
- states added a shared centered ErrorState and synthetic MRI series. Verified a single retry action in each of 16 targeted error cases and an API request after clicking. Other screens with several failing requests can still show multiple retries. The viewer fixture exposed 15 mobile intersections between sequence labels and orientation letters on five captures. None of the 28 historical pairs matched. Report image arrival in 1280px captures added 19 errors per populated state. Hash review after capture covered 3 originals and 809 thumbnails, 0 inherited and 0 pending. The gate summary was written before this review.
- viewer reserves room for orientation at small widths and wraps sign-off warnings. Signed report and physician result captures now wait for the viewer. The 32-case viewer probe passed the overlap and sign-off checks, including scrolling the lower button into the dialog. Full-gate verification (`ui:check` and standalone `ui:ratchet`) cleared all 15 mobile sequence/orientation `overlap` errors (0 overlap, 0 hit-overlap, 0 unreachable-y, 0 document-overflow), reduced current ERRORs to 6,809 (WARN 962, original rules 9,209, 0 regressions vs baseline `3168e75f6883e4c8e5c0a79d6b9d9b4674a107e6d0bc379b91fb959301876491`), and surfaced 1 `container-clip-Y` on `physician-result` `390x844` `default` (`div.scan` inside `div.scan-grid`, owned by PR13+) once Cornerstone rendered before capture. Post-capture review in `docs/ui-review-log.md` verified all 69 updated PNG hashes (`ui:review-status`: 812 total, 10 full, 59 thumb, 743 inherited, 0 unreviewed).

## Residual ownership and PR1 exit gaps

- All 6,809 current `ui:check` ERRORs map to route PRs in [the plan](ui-fix-plan.md): PR2 `hod-cases` (107), PR3 `radiologist-worklist` (331), PR4 `hod-schedule` (264), PR5 `radiologist-home` (21), PR6 `radiologist-schedule` (381), PR7 `hod-home` (50), PR8 `physician-worklist` (57), PR9 `hod-doctors` (197), PR10 `radiologist-reports` (209), PR11 `physician-consultation` (184), PR12 consultation and roles (3,264 across 28 routes), and PR13+ remaining 21 routes (1,744; `it-models` and `it-schedule` are already at 0 ERROR).
- Open items before clearing PR1 BLOCKED status: standalone component Gallery has not been built or verified; the original 0-ERROR-per-touched-route rule conflicts with keeping route-specific residuals until PR2–13+; `artifacts/ui/baseline.json` remains frozen at the original baseline awaiting approval; `ui:preflight` was not re-run in this shell because `POWERSHELL_TELEMETRY_OPTOUT=1` is not inherited by the parent shell (child processes receive `scripts/ui-env.mjs`); Home/Worklist still stack multiple Retry blocks on simultaneous API failures, `hod-minutes` lacks a sidebar, `it-ops` retains an extra Action column, and `it-audit` / `it-schedule` `many` fixtures remain sparse.

## Supplemental images

These local test captures are separate from the hash-bound primary review manifest. A thumbnail only supports observations at its displayed size.

| Path | Resolution | SHA-256 | Observation |
| --- | --- | --- | --- |
| artifacts/ui/step5/drawer-390.png | full | 1efabe8ccae70c8b232dc750dc1577011fb6bf70c51dfe8f17724e7ba1859863 | Drawer shows Dr Tran Minh Khoa and the narrower logout control in its footer. |
| artifacts/ui/step5/spacing/physician-notifications-1440.png | thumb | 86ce006dc3f4531196f094463019ec908c92b776e860afabb7acde3ad5fd2d11 | Alert sits above the consultation tabs. The row below is separate. |
| artifacts/ui/step5/spacing/radiologist-sign-off-1280.png | thumb | 52595b3cada37e0a508387079eeb55fb6f6f9e51c158f1cbb158711ad8f47608 | Sign-off dialog has a separate eye control to the right of the password field. |
| artifacts/ui/step5/hit2/physician-notifications-1440.png | thumb | 86ce006dc3f4531196f094463019ec908c92b776e860afabb7acde3ad5fd2d11 | Navigation on left, alerts above tabs at right, one list row below. |
| artifacts/ui/step5/hit2/radiologist-sign-off-1440.png | thumb | d5df2907c09979d3d680c2a8b98eecc84d673bfc9882ceb6ce6118ecad128534 | Centered dialog over dim report, password row above two footer actions. |
| artifacts/ui/step5/hit2/radiologist-schedule-1440.png | thumb | 081ab14ff1764d45319b2c7269ef1cf010626a02ff29dcd1786f135e4fa4a348 | Week grid to left of mini calendar, blue edge cue on right of grid, filters below calendar. |
| artifacts/ui/step5/hit2/it-enable-1280.png | thumb | f28d59e967c68a85ce507e4f8c1a4a9ed33e927cc88bcfa3e5ba21f56ca06aac | Enable dialog over dim IT screen with light blue confirmation at right. |
| artifacts/ui/step5/hit2/physician-notifications-390.png | thumb | d2297be196e7338195c12838bc427dfd79875cf61ff41ec9b50e49f6ac433c64 | Bell action and invitation precede the filters. Invitation tab selected over one pending consultation. |
| artifacts/ui/step5/hit2/radiologist-sign-off-390.png | thumb | ef11f256195674295808173d60d0280b529f74efaec5c921af29ab1cd2968776 | Wrapped sign-off title beside close. Bottom buttons partly outside visible dialog. Check scroll reachability. |
| artifacts/ui/step5/hit2/radiologist-schedule-390.png | thumb | 7d61ea6c2a9b8b6c6bbd62b17b7c9051e5351be8a0ee9ffbfeadcd7e30823535 | Week view shows Mon and part of Tue next to the blue right edge. Time slots continue below the fold. |
| artifacts/ui/step5/hit2/radiologist-decision-390.png | thumb | dec91ead0bc6e3e606a7b8b86e1e531464dc6dba4e38862e15348e3b0b2be2a8 | Header and tools above loading MRI status. Decision active below the slice controls. |
| artifacts/ui/step5/states/it-models-error-1440.png | thumb | f319c4ff02de896ff1ddfb0976685cab3b2d940e2b41512a96b1bac07858c6bf | IT Models shows one centered message and blue retry below, sidebar left. |
| artifacts/ui/step5/states/radiologist-worklist-error-1440.png | thumb | bc9e20614f98fa2ad503395ac961d9aceddab95e299b96c10b13f6a26eba7db2 | Worklist error centered in wide panel below filters without right preview. |
| artifacts/ui/step5/states/physician-consultation-error-1440.png | thumb | 68e6ab344c71965b36d6c166aa5e2a57c94ef6516f6a565e34f0157864a73638 | Physician desk has a single blue Retry below filters and no second empty state. |
| artifacts/ui/step5/states/hod-consultation-error-1440.png | thumb | 39811385690ddeaf8797924df98520974eb8c9340b2b301fd7ced0362ace0d84 | HoD consultation tabs above centered Retry, no detail panel at right. |
| artifacts/ui/step5/states/radiologist-decision-1440.png | thumb | c86555409482c2e06b101846cfcbf83ea4a1366226e980d0ced3f593efe2e04c | Gray, white and inverse phantom rings in three adjacent viewer panes, decision rail right. |
| artifacts/ui/step5/states/radiologist-decision-1280.png | thumb | 9acf011469bce60cb57842504d899ce5d8530b26391429a1fb93962e77ab804b | All three phantom rings visible between tools and right panel, blue slider below. |
| artifacts/ui/step5/scroll/radiologist-sign-off-390.png | thumb | f119e030caa9e0231d3c1a7298d4941fe4f09644c5d7b7c64901f4dc6646b1fc | After scrolling, Keep editing and Sign and release fit below password and eye. |
| artifacts/ui/step5/states/radiologist-decision-390.png | thumb | b00a89e3e7c8d16356c687ee41e04f93efd35511762b694245c1721ee6e82cf1 | Three different phantom rings above slice 13 of 24, active Decision tab below. |
| artifacts/ui/step5/viewer/radiologist-reports-1440.png | thumb | 80a280f3851158f289174a847efcf6feacdd1d997c670d84bfaa4c308993c6ba | Report comparison shows two rings under the tabs and the report list on the right. |
| artifacts/ui/step5/viewer/radiologist-reports-1280.png | thumb | ca36d9513ceaeefcdb50a71a4e9f246e9b17058367120d40142be19f25aed150 | Both rings above metadata with a narrower selection rail and notes below. |
| artifacts/ui/step5/viewer/hod-decision-390.png | thumb | 730617bbf3967d986a274430f138d7067dcd8d94ef012482c4e9aebc4ef588ed | Orientation letters below modality labels, three rings visible with slider and voting tabs under them. |
| artifacts/ui/step5/viewer/radiologist-sign-off-390.png | thumb | b96be01f25cc599c87cbfee3e432ba70757a5116edb12b2c3124af4740f87d1b | After scrolling, amber warning wraps twice and both password actions fit below eye and input. |
| artifacts/ui/step5/viewer/physician-result-390.png | thumb | 892d5ece7219be079a4c48621285de3afb7e8dc975638fef7f4bdcf3be826f95 | Gray synthetic disk between orientation letters on first slice, report action above. |
| artifacts/ui/step5/viewer/radiologist-reports-390.png | thumb | 3f73564098c9235885a069e62a065b4b263fdfa25ec11caf1a40e787717bf7c2 | Desktop comparison now stacks, selected report at top and DWI before ADC. |
