# Sample actions and opened evidence

Step 2 had 0 full, 339 thumb and 473 inherited. Triage is a separate round. Thumbnail evidence supports layout observations only. Coordinates, scroll offsets and dimensions come from the DOM. Full-page and bottom captures are supplemental and never substituted for the original manifest.

## Twenty sample actions · PR1 shared verification

| # | Original path | Reachability in fresh replay | Observation and regression task |
|---|---|---|---|
| 1 | artifacts/ui/it-quarantine/390x844-long.png | Scroll · document 637/637 | Backups, history and recovery buttons below PACS are reachable. Replace four-row navigation with a drawer. |
| 2 | artifacts/ui/radiologist-decision/1280x720-default.png | Fits vertically | Three dark MRI panes left of the voting panel. Add populated and missing-series fixtures and wait for viewer readiness before snapshot. |
| 3 | artifacts/ui/it-models/1440x900-error.png | Fits vertically | Retry at (482.98,48), right and bottom empty. Center the error message and Retry within the available content area. |
| 4 | artifacts/ui/it-quarantine/1024x768-one.png | Scroll · document 308/308 | History, verified date and retention below PACS. Keep actions reachable as the page stacks. |
| 5 | artifacts/ui/physician-schedule/1024x768-long.png | Scroll · document 359/359, div.week-scroll:nth-child(2) 184/184 | Week reaches inner offset 184. Saturday event above selected case and Upcoming. Check last column and long profile at 1024. |
| 6 | artifacts/ui/it-quarantine/1024x768-empty.png | Scroll · document 300/300 | No backup and inactive recovery actions above the operator warning. Preserve keyboard access to help text. |
| 7 | artifacts/ui/physician-worklist/390x844-empty.png | Scroll · document 140/140 | Next on my schedule and Open my schedule now visible. Replace three-row nav with drawer. |
| 8 | artifacts/ui/hod-home/1280x720-empty.png | Fits vertically | Four metrics above overdue and workload. Keep right rail schedule separate on empty data. |
| 9 | artifacts/ui/radiologist-home/390x844-long.png | Scroll · document 575/575 | Recently signed and Physician feedback beneath consultations. Reduce greeting and nav crowding without truncating names. |
| 10 | artifacts/ui/hod-cases/390x844-default.png | Scroll · document 394/394 | Case details and Reassign visible. Table scrolls locally 656/340. Add a right-edge hint and verify final column by keyboard. |
| 11 | artifacts/ui/it-quarantine/390x844-empty.png | Scroll · document 611/611 | No backup, History and recovery guidance reachable. Preserve disabled state and replace wrapped navigation. |
| 12 | artifacts/ui/radiologist-worklist/1280x720-error.png | Fits vertically | Retry at (470.19,226.8), empty prompt at right. Use one centered failure state and suppress competing empty detail. |
| 13 | artifacts/ui/hod-consultation/1024x768-loading.png | Scroll · document 340/340 | Two loading blocks reachable. Test transition to data and maintain accessible loading text. |
| 14 | artifacts/ui/radiologist-schedule/390x844-default.png | Scroll · document 637/637, div.week-scroll:nth-child(1) 137/137 | Week reaches inner offset 137. December grid and filters below it. Add horizontal affordance for 1128/340 week track. |
| 15 | artifacts/ui/radiologist-reports/1024x768-empty.png | Fits vertically | No signed reports sits below filters, empty lower content. Design empty-state hierarchy distinct from failure. |
| 16 | artifacts/ui/it-audit/1280x720-default.png | Scroll · document 0/0, aside.rad-nav:nth-child(1) 20/20 | All dates above blank event table and unselected right pane. Sidebar scrolls 20. Test focus visibility at its end. |
| 17 | artifacts/ui/radiologist-worklist/1024x768-empty.png | Fits vertically | Three urgency totals above empty list and detail prompt. Keep one coherent empty selection instruction. |
| 18 | artifacts/ui/hod-home/1280x720-long.png | Scroll · document 46/46, aside.rad-nav:nth-child(1) 106/106 | Schedule action and long profile visible at bottom. Sidebar reaches 106 independently. Test keyboard access to logout. |
| 19 | artifacts/ui/hod-doctors/1024x768-one.png | Scroll · document 347/347 | Doctor profile, assignments and assignment action below workload counts. Keep final action reachable. |
| 20 | artifacts/ui/radiologist-worklist/390x844-many.png | Scroll · document 1713/1713 | Pagination and study preview reached after 1713px. Add 640/316 table edge cue, compact metrics and navigation. |

## Opened files · triage

Contact sheets under artifacts/ui/reach were mobile.png, desk.png, pairs.png rules.png and extra.png. Original Home was additionally opened at 1440×900. The following are their sources.

| Path | Resolution | SHA-256 | Observation |
|---|---|---|---|
| artifacts/ui/reach/it-quarantine/390x844-long-bottom.png | thumb | aae5f34591df6dc864e005a222f87b8fe30d6d6efd50ee57d2ad1598217d20db | Backups, history and recovery buttons below PACS are reachable. Replace four-row navigation with a drawer. |
| artifacts/ui/reach/radiologist-decision/1280x720-default-full.png | thumb | d230ce72292c33242a813ede3921585f638a69c3333a672c9cc300eab74ffc9d | Three dark MRI panes left of the voting panel. Add populated and missing-series fixtures and wait for viewer readiness before snapshot. |
| artifacts/ui/reach/it-models/1440x900-error-full.png | thumb | a9e4e4d9b19a105c8e6b1de4114028088434358d85bf1e0ac5734d77f2295d34 | Retry at (482.98,48), right and bottom empty. Center the error message and Retry within the available content area. |
| artifacts/ui/reach/it-quarantine/1024x768-one-bottom.png | thumb | c5d40b7d7dc509ee840f4069bd697f85bf7b8b25bcc3086ce855e0cd8a69a435 | History, verified date and retention below PACS. Keep actions reachable as the page stacks. |
| artifacts/ui/reach/physician-schedule/1024x768-long-bottom.png | thumb | b07000a2d8ba2da8f0e67baf4d74cdd0d002a051486391af439b717703a7fa4b | Week reaches inner offset 184. Saturday event above selected case and Upcoming. Check last column and long profile at 1024. |
| artifacts/ui/reach/it-quarantine/1024x768-empty-bottom.png | thumb | 95cb8d221307bc5dec0a20221e8512cceab23fa59c606b0c6069741d00dbfc96 | No backup and inactive recovery actions above the operator warning. Preserve keyboard access to help text. |
| artifacts/ui/reach/physician-worklist/390x844-empty-bottom.png | thumb | c40d95222076e7d3405eeaa4f25e3b46d6ea79d17362f6253a1096d4154aa594 | Next on my schedule and Open my schedule now visible. Replace three-row nav with drawer. |
| artifacts/ui/reach/hod-home/1280x720-empty-full.png | thumb | c8ed7ff09406255694cc6fc5fb9b1380be3552a04b4d5e8b4fbe9ca5e90e7194 | Four metrics above overdue and workload. Keep right rail schedule separate on empty data. |
| artifacts/ui/reach/radiologist-home/390x844-long-bottom.png | thumb | 9e35897ab7ae91a98d414624233ea79e5f5d97a34d880c884f575b5bf9636602 | Recently signed and Physician feedback beneath consultations. Reduce greeting and nav crowding without truncating names. |
| artifacts/ui/reach/hod-cases/390x844-default-bottom.png | thumb | 0a1c2e7a5b555c6d415ea67ecfae59b8f3871872f5c313fb8b55bc4993ab1467 | Case details and Reassign visible. Table scrolls locally 656/340. Add a right-edge hint and verify final column by keyboard. |
| artifacts/ui/reach/it-quarantine/390x844-empty-bottom.png | thumb | 885518c1246e80695265b0de16a9a2fbc5d8123d0705555bd90273e4843db155 | No backup, History and recovery guidance reachable. Preserve disabled state and replace wrapped navigation. |
| artifacts/ui/reach/radiologist-worklist/1280x720-error-full.png | thumb | 08950d00813af256ba0b66637fff25b5cdd7fa6f702ff4532cfdf2f153dd0ba9 | Retry at (470.19,226.8), empty prompt at right. Use one centered failure state and suppress competing empty detail. |
| artifacts/ui/reach/hod-consultation/1024x768-loading-bottom.png | thumb | c558124f0065af43d0c9bcd8197d12cd7f4f34f64d01614e2ef732aa4a38ed99 | Two loading blocks reachable. Test transition to data and maintain accessible loading text. |
| artifacts/ui/reach/radiologist-schedule/390x844-default-bottom.png | thumb | 2f53f4f71a75dd6af4888fdf81d8710cf88f160fcc7c5615d4bca48dde9f1520 | Week reaches inner offset 137. December grid and filters below it. Add horizontal affordance for 1128/340 week track. |
| artifacts/ui/reach/radiologist-reports/1024x768-empty-full.png | thumb | 07397913099d68f8b26793c90b43649ba34fc38b0bd424c72889e33128847018 | No signed reports sits below filters, empty lower content. Design empty-state hierarchy distinct from failure. |
| artifacts/ui/reach/it-audit/1280x720-default-bottom.png | thumb | e2063da9d1148f79c1cd18da03d7ea3517e4d7f897a1f3e85c11d49c50dc73d4 | All dates above blank event table and unselected right pane. Sidebar scrolls 20. Test focus visibility at its end. |
| artifacts/ui/reach/radiologist-worklist/1024x768-empty-full.png | thumb | b1729118e6ac3e932b0c70dc47ae6690502c1cd6afe961ef5c64f2f76064a303 | Three urgency totals above empty list and detail prompt. Keep one coherent empty selection instruction. |
| artifacts/ui/reach/hod-home/1280x720-long-bottom.png | thumb | 8be2ec95bea396369845f342f2d81ac3699f980436245171b7d234ef12d9dd20 | Schedule action and long profile visible at bottom. Sidebar reaches 106 independently. Test keyboard access to logout. |
| artifacts/ui/reach/hod-doctors/1024x768-one-bottom.png | thumb | 0f431fd013dafa8a0add7ee8f5564e8c71998e84ea18a2ae4e7a05eef4bf4743 | Doctor profile, assignments and assignment action below workload counts. Keep final action reachable. |
| artifacts/ui/reach/radiologist-worklist/390x844-many-bottom.png | thumb | 1837742a6dc428bc96b629a010a07b0582675ceedb8d15bc5e6c619b3e678648 | Pagination and study preview reached after 1713px. Add 640/316 table edge cue, compact metrics and navigation. |
| artifacts/ui/radiologist-home/1440x900-default.png | full | 2e60a0d50c9d9431cce33c7fdbe082b4c40edd2ccef752a351434ff0d9bdec4f | Home selected in the upper left. My schedule at top right. Review pill sits in blue context card above Settings. Profile and sign-out fit at bottom. |
| artifacts/ui/radiologist-consultation/1024x768-default.png | thumb | 51be44053ff9b64cb4407eb83a878ad752721baef34bd5e395841ac1fcbf9d8d | Consultation tabs wrap above a single row. Selected case spans the area below it with two wide actions and details continuing below the fold. |
| artifacts/ui/radiologist-decision/1440x900-default.png | thumb | 2ab731cca01c7de67cc131902709010132899fe337d9b11ed41cfdd3cc5f1f5f | Tools on left, gray loading canvas at center, vote controls in right rail and Leave meeting at lower right. |
| artifacts/ui/hod-finalize/1440x900-default.png | thumb | 8201311ddcf4688490bf5462355c173964f681b02827c5fc0631ca83c6837f5e | Dimmed meeting behind centered finalization dialog. Text area over right-aligned footer actions. |
| artifacts/ui/radiologist-sign-off/1440x900-default.png | thumb | f2383c06608711f201451398f8148c16fc95c8f3b09274602d7debe8899aabee | Sign and release dialog overlays black viewer. Warning in body and two actions below text area. |
| artifacts/ui/radiologist-decision/1280x720-default.png | thumb | d230ce72292c33242a813ede3921585f638a69c3333a672c9cc300eab74ffc9d | Three MRI panes show the missing series message. Decision at upper right, Leave meeting at bottom. |
| artifacts/ui/boards/physician-home/1440x900-default.png | thumb | 1271ad08e891c803b61d5c5aa4bf411dd15e95c5ae95c83561771918f6e2b232 | Four KPIs, donut and consultation column at right, bottom list continues. |
| artifacts/ui/physician-home/1440x900-default.png | thumb | 9d4149ffbf9553d1a5bf67130b4c26c4671794d0c74f596ec14161319991b7a8 | Four KPIs above donut. Actions and scheduling at right with open space below. |
| artifacts/ui/boards/physician-consultation/1440x900-default.png | thumb | 1bf0fa1868408863af986ceb22329d1716cfc99290c634cdb67629bf358b761a | Consultation tabs and search over list. Waiting for chair card on the right. |
| artifacts/ui/physician-consultation/1440x900-default.png | thumb | 2b69761b9709539fcba9926f27ebd275618f929d11813c81578752c28776fd39 | List on left and selected study with wide blue action in right panel. |
| artifacts/ui/boards/radiologist-worklist/1440x900-default.png | thumb | f2c3ff0e6fba5366f77f0d0ecaea0d63dcea689b46c6cb5b4ea328e01c4ac145 | Urgency strip over filters, long table and right-hand scan preview. |
| artifacts/ui/radiologist-worklist/1440x900-default.png | thumb | b8dfad2542e09c86972dd0724b5b7e7847c63d14e4a65331cd0b8438b36a9097 | One study row below three metrics and large dark preview to the right. |
| artifacts/ui/boards/radiologist-reading-station/1440x900-default.png | thumb | b7c340f313d786265205c7f87c775b854e096dc65a4ab92ad0c4da22f1fa83bb | Tool rail left, three scans and a full-height right clinical panel. |
| artifacts/ui/radiologist-reading-station/1440x900-default.png | thumb | 52842c304357b5f95a62aa5438026aa4e84933d5eb4c71628c0f820e7569be04 | Dark missing-series canvas with expanded clinical rail and blue footer action. |
| artifacts/ui/boards/hod-minutes/1440x900-default.png | thumb | 51dd25545538d987658605ade6a9751fadcaf394e2aed3ea8cc0df4ff1171132 | Sidebar at left, minutes summary and participants at right. |
| artifacts/ui/hod-minutes/1440x900-default.png | thumb | f7b2c1508e1b26bb8192b3edbcfe53f9647a830db53523ae456120b253033b48 | Minutes occupy full width under a top strip. Portal sidebar absent. |
| artifacts/ui/boards/it-ops/1440x900-default.png | thumb | eeb646a9e990d9efad47c6a0169e8c719dcc367fffa6f756364b7d9dba54b438 | Four metrics over trend and donut. Event table below. |
| artifacts/ui/it-ops/1440x900-default.png | thumb | d1e47507a70d403a5808e893ce4588b4999f8b39d40281029b9b3788a95f229b | Four metrics, trend, donut and lower event table with action column. |
| artifacts/ui/physician-notifications/1440x900-default.png | thumb | eec32db374fd064700b65c8426f2dd0f8ae390ac22edeb385cf6e40da2220a37 | Notifications popup beneath the upper right control crosses tabs above the single invitation. |
| artifacts/ui/physician-schedule/1024x768-long.png | thumb | 46028eaa4c1c797b66f47c8282ab1741256d1d74e73c4849c2b0f1edd0cc3932 | Selected schedule at left. Saturday live event at right, selection details underneath and long sidebar name near bottom. |
| artifacts/ui/reach/mri-wait.png | thumb | c60adf1515759074c0bebdef32eb354f463a8acda7365e8ea93d204d9896ffa1 | After eight seconds the three black panes contain a missing series message with voting controls on the right. |
| artifacts/ui/radiologist-schedule/390x844-default.png | thumb | 652d27835356bcc5c2f6e117107f83a4a7cc774ba0e18f589456c75fb676379d | Two rows of navigation above My schedule. Mon and part of Tue visible through midday without a right-edge scroll hint. |
