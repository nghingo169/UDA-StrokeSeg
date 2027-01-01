# Structural parity · PR1 on hold

60 frozen 1440×900 pairs. Each count is a union of boards. A board can fail several categories. Dimensions in CSS pixels, rects in x,y,width,height order. Sidebar 248, original tolerance 4. No pixel or color gate. Fresh replay is separate because mock timing changes captions and empty views. The archived parity.json is unchanged.

| Category | Original | Mapping only | Fresh | Example | App | Board | Diagnosis |
|---|---:|---:|---:|---|---|---|---|
| Sidebar | 2 | 2 | 2 | hod-minutes | ∅ | [0,0,248,900] | c · full workspace replaces portal |
| Padding | 11 | 11 | 15 | radiologist-request | [280,214,1128,780] padding 0 | [248,0,1192,900] padding 32 | a · inner dialog wrapper measured instead of outer gutter |
| Panels | 28 | 16 | 16 | physician-consultation | [1008,212,400,780] | [1028,221.828125,380,839.46875] | c · desk 400 vs 380, distinct from meeting |
| Order | 33 | 26 | 25 | it-home | ["content","header"] [280,50.84375,410.859375,28.3125] | ["header","content"] [280,43,1128,41.390625] | a · content wrapper before nested heading |
| Columns | 6 | 6 | 6 | it-ops | ["Study","Reason","Failed","Action"] [248,0,1192,1320.9375] | ["Study","Reason","Failed"] [248,0,1192,900] | c · extra Action |
| Captions | 57 | 55 | 55 | physician-home | ["Open result","Record plan","Join","View consultations","CON-1226-001","Open my schedule"] [946.484375,541.25,91.53125,40] | ["Open result","Open result","Record plan","Record plan","Join","View consultations","Open my schedule"] [933.46875,506.203125,101.53125,40] | c · dynamic consultation ID exposed as action |
| Any | 60 | 57 | 57 | | | | |

The old last-card fallback captured the Handled today KPI on physician-home. The replacement matches a table sibling following the consultation search field or worklist toolbar. Worklist now compares 360 with 360. The generic .tb matched patient rows. Only identifiable controls or meeting tabs now anchor toolbars. Signed and Plan recorded on Home were status chips. Retain chip groups with an active option and retain .ut links. Reading station and sign-off now include the studio header and clinical rail (424.08 vs 400). Add missing HoD tabs, pressed filters in HoD and physician toolbars and IT account filters. All original button selectors remain. No tolerance changes. The 4 additional fresh padding flags appeared on physician, HoD and radiologist consultation and the radiologist empty state. A nested data-ui-region takes precedence over fallback selectors. A JSON-only edit cannot override that precedence. Review its host before changing markup. Count suffixes such as Pending219 on board tabs are still literal in extraction. Do not drop captions to compensate.

## Route evidence

a = selector or state mismatch, b = board issue, c = rendered difference. Remaining labels are provisional, especially when fixture states differ. An entry in the mapping column means a measured comparison changed, including newly exposed failures. Board defects are listed independently. A scale or clipping flag alone does not explain a missing column or caption. No category was waived on that basis.

| Board | Original failures | Mapping inputs changed | Remaining verdicts | Sketch deviations (b) |
|---|---|---|---|---|
| physician-home | detail, tabs, buttons, order | detail, order, tabs | buttons c | scale-X ×5, scale-Y ×6, container-clip-Y ×3 |
| physician-worklist | detail, buttons, order | detail | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×5, container-clip-X ×2 |
| physician-cases | buttons |  | buttons c | scale-X ×1, scale-Y ×1 |
| physician-result | detail, tabs, buttons, order | detail, order, tabs | tabs c · tab set (provisional), buttons c, order a · DOM anchor (provisional) | scale-X ×1 |
| physician-consultation | panel, detail, tabs, buttons | panel, detail | panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| physician-schedule | buttons, order |  | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1, container-clip-Y ×1 |
| physician-room | buttons, order | order | buttons c | scale-X ×3 |
| physician-status | detail | detail |  | scale-X ×1 |
| hod-home | detail, buttons | detail | buttons c | scale-X ×1, scale-Y ×5 |
| hod-dashboard | detail, buttons, order | detail, order | buttons c | scale-X ×2, scale-Y ×4 |
| hod-cases | tabs, order | order, tabs |  | scale-X ×1, scale-Y ×1 |
| hod-doctors | tabs, buttons, order | order, tabs | buttons c | scale-X ×2, scale-Y ×3, container-clip-X ×27 |
| hod-org-chart | tabs, buttons, order | order, tabs | buttons c | scale-X ×12, scale-Y ×4 |
| hod-leave | tabs, buttons, order | order, tabs | buttons c | scale-X ×2, scale-Y ×1 |
| hod-assignment | detail, order | detail, order | order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1 |
| hod-schedule | buttons, order |  | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1, container-clip-Y ×1 |
| hod-consultation | panel, detail, tabs, buttons | panel, detail | panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×10 |
| hod-room | buttons, order | order | buttons c | scale-X ×3 |
| hod-reassign | tabs, order | order, tabs |  | scale-X ×1, scale-Y ×1 |
| it-home | detail, buttons, order | detail | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×5 |
| it-ops | detail, columns, buttons, order | detail, order | columns c, buttons c, order a · DOM anchor (provisional) | scale-X ×2, scale-Y ×4 |
| it-accounts | tabs, buttons, order | order, tabs | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1 |
| it-models | detail, order | detail | order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×4 |
| it-quarantine | buttons, order | order | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1 |
| it-audit | buttons, order |  | buttons c, order a · DOM anchor (provisional) | scale-X ×1 |
| it-schedule | buttons, order |  | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1, container-clip-Y ×2 |
| it-enable | detail, buttons, order | detail | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×4 |
| it-restore | buttons, order | order | buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1 |
| radiologist-home | detail, buttons | detail | buttons c | scale-X ×1, scale-Y ×5 |
| radiologist-worklist | tabs, buttons |  | tabs a · attached count, check copy, buttons c | scale-X ×4, scale-Y ×4, container-clip-Y ×5 |
| radiologist-reading-station | panel, buttons, order | panel, order | panel c, buttons c, order a · DOM anchor (provisional) | scale-X ×2 |
| radiologist-reports | columns, buttons |  | columns c, buttons c | scale-X ×1, scale-Y ×1 |
| radiologist-consultation | panel, detail, tabs, buttons | panel, detail | panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| radiologist-room | buttons, order | order | buttons c | scale-X ×3 |
| radiologist-schedule | detail, buttons, order |  | detail c, buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1, container-clip-Y ×1 |
| radiologist-request | content, panel, detail, tabs, buttons | panel, detail | content a wrapper, panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| radiologist-sign-off | panel, tabs, buttons, order | panel, order | panel c, tabs c · tab set (provisional), buttons c, order a · DOM anchor (provisional) | scale-X ×2 |
| physician-emergency-chair | content, panel, detail, tabs, buttons | panel, detail | content a wrapper, panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| hod-assign-chair | content, panel, detail, tabs, buttons | panel, detail | content a wrapper, panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×2, container-clip-Y ×10 |
| physician-invitation | content, detail, columns, tabs, buttons | panel, detail | content a · state mismatch, panel a · state mismatch, columns a · state mismatch, tabs a · state mismatch, buttons a · state mismatch | scale-X ×1, scale-Y ×2, container-clip-Y ×21 |
| radiologist-opinions | buttons | order | buttons c, order a · DOM anchor (provisional) | scale-X ×6 |
| radiologist-decision | buttons, order | order | buttons c, order a · DOM anchor (provisional) | scale-X ×3, scale-Y ×1 |
| hod-people | buttons |  | buttons c | scale-X ×5 |
| hod-invite | buttons |  | buttons c | scale-X ×5 |
| hod-end | buttons |  | buttons c | scale-X ×3 |
| hod-awaiting | panel, tabs, buttons, order | order | panel a · state mismatch, tabs a · state mismatch, buttons a · state mismatch, order a · state mismatch | scale-X ×3, scale-Y ×1 |
| hod-minutes | sidebar, content, tabs, buttons, order |  | sidebar c, content c, tabs c · tab set (provisional), buttons c, order a · DOM anchor (provisional) | scale-X ×3, scale-Y ×1 |
| physician-notifications | content, columns, tabs, buttons | tabs | content a · state mismatch, columns a · state mismatch, tabs a · state mismatch, buttons a · state mismatch | scale-X ×1, scale-Y ×1 |
| radiologist-consultation:empty | tabs, buttons, order |  | tabs a · attached count, check copy, buttons c, order a · DOM anchor (provisional) | scale-X ×1, scale-Y ×1 |
| hod-details | content, panel, columns, tabs, buttons |  | content a · state mismatch, panel a · state mismatch, columns a · state mismatch, tabs a · state mismatch, buttons a · state mismatch | scale-X ×1, scale-Y ×1 |
| hod-join | sidebar, content, detail, columns, tabs, buttons, order | panel, detail | sidebar a · state mismatch, content a · state mismatch, panel a · state mismatch, columns a · state mismatch, tabs a · state mismatch, buttons a · state mismatch, order a · state mismatch | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| radiologist-duplicate | content, panel, detail, tabs, buttons | panel, detail | content a wrapper, panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| radiologist-in-person | content, panel, detail, tabs, buttons | panel, detail | content a wrapper, panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| radiologist-sent | content, panel, detail, tabs, buttons | panel, detail | content a wrapper, panel c, tabs a · attached count, check copy, buttons c | scale-X ×1, scale-Y ×1, container-clip-Y ×21 |
| hod-opinions | tabs, buttons | order | tabs c · tab set (provisional), buttons c, order a · DOM anchor (provisional) | scale-X ×5 |
| hod-decision | buttons, order | order | buttons c, order a · DOM anchor (provisional) | scale-X ×3, scale-Y ×1 |
| radiologist-people | buttons |  | buttons c | scale-X ×5 |
| hod-external | buttons |  | buttons c | scale-X ×3 |
| hod-secretary | buttons |  | buttons c | scale-X ×3 |
| hod-finalize | buttons | order | buttons c, order a · DOM anchor (provisional) | scale-X ×3, scale-Y ×2 |

## Exact remaining comparisons

Values are app then sketch. Missing means the selector did not resolve. Captions and columns use existing set semantics. Order uses DOM anchors.

### physician-home

- buttons — ["Open result","Record plan","Join","View consultations","CON-1226-001","Open my schedule"] vs ["Open result","Open result","Record plan","Record plan","Join","View consultations","Open my schedule"]

### physician-worklist

- buttons — ["My schedule","STU-2026-0042","Open result","AIS-2022-0126","View status","Open result","Join","Open my schedule"] vs ["My schedule","Filter","Open result","View status","Open result","View status","Open result","Join","Open my schedule"]
- order — ["header","content","toolbar"] vs ["header","toolbar","content"]

### physician-cases

- buttons — ["STU-2026-0042","Open result","Record plan","Request consultation"] vs ["Open result","Open result","Open result","Open result","Open result","Edit decision","Request consultation"]

### physician-result

- tabs — ["Assessment & feedback","Consultation"] vs ["DWI","ADC","FLAIR","Assessment & feedback","Consultation"]
- buttons — ["Request consultation","Export signed PDF","Send private comment","Send feedback","Refresh messages","Record plan"] vs ["Request consultation","Export signed PDF","Send feedback","Record plan"]
- order — ["header","content","toolbar"] vs ["header","toolbar","content"]

### physician-consultation

- panel — [1008,212,400,780] vs [1028,221.828125,380,839.46875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Notifications","Request consultation","Join meeting","Open MRI study"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation"]

### physician-schedule

- buttons — ["Today","Previous week","Next week","Join meeting","Open MRI study","14:30 · CON-1226-001Clinical-imaging mismatch"] vs ["Today","Previous week","Next week","Join consultation","Open MRI study"]
- order — ["header","content"] vs ["header","toolbar","content"]

### physician-room

- buttons — ["Consultations","Take control","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","−","+","Jump to lesion (L)","Send","Retry media","Leave meeting"] vs ["Consultations","Take control","Send","Unmute","Start camera","Share screen","Raise hand","React","Leave"]

### physician-status


### hod-home

- buttons — ["Reassign","See details","Join","View consultations","Open my schedule"] vs ["Reassign","Reassign","Assign","See details","See details","See details","Join","View consultations","Review","Review","Open my schedule"]

### hod-dashboard

- buttons — ["My schedule","AIS-2022-0126","View all"] vs ["View all"]

### hod-cases


### hod-doctors

- buttons — ["Export","Assignment policy","Manage doctors","Organization chart","Leave requests","LMDr. Lena Morgan","See details","See assigned cases"] vs ["Export","Assignment policy","Filter","See details","⋮","See details","⋮","See details","⋮","See details","⋮","See details","⋮","See details","⋮","See assigned cases"]

### hod-org-chart

- buttons — ["Export","Assignment policy","Manage doctors","Organization chart","Leave requests","LMDr. Lena Morgan31 open"] vs ["Export","Assignment policy"]

### hod-leave

- buttons — ["Export","Assignment policy","Manage doctors","Organization chart","Leave requests","New request"] vs ["Export","Assignment policy","Filter","Approve","Reject","Approve","Reject","Edit","Edit","Edit","Approve","Reject","Review open cases"]

### hod-assignment

- order — ["header","content"] vs ["header","content","toolbar"]

### hod-schedule

- buttons — ["Today","Previous week","Next week","Join consultation","Open MRI study","Sat 14:30 · CON-1226-001Chair · Clinical-imaging mismatch"] vs ["Today","Previous week","Next week","Join consultation","Open MRI study"]
- order — ["header","content"] vs ["header","toolbar","content"]

### hod-consultation

- panel — [1008,214,400,780] vs [1028,222.78125,380,811.96875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Notifications","Request consultation","Join meeting","Invite clinician","Open MRI study"] vs ["Request consultation","Assign chair","View details","Join meeting","View details","View minutes","Assign chair & participants"]

### hod-room

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Send","Retry media","Leave meeting"] vs ["Consultations","End meeting","Send","Unmute","Start camera","Share screen","Raise hand","React","Leave"]

### hod-reassign


### it-home

- buttons — ["My schedule","Details","Details","Open","Open","Open my schedule"] vs ["Details","Details","Details","Details","Details","Details","Open","Open","Open my schedule"]
- order — ["content","header"] vs ["header","content"]

### it-ops

- columns — ["Study","Reason","Failed","Action"] vs ["Study","Reason","Failed"]
- buttons — ["My schedule","Details"] vs ["View all","Details","Details","Details"]
- order — ["content","header"] vs ["header","content"]

### it-accounts

- buttons — ["Sync from HRM","Manage access","Sync now"] vs ["Sync from HRM","Sync now"]
- order — ["content","header","toolbar"] vs ["header","toolbar","content"]

### it-models

- order — ["content","header"] vs ["header","toolbar","content"]

### it-quarantine

- buttons — ["Back up now","Verify integrity","Request recovery"] vs ["Reprocess","Reprocess","Reprocess","Verify integrity","Restore…"]
- order — ["content","header"] vs ["header","content","toolbar"]

### it-audit

- buttons — [] vs ["Last 24 hours","Open read-only case history"]
- order — ["content","header"] vs ["header","toolbar","content"]

### it-schedule

- buttons — ["Plan task","Today","Previous week","Next week"] vs ["Today","Previous week","Next week","Open quarantine & backups"]
- order — ["content","header"] vs ["header","toolbar","content"]

### it-enable

- buttons — ["Import version","Run readiness check","Enable","Cancel","Enable"] vs ["Import version","Run readiness check","Enable","Cancel","Enable v2.3"]
- order — ["content","header"] vs ["header","toolbar","content"]

### it-restore

- buttons — ["Back up now","Verify integrity","Request recovery","Cancel","Request recovery"] vs ["Reprocess","Reprocess","Reprocess","Verify integrity","Restore…","Cancel","Restore"]
- order — ["content","header"] vs ["header","content","toolbar"]

### radiologist-home

- buttons — ["My schedule","Review","Join meeting","View consultations"] vs ["Review","Review","Review","Continue","Continue","Continue","View all drafts","Join","View consultations","Open my schedule"]

### radiologist-worklist

- tabs — ["Pending","Drafts","Signed today","Manual read"] vs ["Pending219","Drafts9","Signed today0","Manual read0"]
- buttons — ["Refresh studies","AIS-2022-0126","Start reviewing"] vs ["Filter worklist","Start reviewing"]

### radiologist-reading-station

- panel — [1015.921875,57,424.078125,843] vs [1040,72,400,828]
- buttons — ["← Worklist","Request consultation","Next case →","›","Flag critical finding","Diffusion (DWI + ADC)No segmented core is available; a negative mask alone does not exclude ischemia.","FLAIRFLAIR unavailable; DWI–FLAIR mismatch cannot be assessed.","Core & scoreVolume unavailable. DWI-ASPECTS pending region-by-region review.","HemorrhageSWI/GRE not performed; microbleeds or early hemorrhagic transformation cannot be definitively excluded.","Mass effectNot read yet.","VesselsIntracranial MR angiography was not included in this examination.","+ Add finding","•Suspected ischemic lesion in undetermined side MCA; acute infarction remains unconfirmed.","•Hemorrhage not excluded.","•Vessel status unknown.","+ Add impression","•Correlate with NIHSS and exact symptom onset before acute stroke treatment decisions.","•Obtain DWI to assess acute restricted diffusion.","•Obtain ADC or clinical correlation to exclude T2 shine-through.","•If needed before treatment, add SWI/GRE and vessel imaging (MRA or CTA).","+ Add recommendation","Sign report (Ctrl+Enter)"] vs ["← Worklist","Request consultation","Next case →","Sign report (Ctrl+Enter)"]
- order — ["header","content"] vs ["header","content","toolbar"]

### radiologist-reports

- columns — [] vs ["Study","Patient","Signed","Physician feedback","Locked report"]
- buttons — ["Print","Export PDF","STU-2026-0042Dec 26, 2026, 8:14 AMUnavailable","Refresh messages"] vs ["Open locked report","Export signed PDF","Open locked report","Export signed PDF","Open locked report","Export signed PDF"]

### radiologist-consultation

- panel — [1008,214,400,780] vs [1028,221.828125,380,839.46875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Notifications","Request consultation","Join meeting","Open MRI study"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation"]

### radiologist-room

- buttons — ["Consultations","Take control","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","−","+","Jump to lesion (L)","Send","Retry media","Leave meeting"] vs ["Consultations","Take control","Send","Unmute","Start camera","Share screen","Raise hand","React","Leave"]

### radiologist-schedule

- detail — ∅ vs [1048,0,392,900]
- buttons — ["Today","‹","›","‹","›"] vs ["Today","Previous week","Next week","Join consultation","Open MRI study"]
- order — ["header","content"] vs ["header","toolbar","content"]

### radiologist-request

- content — [280,214,1128,780] padding 0 vs [248,0,1192,900] padding 32
- panel — [1008,214,400,780] vs [1028,221.828125,380,839.46875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1","In person","Remote","Routine","Urgent"]
- buttons — ["Notifications","Request consultation","Join meeting","Open MRI study","Close","Start dictation","Cancel","Send request"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation","Cancel","Send request"]

### radiologist-sign-off

- panel — [1015.921875,57,424.078125,843] vs [1040,72,400,828]
- tabs — [] vs ["Accepted","Edited","Rejected"]
- buttons — ["← Worklist","Request consultation","Next case →","›","Flag critical finding","Diffusion (DWI + ADC)No segmented core is available; a negative mask alone does not exclude ischemia.","FLAIRFLAIR unavailable; DWI–FLAIR mismatch cannot be assessed.","Core & scoreVolume unavailable. DWI-ASPECTS pending region-by-region review.","HemorrhageSWI/GRE not performed; microbleeds or early hemorrhagic transformation cannot be definitively excluded.","Mass effectNot read yet.","VesselsIntracranial MR angiography was not included in this examination.","+ Add finding","•Suspected ischemic lesion in undetermined side MCA; acute infarction remains unconfirmed.","•Hemorrhage not excluded.","•Vessel status unknown.","+ Add impression","•Correlate with NIHSS and exact symptom onset before acute stroke treatment decisions.","•Obtain DWI to assess acute restricted diffusion.","•Obtain ADC or clinical correlation to exclude T2 shine-through.","•If needed before treatment, add SWI/GRE and vessel imaging (MRA or CTA).","+ Add recommendation","Sign report (Ctrl+Enter)","Close sign-off","Keep editing","Sign and release"] vs ["← Worklist","Request consultation","Next case →","Sign report (Ctrl+Enter)","Cancel","Sign report"]
- order — ["header","content"] vs ["header","content","toolbar"]

### physician-emergency-chair

- content — [280,212,1128,780] padding 0 vs [248,0,1192,900] padding 32
- panel — [1008,212,400,780] vs [1028,221.828125,380,839.46875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1","In person","Remote","Routine","Urgent"]
- buttons — ["Notifications","Request consultation","Join meeting","Open MRI study","Close","Start dictation","Cancel","Send request"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation","Cancel","Send request"]

### hod-assign-chair

- content — [280,214,1128,780] padding 0 vs [248,0,1192,900] padding 32
- panel — [1008,214,400,780] vs [1028,222.78125,380,811.96875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1","Dr. Tran Minh Khoa · requester","Dr. Le Hoang Anh ✕","+ Add"]
- buttons — ["Notifications","Request consultation","Open MRI study","Cancel","Confirm assignment"] vs ["Request consultation","Assign chair","View details","Join meeting","View details","View minutes","Assign chair & participants","Cancel","Confirm assignment"]

### physician-invitation

- content — [280,160,1128,108.1875] padding 0 vs [248,0,1192,900] padding 32
- panel — ∅ vs [1028,221.828125,380,839.46875]
- columns — [] vs ["Case","Chair","Form","Status","Scheduled","Members"]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Notifications","Request consultation","Close","Decline","Accept invitation","Scheduled26 Dec 2026, 14:30CON-1226-001Dr. Nguyen Thanh HaInter-department · Remotepending"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation","Decline","Accept invitation"]

### radiologist-opinions

- buttons — ["Consultations","Take control","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","−","+","Jump to lesion (L)","Submit opinion","Retry media","Leave meeting"] vs ["Consultations","Take control","Submit opinion","Unmute","Start camera","Share screen","Raise hand","React","Leave"]
- order — ["header","content","toolbar"] vs ["header","toolbar","content"]

### radiologist-decision

- buttons — ["Consultations","Take control","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Start dictation","Submit assessment","Retry media","Leave meeting"] vs ["Consultations","Take control","Submit assessment","Unmute","Start camera","Share screen","Raise hand","React","Leave"]
- order — ["header","content","toolbar"] vs ["header","toolbar","content"]

### hod-people

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Invite clinician","Add external participant","Assign as secretary","Retry media","Leave meeting"] vs ["Consultations","End meeting","+ Invite","Assign as secretary","Invite clinician","Add external participant","Unmute","Start camera","Share screen","Raise hand","React","Leave"]

### hod-invite

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Invite clinician","Add external participant","Assign as secretary","Cancel","Send invitation","Retry media","Leave meeting"] vs ["Consultations","End meeting","+ Invite","Assign as secretary","Invite clinician","Add external participant","Unmute","Start camera","Share screen","Raise hand","React","Leave","Cancel","Send invitation"]

### hod-end

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Send","Retry media","Leave meeting","Cancel","End meeting"] vs ["Consultations","End meeting","Send","Unmute","Start camera","Share screen","Raise hand","React","Leave","Cancel","End meeting"]

### hod-awaiting

- panel — ∅ vs [1040,72,400,764]
- tabs — [] vs ["Chat","Opinions","Decision","People"]
- buttons — ["Consultation","Export PDF","Finalize consensus","Edit","Review MRI"] vs ["Consultations","Finalize consensus"]
- order — ["content"] vs ["header","toolbar","content"]

### hod-minutes

- sidebar — ∅ vs [0,0,248,900]
- content — [0,0,1440,900] padding 0 vs [248,0,1192,900] padding 32
- tabs — [] vs ["Finalized","Read-only"]
- buttons — ["Consultation","Export PDF","Review MRI"] vs ["Open MRI study"]
- order — ["content"] vs ["header","toolbar","content"]

### physician-notifications

- content — [280,160,1128,108.1875] padding 0 vs [248,0,1192,900] padding 32
- columns — [] vs ["Consultation","Invited by","Form","Scheduled","Invitation","Action"]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Notifications","Invitation · CON-1226-001","Request consultation","Scheduled26 Dec 2026, 14:30CON-1226-001Dr. Nguyen Thanh HaInter-department · Remotepending"] vs ["2","Request consultation","Decline","Accept invitation","Join meeting","View"]

### radiologist-consultation:empty

- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All0","Invitations0","Waiting for chair0","Live0","Finalized0"]
- buttons — ["Notifications","Request consultation","Request consultation"] vs ["Request consultation","Request consultation"]
- order — ["content","header","toolbar"] vs ["header","toolbar","content"]

### hod-details

- content — [280,214,1128,780] padding 0 vs [248,0,1192,900] padding 32
- panel — [1008,214,400,780] vs ∅
- columns — ["Case","Chair","Form","Status","Scheduled","Members"] vs []
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["Assigned"]
- buttons — ["Notifications","Request consultation","Start meeting","Invite clinician","Open MRI study"] vs ["Open MRI study","Start meeting","Join meeting"]

### hod-join

- sidebar — ∅ vs [0,0,248,900]
- content — [0,0,1440,900] padding 0 vs [248,0,1192,900] padding 32
- panel — ∅ vs [1028,221.828125,380,839.46875]
- columns — [] vs ["Case","Chair","Form","Status","Scheduled","Members"]
- tabs — [] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Consultation","Unmute","Start camera","Test sound","Join meeting"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation","Cancel","Join meeting"]
- order — ["content"] vs ["header","toolbar","content"]

### radiologist-duplicate

- content — [280,252,1128,780] padding 0 vs [248,0,1192,900] padding 32
- panel — [1008,252,400,780] vs [1028,221.828125,380,839.46875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Notifications","Request consultation","Join meeting","Open MRI study"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation","Cancel","Open session","Close"]

### radiologist-in-person

- content — [280,214,1128,780] padding 0 vs [248,0,1192,900] padding 32
- panel — [1008,214,400,780] vs [1028,221.828125,380,839.46875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1","In person","Remote","Routine","Urgent"]
- buttons — ["Notifications","Request consultation","Join meeting","Open MRI study","Close","Start dictation","Cancel","Send request"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation","Cancel","Send request"]

### radiologist-sent

- content — [280,252,1128,780] padding 0 vs [248,0,1192,900] padding 32
- panel — [1008,252,400,780] vs [1028,221.828125,380,839.46875]
- tabs — ["All","Waiting for chair","Assigned","Live","Awaiting conclusion","Finalized","Invitations"] vs ["All5","Invitations1","Waiting for chair1","Live1","Finalized1"]
- buttons — ["Notifications","Request consultation","Join meeting","Open MRI study"] vs ["Request consultation","View request","View details","Join meeting","Finalize consensus","View minutes","Join consultation"]

### hod-opinions

- tabs — ["Chat","Opinions","Decision","People"] vs ["Chat","Opinions","Decision","People","Myself","On behalf of external participant"]
- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","−","+","Jump to lesion (L)","Submit opinion","Retry media","Leave meeting"] vs ["Consultations","End meeting","Submit opinion","Unmute","Start camera","Share screen","Raise hand","React","Leave"]
- order — ["header","content","toolbar"] vs ["header","toolbar","content"]

### hod-decision

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","−","+","Jump to lesion (L)","Start dictation","Submit assessment","Finalize consensus","Retry media","Leave meeting"] vs ["Consultations","End meeting","Finalize consensus","Unmute","Start camera","Share screen","Raise hand","React","Leave"]
- order — ["header","content","toolbar"] vs ["header","toolbar","content"]

### radiologist-people

- buttons — ["Consultations","Take control","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Retry media","Leave meeting"] vs ["Consultations","Take control","Unmute","Start camera","Share screen","Raise hand","React","Leave"]

### hod-external

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Invite clinician","Add external participant","Assign as secretary","Cancel","Add participant","Retry media","Leave meeting"] vs ["Consultations","End meeting","+ Invite","Assign as secretary","Invite clinician","Add external participant","Unmute","Start camera","Share screen","Raise hand","React","Leave","Cancel","Add participant"]

### hod-secretary

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Invite clinician","Add external participant","Assign as secretary","Cancel","Assign secretary","Retry media","Leave meeting"] vs ["Consultations","End meeting","+ Invite","Assign as secretary","Invite clinician","Add external participant","Unmute","Start camera","Share screen","Raise hand","React","Leave","Cancel","Assign secretary"]

### hod-finalize

- buttons — ["Consultations","End meeting","Undo","Redo","Measure▸","Navigate▸","Display▸","Reset outline","Full screen (F11)","DWI","ADC","FLAIR","−","+","Jump to lesion (L)","Start dictation","Submit assessment","Finalize consensus","Retry media","Leave meeting","Cancel","Confirm and finalize"] vs ["Consultations","Finalize consensus","Cancel","Confirm and finalize"]
- order — ["header","content","toolbar"] vs ["header","toolbar","content"]
