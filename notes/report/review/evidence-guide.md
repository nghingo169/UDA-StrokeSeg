# Evidence guide for Chapters 5–8

The [compiled report](../main.pdf) distinguishes the proposed hospital workflow from observations made on a disposable local deployment. The [reproduction guide](evaluation-20261219.md) gives the runner commands, test inputs and timing boundaries.

## Chapter 5. Design decisions

The [diagram index](diagram-index.md) maps each diagram to its figure number, printed page and source section.

| Question | Design evidence | Verification |
|---|---|---|
| Who can act on a study? | [Use cases](../sections/05-analysis-design/01-analysis/02-use-case-modeling.tex) and [role screens](../sections/05-analysis-design/03-design/08-ui-ux-design.tex) | [Access and role tests](spec-run.txt) |
| Which image belongs to a release? | [Relational design and Table 26](../sections/05-analysis-design/03-design/05-database-design.tex) | [Revision test](../../../tests/e2e/radiologist_hitl_flow.spec.ts) and [release assertions](../../../tests/backend/test_signed_report_release.py) |
| How does an image reach the viewer? | [System architecture](../sections/05-analysis-design/03-design/01-system-architecture.tex) and [test design](../sections/05-analysis-design/03-design/09-test-case-design.tex) | [Archive simulator](../../../tests/e2e/report_station.py) and [display assertions](../../../tests/e2e/report-display.cjs) |

The role screens use illustrative data. They describe the proposed interaction. The following captures come from the automated display run.

## Chapter 6. Verification

| Runner | Recorded result | Primary log |
|---|---|---|
| Node | 27 passed | [Frontend](node-run.txt) |
| pytest | 77 passed, three warnings | [Backend and integration](pytest-run.txt) |
| Playwright | Six passed, comprising five API checks and one UI check | [Workflow specifications](spec-run.txt) |
| Additional browser scenarios | Consultation desk and synthetic slice feedback | [Browser](browser-run.txt) |

The [consultation password retry defect](../../../tests/reports/bug-backlog/BUG-P1-consultation-retry.md) concerns a separate scenario. The passing suites do not establish closure of that defect.

## Chapter 7. Measurements

| Component | Primary observations | Visual evidence |
|---|---|---|
| Frontend | [Public entry page](performance.json), [authenticated Lighthouse runs](workspace-audits.json), [slice labels](slices.json), [mask benchmark](mask-benchmark.json) | [Six workspace measurements](../assets/workspace-audits.svg) |
| Backend | [Read-only workload](ten-users.json), [trained baseline](trained-e2e.json), [50 processing intervals](day.json) | [Read-only bursts](../assets/worklist-performance.svg), [trained baseline](../assets/trained-checkpoint.svg) |
| Integrated workflow | [Transfer, display times, slice and pixel counts](station.json) | Five original image panels below |

The ten-reader baseline and combined processing run use different pacing. The latter reports study outcomes only. A completed mask download does not validate the service level of unrelated requests. The representative screenshots establish visible content on one slice per case. They cannot determine diagnostic correctness.

### ISLES-2022 study 0001

![DWI, ADC and FLAIR with the predicted lesion contour](QA-MRI-0001.png)

### ISLES-2022 study 0002

![DWI, ADC and FLAIR with the predicted lesion contour](QA-MRI-0002.png)

### ISLES-2022 study 0003

![DWI, ADC and FLAIR with the predicted lesion contour](QA-MRI-0003.png)

### ISLES-2022 study 0004

![DWI, ADC and FLAIR with the predicted lesion contour](QA-MRI-0004.png)

### ISLES-2022 study 0005

![DWI, ADC and FLAIR with the predicted lesion contour](QA-MRI-0005.png)

## Chapter 8. Acceptance and delivery

[Research conclusions](../sections/08-conclusion/01-achievements.tex) distinguish measured outcomes from the [clinical validation and integration plan](../sections/08-conclusion/02-acceptance-criteria.tex). The [Gantt chart and handover criteria](../sections/08-conclusion/03-capstone-plan-15w.tex) identify owners and milestones. Completion still requires representative users, sustained operation, independent restoration and export verification. A schedule is planning evidence only.

## Figures embedded in Chapters 6 and 7

Chapter 6 pairs each destination with its Lighthouse snapshot. Chapter 7 uses the [selected run](workspace-audits.json) for both the table and the [workspace chart](lighthouse/workspace-audits.png). This complete run had lower TBT for all six destinations. The [separate capture](lighthouse/repeat.json) confirmed the same scores. Its timespans are archived outside the report.

| Workspace | Chapter 6 | Archived capture |
|---|---|---|
| Radiologist home | [Screen](lighthouse/radiologist-home-workspace.png) and [snapshot](lighthouse/radiologist-home-snapshot.png) | [Timespan](lighthouse/radiologist-home-timespan.png) |
| Worklist | [Screen](lighthouse/worklist-workspace.png) and [snapshot](lighthouse/worklist-snapshot.png) | [Timespan](lighthouse/worklist-timespan.png) |
| Reading station | [Screen](lighthouse/reading-station-workspace.png) and [snapshot](lighthouse/reading-station-snapshot.png) | [Timespan](lighthouse/reading-station-timespan.png) |
| Physician | [Screen](lighthouse/physician-workspace.png) and [snapshot](lighthouse/physician-snapshot.png) | [Timespan](lighthouse/physician-timespan.png) |
| HoD | [Screen](lighthouse/hod-workspace.png) and [snapshot](lighthouse/hod-snapshot.png) | [Timespan](lighthouse/hod-timespan.png) |
| IT | [Screen](lighthouse/it-workspace.png) and [snapshot](lighthouse/it-snapshot.png) | [Timespan](lighthouse/it-timespan.png) |

Chapter 7 also pairs the [short bursts](lighthouse/worklist-performance.png) with [ten paced readers](lighthouse/ten-readers.png). Both charts describe reads against a seeded list. The 50-study experiment has its own processing figure.
