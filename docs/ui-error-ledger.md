# Original error ledger

Exact selector strings include nth-child and ordered pairs. Values are original audit arrays. Units are CSS pixels, square pixels for intersections, unitless channels for sRGB, and flags for keyboard checks. Each row links to a capture by repository path. Verdict is the primary triage hypothesis for a rule, never a waiver.

## token-backgroundColor

FALSE POSITIVE · Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-user:nth-child(4) > span.rad-avatar:nth-child(1)` | 375 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(1)` | 291 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(4)` | 152 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(3)` | 120 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-cases/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(2)` | 116 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-worklist/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(5)` | 116 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-schedule/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(1)` | 112 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-home/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(2)` | 90 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/it-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-user:nth-child(5) > span.rad-avatar:nth-child(1)` | 90 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/it-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-user:nth-child(3) > span.rad-avatar:nth-child(1)` | 87 | `[0.141176,0.200784,0.243137]` | Sidebar | artifacts/ui/physician-home/1440x900-loading.png |

## control

SPEC CONFLICT · Split sidebar CTA from real height, radius or border deviations. Enforce 40/6/1 and coarse 44.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(1) > button.rad-primary:nth-child(3)` | 246 | `[40,999,1]` | Sidebar | artifacts/ui/physician-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(2) > button.rad-primary:nth-child(3)` | 90 | `[40,999,1]` | Sidebar | artifacts/ui/it-home/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > div.desk-left:nth-child(1) > div.desk-list:nth-child(1) > div.clinical-table:nth-child(1) > table:nth-child(1) > tbody:nth-child(2) > tr:nth-child(1) > td:nth-child(1) > button:nth-child(1)` | 67 | `[62.25,6,1]` | DataTable | artifacts/ui/physician-consultation/1440x900-default.png |
| `#consult-tab-discussion` | 56 | `[40,0,0]` | Shared controls | artifacts/ui/physician-room/1440x900-default.png |
| `#consult-tab-notes` | 56 | `[40,0,0]` | Shared controls | artifacts/ui/physician-room/1440x900-default.png |
| `#consult-tab-vote` | 56 | `[40,0,0]` | Shared controls | artifacts/ui/physician-room/1440x900-default.png |
| `#consult-tab-participants` | 56 | `[40,0,0]` | Shared controls | artifacts/ui/physician-room/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.hd-pair:nth-child(2) > section.rad-card:nth-child(1) > button.hd-choice:nth-child(2)` | 20 | `[86.375,0,0]` | Shared controls | artifacts/ui/hod-assignment/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.hd-pair:nth-child(2) > section.rad-card:nth-child(1) > button.hd-choice:nth-child(3)` | 20 | `[66.78125,0,0]` | Shared controls | artifacts/ui/hod-assignment/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.hd-pair:nth-child(2) > section.rad-card:nth-child(1) > button.hd-choice:nth-child(4)` | 20 | `[66.78125,0,0]` | Shared controls | artifacts/ui/hod-assignment/1440x900-default.png |

## token-borderLeftColor

FALSE POSITIVE · Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(1)` | 291 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(4)` | 152 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(3)` | 120 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-cases/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(2)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-worklist/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(5)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-schedule/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(1)` | 112 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(2)` | 90 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/it-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(6)` | 64 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(7)` | 56 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-schedule/1440x900-loading.png |
| `#main-content > div.rad-controls:nth-child(2) > div.rad-tabs:nth-child(1) > button.active:nth-child(1)` | 36 | `[0.33098,0.513098,0.631373]` | TabChips | artifacts/ui/radiologist-reports/1440x900-default.png |

## token-borderRightColor

FALSE POSITIVE · Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(1)` | 291 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(4)` | 152 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(3)` | 120 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-cases/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(2)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-worklist/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(5)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-schedule/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(1)` | 112 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(2)` | 90 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/it-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(6)` | 64 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(7)` | 56 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-schedule/1440x900-loading.png |
| `#main-content > div.rad-controls:nth-child(2) > div.rad-tabs:nth-child(1) > button.active:nth-child(1)` | 36 | `[0.33098,0.513098,0.631373]` | TabChips | artifacts/ui/radiologist-reports/1440x900-default.png |

## token-borderTopColor

FALSE POSITIVE · Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(1)` | 291 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(4)` | 152 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(3)` | 120 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-cases/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(2)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-worklist/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(5)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-schedule/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(1)` | 112 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(2)` | 90 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/it-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(6)` | 64 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(7)` | 56 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-schedule/1440x900-loading.png |
| `#main-content > div.rad-controls:nth-child(2) > div.rad-tabs:nth-child(1) > button.active:nth-child(1)` | 36 | `[0.33098,0.513098,0.631373]` | TabChips | artifacts/ui/radiologist-reports/1440x900-default.png |

## token-borderBottomColor

FALSE POSITIVE · Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(1)` | 291 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(4)` | 152 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(3)` | 120 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-cases/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(2)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-worklist/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(5)` | 116 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-schedule/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(1)` | 112 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/physician-home/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-shift:nth-child(2)` | 90 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/it-home/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(6)` | 64 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-consultation/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button.active:nth-child(7)` | 56 | `[0.33098,0.513098,0.631373]` | Sidebar | artifacts/ui/hod-schedule/1440x900-loading.png |
| `#main-content > div.rad-controls:nth-child(2) > div.rad-tabs:nth-child(1) > button.active:nth-child(1)` | 36 | `[0.33098,0.513098,0.631373]` | TabChips | artifacts/ui/radiologist-reports/1440x900-default.png |

## overlap

FALSE POSITIVE · Recheck visible intersections within scroll clips. Preserve any residual collisions.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button:nth-child(2) / #main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(3)` | 18 | `[364]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button:nth-child(2) / #main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(3)` | 16 | `[259.4921875]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button:nth-child(3) / #main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(3)` | 14 | `[13.5078125]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > div.modal-wrap:nth-child(3) > div.modal:nth-child(1) > label.form-label:nth-child(8) > span.password-input:nth-child(1) > input:nth-child(1) / #root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > div.modal-wrap:nth-child(3) > div.modal:nth-child(1) > pre.rad-sign-impression:nth-child(6)` | 14 | `[1705.6318359375]` | Dialog | artifacts/ui/radiologist-sign-off/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button:nth-child(2) / #main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(2)` | 9 | `[207]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > button.station-reset:nth-child(5) / #root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.viewer-toolbar:nth-child(1) > strong:nth-child(1)` | 9 | `[806.625]` | TabChips | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > button.station-reset:nth-child(5) / #root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.viewer-toolbar:nth-child(1) > div.viewport-layout-toggle:nth-child(2) > button.active:nth-child(1)` | 9 | `[1408]` | TabChips | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > button.station-reset:nth-child(5) / #root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.viewer-toolbar:nth-child(1) > div.viewport-layout-toggle:nth-child(2) > button:nth-child(2)` | 9 | `[1408]` | TabChips | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > button.station-reset:nth-child(5) / #root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.viewer-toolbar:nth-child(1) > button.station-fullscreen-button:nth-child(3)` | 9 | `[3537]` | TabChips | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2) > button:nth-child(2) / #main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(2)` | 9 | `[136.162109375]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |

## target

REAL DEFECT · Reflow tight rows before adding hit padding.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > div.rad-edit-tools:nth-child(1) > button:nth-child(1)` | 14 | `[56.578125,40,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > div.rad-edit-tools:nth-child(1) > button:nth-child(2)` | 14 | `[51.765625,40,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > div.rad-edit-tools:nth-child(1) > button:nth-child(3)` | 14 | `[56.59375,40,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > div.rad-edit-tools:nth-child(1) > button:nth-child(4)` | 14 | `[78.40625,40,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > div.rad-edit-tools:nth-child(1) > button:nth-child(5)` | 14 | `[34.765625,40,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > div.sketch-tools-rail:nth-child(1) > div.rad-edit-tools:nth-child(1) > button:nth-child(6)` | 14 | `[74.890625,40,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.slice-control:nth-child(5) > button:nth-child(1)` | 14 | `[34,44,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.slice-control:nth-child(5) > input:nth-child(2)` | 14 | `[109.09375,30,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.slice-control:nth-child(5) > button:nth-child(3)` | 14 | `[34,44,44]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.cx-image-area:nth-child(4) > div.scan-grid:nth-child(1) > div.scan:nth-child(1) > button.sequence-label:nth-child(1)` | 9 | `[38.109375,44,44]` | ToolRail | artifacts/ui/hod-invite/390x844-default.png |

## viewport

SPEC CONFLICT · Separate scroll offsets after navigation from inaccessible overflow.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root` | 14 | `[0,-217,390,843.5,390,844]` | Shell | artifacts/ui/physician-status/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1)` | 14 | `[0,-217,390,843.5,390,844]` | Shell | artifacts/ui/physician-status/390x844-default.png |
| `#main-content` | 11 | `[248,-19,1024,809.4375,1024,768]` | Shell | artifacts/ui/hod-reassign/1024x768-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1)` | 7 | `[0,-217,390,1,390,844]` | Sidebar | artifacts/ui/physician-status/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-brand:nth-child(1)` | 7 | `[16,-205,373,-155,390,844]` | Sidebar | artifacts/ui/physician-status/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-brand:nth-child(1) > img:nth-child(1)` | 7 | `[16,-197.5,43,-170.5,390,844]` | Sidebar | artifacts/ui/physician-status/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > nav:nth-child(2)` | 5 | `[16,-155,373,-7,390,844]` | Sidebar | artifacts/ui/physician-status/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1) > div.rad-nav-bottom:nth-child(3) > div.rad-user:nth-child(4) > button:nth-child(3)` | 5 | `[330,-208,374,-164,390,844]` | Sidebar | artifacts/ui/physician-status/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.it-portal:nth-child(2)` | 5 | `[248,-166,1280,719.625,1280,720]` | Shell | artifacts/ui/it-enable/1280x720-default.png |
| `#main-content > section.it-body:nth-child(1)` | 5 | `[280,-134,875.84375,687.625,1280,720]` | Shell | artifacts/ui/it-enable/1280x720-default.png |

## uneven-Y

SPEC CONFLICT · Separate multi-track grid wraps from actual spacing drift before changing gaps.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1)` | 108 | `[24,16]` | Other content | artifacts/ui/hod-home/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > aside.desk-panel:nth-child(2) > dl:nth-child(3)` | 64 | `[16,12,14,12]` | SidePanel | artifacts/ui/physician-consultation/1440x900-default.png |
| `#consult-panel-participants > div.cx-panel-record:nth-child(1)` | 20 | `[12,12,24,28]` | SidePanel | artifacts/ui/hod-people/1440x900-default.png |
| `#main-content > section.it-body:nth-child(1)` | 20 | `[16,16,32]` | Other content | artifacts/ui/it-ops/1440x900-default.png |
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-640,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-41.1875]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-640,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-41.1875]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1) > section.cx-summary:nth-child(2) > div.cx-minutes-panel:nth-child(3) > article:nth-child(2) > div.cx-panel-record:nth-child(1)` | 8 | `[20,12,12,12,12]` | SidePanel | artifacts/ui/hod-awaiting/1440x900-default.png |
| `#consult-panel-notes` | 8 | `[12,28]` | SidePanel | artifacts/ui/hod-opinions/1440x900-default.png |
| `#consult-panel-notes > form.cx-panel-fields:nth-child(1)` | 8 | `[8,8,8,16]` | SidePanel | artifacts/ui/hod-opinions/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(4) > aside.desk-panel:nth-child(2) > dl:nth-child(3)` | 8 | `[16,12,14,12]` | SidePanel | artifacts/ui/radiologist-duplicate/1440x900-default.png |

## numerals

REAL DEFECT · Apply numeric font features only to numeric content and verify mixed labels.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > aside.it-side:nth-child(2) > section.it-box:nth-child(4) > div.it-row:nth-child(2) > span:nth-child(1) > button:nth-child(1)` | 20 | `[0,0]` | SidePanel | artifacts/ui/it-quarantine/1440x900-default.png |
| `#main-content > div.rad-triage:nth-child(2) > section.rad-card:nth-child(1) > div:nth-child(2) > div:nth-child(1) > strong:nth-child(2)` | 20 | `[0,0]` | Other content | artifacts/ui/radiologist-worklist/1440x900-default.png |
| `#main-content > div.rad-triage:nth-child(2) > section.rad-card:nth-child(1) > div:nth-child(2) > div:nth-child(2) > strong:nth-child(2)` | 20 | `[0,0]` | Other content | artifacts/ui/radiologist-worklist/1440x900-default.png |
| `#main-content > div.rad-triage:nth-child(2) > section.rad-card:nth-child(1) > div:nth-child(2) > div:nth-child(3) > strong:nth-child(2)` | 20 | `[0,0]` | Other content | artifacts/ui/radiologist-worklist/1440x900-default.png |
| `#main-content > div.rad-triage:nth-child(2) > section.rad-card:nth-child(2) > p:nth-child(2) > strong:nth-child(1)` | 20 | `[0,0]` | Other content | artifacts/ui/radiologist-worklist/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.consult-desk:nth-child(4) > dialog.desk-drawer:nth-child(1) > form.cx-request-form:nth-child(2) > label:nth-child(1)` | 12 | `[0,0]` | Dialog | artifacts/ui/physician-emergency-chair/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > header.sketch-studio-bar:nth-child(1) > div.studio-case-heading:nth-child(2) > h1.reading-study-id:nth-child(1)` | 8 | `[0,0]` | PageHeader | artifacts/ui/radiologist-reading-station/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(4) > div.desk-left:nth-child(1) > div.desk-list:nth-child(1) > button.desk-row:nth-child(1) > time:nth-child(1) > strong:nth-child(1)` | 4 | `[0,0]` | SidePanel | artifacts/ui/physician-invitation/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(4) > div.desk-left:nth-child(1) > div.desk-list:nth-child(1) > button.desk-row:nth-child(1) > span.desk-info:nth-child(2) > strong:nth-child(1)` | 4 | `[0,0]` | SidePanel | artifacts/ui/physician-invitation/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > header.desk-head:nth-child(1) > div.desk-head-actions:nth-child(2) > div.cx-panel-alerts:nth-child(1) > div:nth-child(2) > button:nth-child(1)` | 4 | `[0,0]` | SidePanel | artifacts/ui/physician-notifications/1440x900-default.png |

## edge

SPEC CONFLICT · Separate full-bleed workspace from missing gutters in nested cards.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3)` | 100 | `[0,0,0,0,24]` | SidePanel | artifacts/ui/physician-consultation/1440x900-empty.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2)` | 56 | `[0,0,0,0,24]` | Shell | artifacts/ui/physician-room/1440x900-default.png |
| `#main-content > div.rad-work-grid:nth-child(4) > section.rad-card:nth-child(1)` | 20 | `[13,13,5,5,12]` | Shell | artifacts/ui/radiologist-worklist/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(4)` | 12 | `[0,0,0,0,24]` | SidePanel | artifacts/ui/physician-invitation/1440x900-default.png |
| `#main-content > div.rad-work-grid:nth-child(3) > section.rad-card:nth-child(1)` | 8 | `[13,13,5,5,12]` | Shell | artifacts/ui/radiologist-worklist/1440x900-loading.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > div.viewer-layout:nth-child(2) > aside.clinical-panel:nth-child(3) > div.review-scroll:nth-child(3) > div.studio-note:nth-child(1) > div.rad-note-editor:nth-child(1) > section.rad-critical-card:nth-child(1)` | 8 | `[13,225.21875,9,9,12]` | ToolRail | artifacts/ui/radiologist-reading-station/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(2) > div.desk-grid:nth-child(3)` | 4 | `[0,0,0,0,24]` | SidePanel | artifacts/ui/physician-consultation/1440x900-error.png |

## scale-Y

SPEC CONFLICT · Separate multi-track grid wraps from actual spacing drift before changing gaps.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > aside.desk-panel:nth-child(2) > dl:nth-child(3)` | 64 | `[16,12,14,12]` | SidePanel | artifacts/ui/physician-consultation/1440x900-default.png |
| `#consult-panel-participants > div.cx-panel-record:nth-child(1)` | 20 | `[12,12,24,28]` | SidePanel | artifacts/ui/hod-people/1440x900-default.png |
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-640,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-41.1875]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-640,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-583.1875,-41.1875]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1) > section.cx-summary:nth-child(2) > div.cx-minutes-panel:nth-child(3) > article:nth-child(2) > div.cx-panel-record:nth-child(1)` | 8 | `[20,12,12,12,12]` | SidePanel | artifacts/ui/hod-awaiting/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1) > section.cx-summary:nth-child(2) > div.cx-minutes-panel:nth-child(3) > article:nth-child(2) > div.cx-panel-record:nth-child(1) > section.cx-panel-record:nth-child(6)` | 8 | `[20]` | SidePanel | artifacts/ui/hod-awaiting/1440x900-default.png |
| `#consult-panel-notes` | 8 | `[12,28]` | SidePanel | artifacts/ui/hod-opinions/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(4) > aside.desk-panel:nth-child(2) > dl:nth-child(3)` | 8 | `[16,12,14,12]` | SidePanel | artifacts/ui/radiologist-duplicate/1440x900-default.png |
| `#case-detail > dialog.cx-panel-dialog:nth-child(6) > form.cx-panel-fields:nth-child(2)` | 4 | `[20,20,20,12]` | Dialog | artifacts/ui/hod-reassign/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > aside.desk-panel:nth-child(2) > dl:nth-child(4)` | 4 | `[16,12,14,12]` | SidePanel | artifacts/ui/hod-assign-chair/1440x900-default.png |

## scale-X

SPEC CONFLICT · Separate multi-track grid wraps from actual spacing drift before changing gaps.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > footer.cx-dock:nth-child(3)` | 42 | `[520.875]` | Other content | artifacts/ui/physician-room/1440x900-default.png |
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-152,0,-152,0,-152,-102,-64,38,-152,0,-152,0,-152,0,-152]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-152,0,-152,0,-152,-101,-64,37,-152,0,-152,0,-152,0,-152]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.consult-desk:nth-child(4) > dialog.desk-drawer:nth-child(1) > form.cx-request-form:nth-child(2) > div:nth-child(4) > div.composer-field:nth-child(1) > div.clinical-composer:nth-child(1) > div.composer-toolbar:nth-child(3)` | 12 | `[466.65625]` | Dialog | artifacts/ui/physician-emergency-chair/1440x900-default.png |
| `#consult-panel-vote > div.member-poll-panel:nth-child(1) > div.poll-opinion:nth-child(3) > div.composer-field:nth-child(1) > div.clinical-composer:nth-child(1) > div.composer-toolbar:nth-child(3)` | 12 | `[105.78125]` | TabChips | artifacts/ui/hod-decision/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1) > nav.cx-top:nth-child(1)` | 9 | `[27.359375,1057.421875]` | Other content | artifacts/ui/hod-awaiting/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > header.sketch-studio-bar:nth-child(1)` | 6 | `[16,16,16,549.03125]` | PageHeader | artifacts/ui/radiologist-reading-station/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > div.viewer-layout:nth-child(2) > aside.clinical-panel:nth-child(3) > div.note-title:nth-child(2)` | 4 | `[140.296875,8]` | ToolRail | artifacts/ui/radiologist-reading-station/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1) > section.cx-summary:nth-child(2)` | 2 | `[18]` | Other content | artifacts/ui/hod-awaiting/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1) > section.cx-summary:nth-child(2) > header:nth-child(1) > div.cx-buttons:nth-child(2)` | 2 | `[13.53125]` | PageHeader | artifacts/ui/hod-awaiting/1440x900-default.png |

## covered

FALSE POSITIVE · Compare fixed bars with visible portions of calendar cells after clipping.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(3)` | 12 | `[364,0]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(4)` | 12 | `[463.75,0]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(3)` | 12 | `[364,0]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(4)` | 12 | `[463.75,0]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(2)` | 6 | `[131.5,0]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-times:nth-child(9) > div.week-hour:nth-child(2)` | 6 | `[142.625,0]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-times:nth-child(9) > div.week-hour:nth-child(3)` | 6 | `[171.767578125,0]` | WeekGrid | artifacts/ui/physician-schedule/1280x720-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-date:nth-child(2)` | 6 | `[115.5,0]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-times:nth-child(9) > div.week-hour:nth-child(2)` | 6 | `[142.625,0]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1) > div.week-times:nth-child(9) > div.week-hour:nth-child(3)` | 6 | `[171.767578125,0]` | WeekGrid | artifacts/ui/hod-schedule/1280x720-default.png |

## panel-width

SPEC CONFLICT · Stacked panels fill parent. Keep 400 in a meeting row.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > aside.desk-panel:nth-child(2)` | 34 | `[728,400]` | SidePanel | artifacts/ui/physician-consultation/1024x768-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > aside.clinical-panel:nth-child(2)` | 14 | `[390,400]` | SidePanel | artifacts/ui/physician-room/390x844-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > div.desk-panel:nth-child(2)` | 4 | `[728,400]` | SidePanel | artifacts/ui/hod-consultation/1024x768-loading.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(4) > aside.desk-panel:nth-child(2)` | 4 | `[728,400]` | SidePanel | artifacts/ui/radiologist-duplicate/1024x768-default.png |

## radius

SPEC CONFLICT · Clinical rail has square edges. Require 8 unless approved.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > aside.clinical-panel:nth-child(2)` | 56 | `[0,8]` | SidePanel | artifacts/ui/physician-room/1440x900-default.png |

## uneven-X

SPEC CONFLICT · Separate multi-track grid wraps from actual spacing drift before changing gaps.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.ph-layout:nth-child(1) > div.ph-body:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-152,0,-152,0,-152,-102,-64,38,-152,0,-152,0,-152,0,-152]` | WeekGrid | artifacts/ui/physician-schedule/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > div.week-scroll:nth-child(2) > div.week-table:nth-child(1)` | 16 | `[-152,0,-152,0,-152,-101,-64,37,-152,0,-152,0,-152,0,-152]` | WeekGrid | artifacts/ui/hod-schedule/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1) > nav.cx-top:nth-child(1)` | 9 | `[27.359375,1057.421875]` | Other content | artifacts/ui/hod-awaiting/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > div.viewer-layout:nth-child(2) > aside.clinical-panel:nth-child(3) > div.note-title:nth-child(2)` | 8 | `[140.296875,8]` | ToolRail | artifacts/ui/radiologist-reading-station/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > header.sketch-studio-bar:nth-child(1)` | 6 | `[16,16,16,549.03125]` | PageHeader | artifacts/ui/radiologist-reading-station/1440x900-default.png |

## backdrop

FALSE POSITIVE · Probe native dialog ::backdrop before attributing zero-sized parent to missing dimmer.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.consult-desk:nth-child(1) > div.consult-desk:nth-child(4)` | 12 | `[0,0,0,0,1440,900]` | Dialog | artifacts/ui/physician-emergency-chair/1440x900-default.png |
| `#consult-panel-participants > div.cx-panel-record:nth-child(1)` | 12 | `[1057,118,367,556,1440,900]` | Dialog | artifacts/ui/hod-invite/1440x900-default.png |
| `#main-content > aside.it-side:nth-child(2) > div.it-actions:nth-child(5)` | 8 | `[1041.328125,724.03125,234.046875,40,1440,900]` | Dialog | artifacts/ui/it-enable/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1)` | 4 | `[280,32,1128,236.1875,1440,900]` | Dialog | artifacts/ui/physician-invitation/1440x900-default.png |
| `#case-detail` | 4 | `[1014.890625,32,393.109375,454,1440,900]` | Dialog | artifacts/ui/hod-reassign/1440x900-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > aside.desk-panel:nth-child(2)` | 4 | `[1008,214,400,780,1440,900]` | Dialog | artifacts/ui/hod-assign-chair/1440x900-default.png |

## layout-shift

REAL DEFECT · Reserve panel and scroll space when opening an overlay.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3)` | 16 | `[32,212,-64,-244]` | SidePanel | artifacts/ui/physician-emergency-chair/1440x900-default.png |
| `#main-content` | 9 | `[0,-19,0,0]` | Shell | artifacts/ui/hod-reassign/1024x768-default.png |
| `#root > div.radiologist-portal:nth-child(1) > aside.rad-nav:nth-child(1)` | 6 | `[0,-394,0,0]` | Sidebar | artifacts/ui/hod-reassign/390x844-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(4)` | 4 | `[32,160,-64,-791.8125]` | SidePanel | artifacts/ui/physician-invitation/1440x900-default.png |
| `#main-content > div.hd-layout:nth-child(1) > div.hd-center:nth-child(1) > header.rad-page-head:nth-child(1)` | 2 | `[0,-19,0,0]` | PageHeader | artifacts/ui/hod-reassign/1024x768-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.desk-grid:nth-child(3) > aside.desk-panel:nth-child(2)` | 2 | `[0,0,0,-48]` | SidePanel | artifacts/ui/hod-assign-chair/1024x768-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.cx-image-area:nth-child(4)` | 1 | `[0,-589,0,0]` | ToolRail | artifacts/ui/hod-secretary/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > aside.clinical-panel:nth-child(2)` | 1 | `[0,-589,0,0]` | SidePanel | artifacts/ui/hod-secretary/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > footer.cx-dock:nth-child(3)` | 1 | `[0,-589,0,0]` | Shell | artifacts/ui/hod-secretary/390x844-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > div.viewer-layout:nth-child(2) > aside.clinical-panel:nth-child(3) > footer.review-dock:nth-child(5)` | 1 | `[0,-57,0,0]` | ToolRail | artifacts/ui/radiologist-sign-off/390x844-default.png |

## grid-width

SPEC CONFLICT · Distinguish intentional spans from unequal tracks.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#consult-panel-vote > div.member-poll-panel:nth-child(1) > div.poll-footer:nth-child(4) > div.poll-meta-row:nth-child(2)` | 12 | `[367,177.5,177.5,177.5,177.5]` | SidePanel | artifacts/ui/hod-decision/1440x900-default.png |
| `#root > div.radiologist-portal:nth-child(1) > div.consultation-workspace:nth-child(1) > div.consultation-layout:nth-child(2) > div.consultation-main-column:nth-child(1) > section.cx-station:nth-child(1) > div.viewer-layout:nth-child(1) > section.viewer:nth-child(3) > div.cx-readings:nth-child(3)` | 10 | `[179,179,179,179,366]` | ToolRail | artifacts/ui/physician-room/390x844-default.png |

## text-clip

FALSE POSITIVE · Check visually hidden accessible labels separately from visible truncation.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > div.workspace:nth-child(1) > header.sketch-studio-bar:nth-child(1) > div.studio-case-heading:nth-child(2) > h1.reading-study-id:nth-child(1) > span.sr-only:nth-child(1)` | 8 | `[202,1]` | PageHeader | artifacts/ui/radiologist-reading-station/1440x900-default.png |
| `#rad-note-dock-slot > div.rad-note-foot:nth-child(1) > button:nth-child(2) > span.sr-only:nth-child(2)` | 8 | `[52,1]` | Shared controls | artifacts/ui/radiologist-reading-station/1440x900-default.png |

## footer

REAL DEFECT · Keep dialog actions inside the viewport with a scrollable body.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > div.consult-desk:nth-child(1) > div.consult-desk:nth-child(4) > dialog.desk-drawer:nth-child(1) > form.cx-request-form:nth-child(2) > div.desk-footer:nth-child(6) > button:nth-child(1)` | 6 | `[734,774,720,704]` | Dialog | artifacts/ui/physician-emergency-chair/1280x720-default.png |
| `#main-content > div.consult-desk:nth-child(1) > div.consult-desk:nth-child(4) > dialog.desk-drawer:nth-child(1) > form.cx-request-form:nth-child(2) > div.desk-footer:nth-child(6) > button.desk-primary:nth-child(2)` | 6 | `[734,774,720,704]` | Dialog | artifacts/ui/physician-emergency-chair/1280x720-default.png |

## scroll-lock

REAL DEFECT · Lock the document during modal interaction.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#main-content > aside.it-side:nth-child(2) > div.it-actions:nth-child(5) > dialog:nth-child(4)` | 8 | `[0]` | Dialog | artifacts/ui/it-enable/1440x900-default.png |

## focus-trap

REAL DEFECT · Cycle Tab and Shift+Tab inside modal.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `BODY.` | 8 | `[2]` | Dialog | artifacts/ui/it-enable/1440x900-default.png |

## alignment-X

REAL DEFECT · Align shared shell edges and validate at each breakpoint.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1)` | 7 | `[-19,1]` | Shell | artifacts/ui/hod-reassign/1024x768-default.png |

## focus-ring

REAL DEFECT · Ensure visible keyboard focus on textarea.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `TEXTAREA.` | 4 | `[186,0]` | Dialog | artifacts/ui/hod-decision/1024x768-default.png |
| `INPUT.` | 3 | `[197,0]` | Dialog | artifacts/ui/radiologist-sign-off/1440x900-default.png |

## focus-return

REAL DEFECT · Restore focus to the invoking control.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `trigger` | 4 | `[0]` | Dialog | artifacts/ui/hod-assign-chair/1440x900-default.png |

## alignment-Y

REAL DEFECT · Align shared shell edges and validate at each breakpoint.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#root > div.radiologist-portal:nth-child(1) > div.cx-page:nth-child(1)` | 4 | `[236.15625,1]` | Shell | artifacts/ui/hod-join/1440x900-default.png |

## container-clip-X

FALSE POSITIVE · Recheck top-layer dialog against viewport instead of parent.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#case-detail > dialog.cx-panel-dialog:nth-child(6)` | 1 | `[19,371,24,366]` | Dialog | artifacts/ui/hod-reassign/390x844-default.png |

## container-clip-Y

FALSE POSITIVE · Top-layer dialog can extend beyond ancestor without clipping.

| Selector or pair | Occurrences | Value | Component | Example |
|---|---|---|---|---|
| `#case-detail > dialog.cx-panel-dialog:nth-child(6)` | 1 | `[200,644,377.9375,819.9375]` | Dialog | artifacts/ui/hod-reassign/390x844-default.png |

## Remaining by route and owner

| Route | Component | Original | Current | PR | Current rules |
|---|---|---|---|---|---|
| radiologist-schedule | WeekGrid | 1132 | 572 | PR1 | target ×273, control ×231, overlap ×67, viewport ×1 |
| hod-schedule | WeekGrid | 321 | 321 | PR1 | overlap ×131, control ×84, covered ×42, uneven-X ×16, scale-X ×16, uneven-Y ×16, scale-Y ×16 |
| physician-schedule | WeekGrid | 300 | 300 | PR1 | overlap ×107, control ×84, covered ×45, uneven-X ×16, scale-X ×16, uneven-Y ×16, scale-Y ×16 |
| radiologist-worklist | TabChips | 297 | 129 | PR1 | control ×112, viewport ×10, target ×7 |
| radiologist-schedule | Sidebar | 286 | 8 | PR1 | viewport ×8 |
| radiologist-home | Sidebar | 278 | 0 | PR1 |  |
| radiologist-worklist | Sidebar | 278 | 0 | PR1 |  |
| radiologist-reports | Sidebar | 278 | 0 | PR1 |  |
| radiologist-consultation | Sidebar | 278 | 0 | PR1 |  |
| physician-home | Sidebar | 233 | 0 | PR1 |  |
| physician-worklist | Sidebar | 233 | 0 | PR1 |  |
| physician-cases | Sidebar | 233 | 0 | PR1 |  |
| physician-consultation | Sidebar | 233 | 0 | PR1 |  |
| physician-schedule | Sidebar | 233 | 0 | PR1 |  |
| hod-home | Sidebar | 233 | 0 | PR1 |  |
| hod-dashboard | Sidebar | 233 | 0 | PR1 |  |
| hod-cases | Sidebar | 233 | 0 | PR1 |  |
| hod-doctors | Sidebar | 233 | 0 | PR1 |  |
| hod-assignment | Sidebar | 233 | 0 | PR1 |  |
| hod-schedule | Sidebar | 233 | 0 | PR1 |  |
| hod-consultation | Sidebar | 233 | 0 | PR1 |  |
| it-home | Sidebar | 233 | 0 | PR1 |  |
| it-ops | Sidebar | 233 | 0 | PR1 |  |
| it-accounts | Sidebar | 233 | 0 | PR1 |  |
| it-models | Sidebar | 233 | 0 | PR1 |  |
| it-quarantine | Sidebar | 233 | 0 | PR1 |  |
| it-audit | Sidebar | 233 | 0 | PR1 |  |
| it-schedule | Sidebar | 233 | 0 | PR1 |  |
| radiologist-reports | TabChips | 146 | 6 | PR1 | viewport ×6 |
| radiologist-reports | SidePanel | 140 | 124 | PR1 | control ×84, overlap ×40 |
| radiologist-reading-station | ToolRail | 130 | 126 | PR1 | control ×72, overlap ×37, target ×7, uneven-X ×4, edge ×4, scale-X ×2 |
| physician-consultation | DataTable | 101 | 85 | PR1 | control ×83, overlap ×2 |
| hod-cases | ToolRail | 100 | 0 | PR1 |  |
| radiologist-sign-off | ToolRail | 94 | 90 | PR1 | control ×72, target ×7, uneven-X ×4, edge ×4, scale-X ×2, layout-shift ×1 |
| hod-consultation | DataTable | 87 | 87 | PR1 | control ×84, overlap ×3 |
| radiologist-consultation | DataTable | 86 | 86 | PR1 | control ×84, overlap ×2 |
| hod-schedule | SidePanel | 84 | 84 | PR1 | control ×84 |
| it-quarantine | SidePanel | 84 | 84 | PR1 | numerals ×84 |
| hod-assignment | Shared controls | 80 | 80 | PR1 | control ×80 |
| radiologist-worklist | Other content | 80 | 80 | PR2 pending | numerals ×80 |
| hod-reassign | Sidebar | 73 | 32 | PR1 | viewport ×31, layout-shift ×1 |
| hod-assign-chair | Sidebar | 72 | 31 | PR1 | viewport ×30, layout-shift ×1 |
| it-enable | Sidebar | 72 | 31 | PR1 | viewport ×28, layout-shift ×3 |
| hod-consultation | SidePanel | 70 | 60 | PR1 | edge ×28, uneven-Y ×16, scale-Y ×16 |
| it-restore | Sidebar | 70 | 29 | PR1 | viewport ×28, layout-shift ×1 |
| radiologist-consultation | SidePanel | 70 | 60 | PR1 | edge ×28, uneven-Y ×16, scale-Y ×16 |
| physician-consultation | SidePanel | 64 | 56 | PR1 | edge ×24, uneven-Y ×16, scale-Y ×16 |
| it-enable | Shell | 56 | 56 | PR1 | viewport ×51, layout-shift ×3, alignment-X ×2 |
| radiologist-sign-off | Dialog | 53 | 53 | PR1 | overlap ×38, token-backgroundColor ×4, numerals ×4, control ×3, focus-ring ×3, target ×1 |
| radiologist-worklist | Shell | 50 | 50 | PR1 | edge ×28, viewport ×21, alignment-X ×1 |
| physician-status | Sidebar | 47 | 6 | PR1 | viewport ×6 |
| physician-result | Sidebar | 41 | 0 | PR1 |  |
| physician-emergency-chair | Sidebar | 41 | 0 | PR1 |  |
| physician-invitation | Sidebar | 41 | 0 | PR1 |  |
| physician-notifications | Sidebar | 41 | 0 | PR1 |  |
| hod-org-chart | Sidebar | 41 | 0 | PR1 |  |
| hod-leave | Sidebar | 41 | 0 | PR1 |  |
| hod-details | Sidebar | 41 | 0 | PR1 |  |
| radiologist-request | Sidebar | 41 | 0 | PR1 |  |
| radiologist-duplicate | Sidebar | 41 | 0 | PR1 |  |
| radiologist-in-person | Sidebar | 41 | 0 | PR1 |  |
| radiologist-sent | Sidebar | 41 | 0 | PR1 |  |
| physician-emergency-chair | Dialog | 34 | 30 | PR1 | control ×12, numerals ×4, scale-X ×4, backdrop ×4, footer ×4, target ×2 |
| radiologist-request | Dialog | 29 | 29 | PR1 | control ×12, numerals ×4, scale-X ×4, backdrop ×4, footer ×4, target ×1 |
| radiologist-in-person | Dialog | 29 | 29 | PR1 | control ×12, numerals ×4, scale-X ×4, backdrop ×4, footer ×4, target ×1 |
| hod-opinions | ToolRail | 25 | 21 | PR1 | target ×11, control ×6, overlap ×3, grid-width ×1 |
| hod-decision | ToolRail | 25 | 21 | PR1 | target ×11, control ×6, overlap ×3, grid-width ×1 |
| physician-consultation | TabChips | 24 | 0 | PR1 |  |
| physician-notifications | SidePanel | 24 | 24 | PR1 | numerals ×12, control ×8, edge ×4 |
| it-enable | PageHeader | 24 | 24 | PR1 | viewport ×24 |
| radiologist-opinions | ToolRail | 24 | 20 | PR1 | target ×11, control ×6, overlap ×3 |
| radiologist-decision | ToolRail | 24 | 20 | PR1 | target ×11, control ×6, overlap ×3 |
| hod-secretary | ToolRail | 23 | 19 | PR1 | target ×11, control ×6, layout-shift ×1, grid-width ×1 |
| hod-assign-chair | SidePanel | 22 | 20 | PR1 | layout-shift ×6, edge ×4, uneven-Y ×4, scale-Y ×4, viewport ×2 |
| hod-invite | ToolRail | 22 | 18 | PR1 | target ×11, control ×6, grid-width ×1 |
| hod-end | ToolRail | 22 | 18 | PR1 | target ×11, control ×6, grid-width ×1 |
| hod-external | ToolRail | 22 | 18 | PR1 | target ×11, control ×6, grid-width ×1 |
| hod-finalize | ToolRail | 22 | 18 | PR1 | target ×11, control ×6, grid-width ×1 |
| it-restore | Shell | 22 | 22 | PR1 | viewport ×19, layout-shift ×2, alignment-X ×1 |
| physician-worklist | Shared controls | 20 | 0 | PR1 |  |
| physician-cases | Shared controls | 20 | 0 | PR1 |  |
| physician-room | ToolRail | 20 | 16 | PR1 | target ×9, control ×6, grid-width ×1 |
| physician-invitation | SidePanel | 20 | 20 | PR1 | numerals ×8, layout-shift ×4, edge ×4, control ×4 |
| physician-notifications | TabChips | 20 | 16 | PR1 | overlap ×16 |
| hod-home | Other content | 20 | 20 | PR2 pending | uneven-Y ×20 |
| hod-dashboard | Other content | 20 | 20 | PR2 pending | uneven-Y ×20 |
| hod-cases | Other content | 20 | 20 | PR2 pending | uneven-Y ×20 |
| hod-doctors | Other content | 20 | 20 | PR2 pending | uneven-Y ×20 |
| hod-assignment | Other content | 20 | 20 | PR2 pending | uneven-Y ×20 |
| hod-room | ToolRail | 20 | 16 | PR1 | target ×9, control ×6, grid-width ×1 |
| hod-reassign | ToolRail | 20 | 0 | PR1 |  |
| hod-assign-chair | Dialog | 20 | 20 | PR1 | control ×6, uneven-Y ×4, backdrop ×4, focus-return ×4, target ×2 |
| hod-people | ToolRail | 20 | 16 | PR1 | target ×9, control ×6, grid-width ×1 |
| it-ops | Other content | 20 | 20 | PR2 pending | uneven-Y ×20 |
| hod-join | Other content | 19 | 19 | PR2 pending | scale-Y ×7, scale-X ×5, uneven-Y ×4, uneven-X ×3 |
| radiologist-room | ToolRail | 19 | 15 | PR1 | target ×9, control ×6 |
| radiologist-people | ToolRail | 19 | 15 | PR1 | target ×9, control ×6 |
| physician-emergency-chair | SidePanel | 18 | 16 | PR1 | layout-shift ×4, edge ×4, uneven-Y ×4, scale-Y ×4 |
| hod-reassign | Dialog | 18 | 18 | PR1 | numerals ×4, uneven-Y ×4, scale-Y ×4, backdrop ×4, container-clip-X ×1, container-clip-Y ×1 |
| hod-join | Shared controls | 18 | 18 | PR1 | control ×16, scale-X ×2 |
| hod-opinions | SidePanel | 18 | 17 | PR1 | uneven-Y ×8, radius ×4, scale-Y ×4, target ×1 |
| radiologist-request | SidePanel | 18 | 16 | PR1 | layout-shift ×4, edge ×4, uneven-Y ×4, scale-Y ×4 |
| radiologist-opinions | SidePanel | 18 | 17 | PR1 | uneven-Y ×8, radius ×4, scale-Y ×4, target ×1 |
| radiologist-in-person | SidePanel | 18 | 16 | PR1 | layout-shift ×4, edge ×4, uneven-Y ×4, scale-Y ×4 |
| it-restore | PageHeader | 17 | 17 | PR1 | viewport ×17 |
| physician-room | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-doctors | DataTable | 16 | 0 | PR1 |  |
| hod-doctors | SidePanel | 16 | 0 | PR1 |  |
| hod-room | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-people | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-invite | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-end | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-opinions | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-decision | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-external | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-secretary | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-finalize | Shared controls | 16 | 16 | PR1 | control ×16 |
| hod-finalize | Dialog | 16 | 16 | PR1 | scale-Y ×8, token-backgroundColor ×4, uneven-Y ×4 |
| radiologist-worklist | DataTable | 16 | 0 | PR1 |  |
| radiologist-room | Shared controls | 16 | 16 | PR1 | control ×16 |
| radiologist-opinions | Shared controls | 16 | 16 | PR1 | control ×16 |
| radiologist-decision | Shared controls | 16 | 16 | PR1 | control ×16 |
| radiologist-people | Shared controls | 16 | 16 | PR1 | control ×16 |
| it-home | Shared controls | 15 | 15 | PR1 | control ×15 |
| radiologist-reading-station | PageHeader | 15 | 15 | PR1 | numerals ×4, text-clip ×4, uneven-X ×3, scale-X ×3, target ×1 |
| radiologist-sign-off | PageHeader | 15 | 15 | PR1 | numerals ×4, text-clip ×4, uneven-X ×3, scale-X ×3, target ×1 |
| hod-details | SidePanel | 14 | 12 | PR1 | edge ×4, uneven-Y ×4, scale-Y ×4 |
| hod-secretary | SidePanel | 14 | 13 | PR1 | radius ×4, uneven-Y ×4, scale-Y ×4, layout-shift ×1 |
| radiologist-duplicate | SidePanel | 14 | 12 | PR1 | edge ×4, uneven-Y ×4, scale-Y ×4 |
| radiologist-sent | SidePanel | 14 | 12 | PR1 | edge ×4, uneven-Y ×4, scale-Y ×4 |
| hod-people | SidePanel | 13 | 12 | PR1 | radius ×4, uneven-Y ×4, scale-Y ×4 |
| hod-invite | SidePanel | 13 | 12 | PR1 | radius ×4, uneven-Y ×4, scale-Y ×4 |
| hod-assign-chair | TabChips | 13 | 13 | PR1 | viewport ×13 |
| hod-external | SidePanel | 13 | 12 | PR1 | radius ×4, uneven-Y ×4, scale-Y ×4 |
| radiologist-people | SidePanel | 13 | 12 | PR1 | radius ×4, uneven-Y ×4, scale-Y ×4 |
| hod-awaiting | PageHeader | 12 | 12 | PR1 | control ×8, scale-X ×2, target ×2 |
| hod-awaiting | Shared controls | 12 | 12 | PR1 | control ×8, scale-X ×2, target ×2 |
| hod-awaiting | SidePanel | 12 | 12 | PR1 | scale-Y ×8, uneven-Y ×4 |
| hod-minutes | SidePanel | 12 | 12 | PR1 | scale-Y ×8, uneven-Y ×4 |
| hod-decision | TabChips | 12 | 8 | PR1 | scale-X ×4, overlap ×4 |
| hod-decision | SidePanel | 12 | 11 | PR1 | radius ×4, grid-width ×4, overlap ×2, target ×1 |
| it-enable | Dialog | 12 | 12 | PR1 | scroll-lock ×4, backdrop ×4, focus-trap ×4 |
| it-restore | Dialog | 12 | 12 | PR1 | scroll-lock ×4, backdrop ×4, focus-trap ×4 |
| radiologist-decision | TabChips | 12 | 8 | PR1 | scale-X ×4, overlap ×4 |
| hod-reassign | Shell | 11 | 11 | PR1 | viewport ×8, layout-shift ×2, alignment-X ×1 |
| hod-finalize | SidePanel | 10 | 9 | PR1 | radius ×4, grid-width ×4, target ×1 |
| physician-cases | DataTable | 9 | 9 | PR1 | overlap ×9 |
| physician-room | SidePanel | 9 | 8 | PR1 | radius ×4, control ×4 |
| hod-room | SidePanel | 9 | 8 | PR1 | radius ×4, control ×4 |
| hod-end | SidePanel | 9 | 8 | PR1 | radius ×4, control ×4 |
| it-enable | SidePanel | 9 | 9 | PR1 | viewport ×9 |
| radiologist-schedule | Shell | 9 | 9 | PR1 | viewport ×8, alignment-X ×1 |
| radiologist-room | SidePanel | 9 | 8 | PR1 | radius ×4, control ×4 |
| radiologist-decision | SidePanel | 9 | 8 | PR1 | radius ×4, grid-width ×4 |
| physician-room | TabChips | 8 | 4 | PR1 | overlap ×4 |
| physician-emergency-chair | DataTable | 8 | 4 | PR1 | control ×4 |
| physician-invitation | Dialog | 8 | 8 | PR1 | uneven-Y ×4, backdrop ×4 |
| hod-org-chart | Shared controls | 8 | 4 | PR1 | control ×4 |
| hod-room | TabChips | 8 | 4 | PR1 | overlap ×4 |
| hod-people | TabChips | 8 | 4 | PR1 | overlap ×4 |
| hod-awaiting | Other content | 8 | 8 | PR2 pending | scale-X ×4, uneven-X ×3, scale-Y ×1 |
| hod-minutes | Other content | 8 | 8 | PR2 pending | scale-X ×4, uneven-X ×3, scale-Y ×1 |
| hod-opinions | TabChips | 8 | 4 | PR1 | overlap ×4 |
| hod-finalize | TabChips | 8 | 4 | PR1 | scale-X ×4 |
| radiologist-worklist | PageHeader | 8 | 8 | PR1 | viewport ×8 |
| radiologist-room | TabChips | 8 | 4 | PR1 | overlap ×4 |
| radiologist-opinions | TabChips | 8 | 4 | PR1 | overlap ×4 |
| radiologist-people | TabChips | 8 | 4 | PR1 | overlap ×4 |
| hod-invite | Dialog | 7 | 7 | PR1 | backdrop ×4, control ×3 |
| hod-assign-chair | PageHeader | 7 | 7 | PR1 | viewport ×7 |
| radiologist-reading-station | Shared controls | 7 | 7 | PR1 | text-clip ×4, control ×3 |
| radiologist-reports | PageHeader | 7 | 7 | PR1 | viewport ×7 |
| radiologist-sign-off | Shared controls | 7 | 7 | PR1 | text-clip ×4, control ×3 |
| hod-reassign | PageHeader | 6 | 6 | PR1 | viewport ×4, layout-shift ×2 |
| hod-assign-chair | Shell | 6 | 6 | PR1 | viewport ×4, layout-shift ×2 |
| hod-minutes | PageHeader | 5 | 5 | PR1 | control ×4, target ×1 |
| hod-minutes | Shared controls | 5 | 5 | PR1 | control ×4, target ×1 |
| hod-secretary | Shell | 5 | 5 | PR1 | edge ×4, layout-shift ×1 |
| physician-result | SidePanel | 4 | 0 | PR1 |  |
| physician-room | Shell | 4 | 4 | PR1 | edge ×4 |
| physician-emergency-chair | TabChips | 4 | 0 | PR1 |  |
| physician-invitation | TabChips | 4 | 0 | PR1 |  |
| hod-org-chart | Other content | 4 | 0 | PR2 pending |  |
| hod-leave | Other content | 4 | 4 | PR2 pending | uneven-Y ×4 |
| hod-room | Shell | 4 | 4 | PR1 | edge ×4 |
| hod-reassign | Other content | 4 | 4 | PR2 pending | uneven-Y ×4 |
| hod-assign-chair | DataTable | 4 | 4 | PR1 | control ×4 |
| hod-people | Shell | 4 | 4 | PR1 | edge ×4 |
| hod-invite | Shell | 4 | 4 | PR1 | edge ×4 |
| hod-invite | TabChips | 4 | 0 | PR1 |  |
| hod-end | Shell | 4 | 4 | PR1 | edge ×4 |
| hod-end | TabChips | 4 | 0 | PR1 |  |
| hod-details | DataTable | 4 | 4 | PR1 | control ×4 |
| hod-join | Shell | 4 | 4 | PR1 | alignment-Y ×4 |
| hod-opinions | Shell | 4 | 4 | PR1 | edge ×4 |
| hod-decision | Shell | 4 | 4 | PR1 | edge ×4 |
| hod-external | Shell | 4 | 4 | PR1 | edge ×4 |
| hod-external | TabChips | 4 | 0 | PR1 |  |
| hod-external | Dialog | 4 | 4 | PR1 | backdrop ×4 |
| hod-secretary | TabChips | 4 | 0 | PR1 |  |
| hod-secretary | Dialog | 4 | 4 | PR1 | backdrop ×4 |
| hod-finalize | Shell | 4 | 4 | PR1 | edge ×4 |
| it-restore | SidePanel | 4 | 4 | PR1 | numerals ×4 |
| radiologist-reports | Shell | 4 | 4 | PR1 | viewport ×3, alignment-X ×1 |
| radiologist-room | Shell | 4 | 4 | PR1 | edge ×4 |
| radiologist-request | DataTable | 4 | 4 | PR1 | control ×4 |
| radiologist-opinions | Shell | 4 | 4 | PR1 | edge ×4 |
| radiologist-decision | Shell | 4 | 4 | PR1 | edge ×4 |
| radiologist-duplicate | DataTable | 4 | 4 | PR1 | control ×4 |
| radiologist-in-person | DataTable | 4 | 4 | PR1 | control ×4 |
| radiologist-sent | DataTable | 4 | 4 | PR1 | control ×4 |
| radiologist-people | Shell | 4 | 4 | PR1 | edge ×4 |
| physician-room | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-room | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-people | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-invite | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-end | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-opinions | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-decision | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-external | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-secretary | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| hod-finalize | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| radiologist-worklist | Shared controls | 3 | 3 | PR1 | target ×2, viewport ×1 |
| radiologist-room | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| radiologist-opinions | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| radiologist-decision | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| radiologist-people | Other content | 3 | 3 | PR2 pending | scale-X ×3 |
| physician-status | Shell | 2 | 2 | PR1 | viewport ×2 |
| hod-decision | Dialog | 2 | 2 | PR1 | focus-ring ×2 |
| it-ops | DataTable | 2 | 2 | PR1 | overlap ×2 |
| radiologist-decision | Dialog | 2 | 2 | PR1 | focus-ring ×2 |
| physician-result | PageHeader | 1 | 1 | PR1 | uneven-Y ×1 |
| hod-dashboard | Shared controls | 1 | 1 | PR1 | target ×1 |
| hod-leave | ToolRail | 1 | 1 | PR1 | uneven-Y ×1 |
| hod-assign-chair | ToolRail | 1 | 1 | PR1 | viewport ×1 |
| hod-join | SidePanel | 1 | 1 | PR1 | target ×1 |

## Control measurements

Height, radius and border in px. Includes all deviating component signatures.

| Component suffix | Measured | Original | Current |
|---|---|---|---|
| div.rad-shift > button.rad-primary | 40,999,1 | 336 | 0 |
| div.week-day > button.week-entry | 76,6,1 | 252 | 252 |
| td > button | 66,6,1 | 183 | 183 |
| div.week-table > button.week-date | 41.1875,6,1 | 147 | 147 |
| section.rad-card > button.hd-choice | 66.78125,0,0 | 99 | 99 |
| div.rad-edit-tools > button | 40,6,1 | 84 | 84 |
| div.rad-tabs > button | 45.5,6,1 | 84 | 84 |
| li > button | 57,6,1 | 84 | 84 |
| td > button | 62.25,6,1 | 80 | 80 |
| section.rad-card > button.hd-choice | 86.375,0,0 | 45 | 45 |
| #consult-tab-discussion | 40,0,0 | 42 | 42 |
| #consult-tab-notes | 40,0,0 | 42 | 42 |
| #consult-tab-vote | 40,0,0 | 42 | 42 |
| #consult-tab-participants | 40,0,0 | 42 | 42 |
| div.rad-note-line > button.rad-note-line-value | 45,3,0 | 32 | 32 |
| div.rad-tabs > button.active | 45.5,6,1 | 28 | 28 |
| div.rad-note-line > button.rad-note-line-value | 26.5,3,0 | 24 | 24 |
| div.rad-note-line > button.rad-note-line-value | 46,3,0 | 24 | 24 |
| section.rad-card > button.hd-choice | 51.1875,0,0 | 20 | 20 |
| label > select | 44,6,1 | 18 | 18 |
| label > input | 44,6,1 | 18 | 18 |
| form > button.secondary-button | 44,8,1 | 16 | 16 |
| div.it-row > button | 55.6875,6,1 | 15 | 15 |
| #consult-tab-discussion | 44,0,0 | 14 | 14 |
| #consult-tab-notes | 44,0,0 | 14 | 14 |
| #consult-tab-vote | 44,0,0 | 14 | 14 |
| #consult-tab-participants | 44,0,0 | 14 | 14 |
| div.rad-note-line > button.rad-note-line-value | 63.5,3,0 | 10 | 10 |
| td > button | 86,6,1 | 8 | 8 |
| div.note-title > button.note-collapse | 28,6,1 | 8 | 8 |
| div.rad-note-lines > button.rad-add-finding | 28,6,0 | 8 | 8 |
| div.rad-note-box > button.rad-add-finding | 28,6,0 | 8 | 8 |
| section.station-recommendation > button.rad-add-finding | 28,6,0 | 8 | 8 |
| div.review-dock-actions > button.primary-button | 44,6,0 | 8 | 8 |
| div.desk-list > button.desk-row | 108.1875,8,1 | 6 | 6 |
| div.cx-buttons > button.secondary-button | 38.375,8,1 | 6 | 6 |
| footer.cx-buttons > button.secondary-button | 38.375,8,1 | 6 | 6 |
| div.rad-note-foot > button | 44,6,1 | 6 | 6 |
| div.rad-note-line > button.rad-note-line-value | 82,3,0 | 6 | 6 |
| div.rad-note-line > button.rad-note-line-value | 65,3,0 | 6 | 6 |
| td > button | 42.25,6,1 | 4 | 4 |
| div > button | 54.375,6,1 | 4 | 4 |
| section > button | 56,6,1 | 4 | 4 |
| div.cx-buttons > button.secondary-button | 43.1875,8,1 | 4 | 4 |
| div.cx-buttons > button.secondary-button | 38.390625,8,1 | 4 | 4 |
| td > button | 82.25,6,1 | 3 | 3 |
| div.desk-assign-actions > button | 44,6,1 | 3 | 3 |
| div.desk-assign-actions > button.desk-primary | 44,6,1 | 3 | 3 |
| div.cx-panel-fields > input | 44,6,1 | 3 | 3 |
| footer.cx-buttons > button.secondary-button | 43.1875,8,1 | 3 | 3 |
| footer.cx-buttons > button.secondary-button | 38.390625,8,1 | 3 | 3 |
| div.cx-buttons > button.primary-button | 38.375,8,1 | 3 | 3 |
| dd > button.ghost-button | 21,8,0 | 3 | 3 |
| div.modal > button.modal-close | 44,6,1 | 3 | 3 |
| div.desk-list > button.desk-row | 177.78125,8,1 | 2 | 2 |
| div.cx-buttons > button.primary-button | 43.1875,8,1 | 2 | 2 |
| div.cx-buttons > button.primary-button | 38.390625,8,1 | 2 | 2 |
| div.cx-buttons > button.secondary-button | 44,8,1 | 2 | 2 |
| div.rad-note-line > button.rad-note-line-value | 27,3,0 | 2 | 2 |
| dd > button.ghost-button | 44,8,0 | 1 | 1 |
| div.cx-buttons > button.primary-button | 44,8,1 | 1 | 1 |
| td > button | 46,6,1 | 1 | 1 |
