# System evaluation on 19 December 2026

Windows working tree based on b79eaa4, including local changes. The commit alone does not reproduce the working tree. Run from the repository root. Use the isolated runner described in tests/README.md. No hospital service is required.

## Reproduction

```powershell
node --experimental-strip-types --test tests/frontend/*.test.mjs
.venv/Scripts/python.exe tests/run_isolated.py pytest
.venv/Scripts/python.exe tests/run_isolated.py spec
.venv/Scripts/python.exe tests/run_isolated.py consultation-desk report-slices
.venv/Scripts/python.exe tests/run_isolated.py report-worker
npm install --prefix .cache/report-lh lighthouse@12.8.2 --ignore-scripts --no-audit --no-fund
Push-Location apps/web
npm run typecheck
npm run build
Pop-Location
.venv/Scripts/python.exe tests/run_isolated.py report-performance
```

The last command overwrites performance.json. The slice runner overwrites slices.json. Archive prior measurements before repeating. Runner output was captured separately in the logs below. Node 22.16.0 requires the type stripping flag for these TypeScript imports.

## Evidence index

| Observation | Evidence | Boundary |
|---|---|---|
| 27 frontend checks | [Node](node-run.txt) | Client logic |
| 77 Python checks | [pytest](pytest-run.txt) | Temporary PostgreSQL cluster, three warnings |
| 6 specifications | [Playwright](spec-run.txt) | Five API, one UI |
| Consultation and slice controls | [Browser](browser-run.txt), [samples](slices.json) | Intercepted services, synthetic images, Chrome with reduced motion |
| Worker | [CPU](worker-run.txt) | One task, temporary tables and rollback |
| Entry page and authenticated worklist | [Measurements](performance.json) | Vite preview, FastAPI loopback and a disposable database |

The worker requires the local engineering checkpoint .cache/uda-inference-smoke/scientific_smoke_best.pt, ISLES-2022 case 0004 under src/data/ISLES-2022, and the AI dependencies in .venv. It uses the trigger from migration 014 and the quarantine table. Early fixture runs omitted those objects and could not verify registration. The log retains the corrected run. A temporary table copy does not reproduce every production constraint.

## Data dictionary

- load[].times contains pairs of HTTP status and elapsed milliseconds including the response body. A zero indicates a transport error. The first six bursts have 1, 5, 10, 20, 30 and 50 concurrent streams. The seventh returns to one stream. Each uses the same seeded identity. There is no sustained traffic or patient intake.
- pages[].resources contains pathname, start time, duration and transfer size in bytes from Resource Timing. Index i equals zero for first navigation and one for repeat navigation. The main document is excluded.
- lh contains all ten Lighthouse audits, with category scores from zero to one, timings in milliseconds and unitless CLS. All preset medians include the first run.
- slices.json contains the previous label, new label and elapsed milliseconds. The endpoint is a browser frame following the changed label. Median averages the middle pair and p95 uses sorted item 48 of 50.
- The worker reports immediate claim time and elapsed time from first claim completion through the duplicate-claim guard and processing. It excludes model loading, scheduled polling, transfer and browser retrieval.

The previous standalone retry defect remains tracked in [BUG-P1](../../../tests/reports/bug-backlog/BUG-P1-consultation-retry.md). No clinical user study was conducted.
 
## Additional authenticated and trained-model runs

Run these from the root using the same Python, PostgreSQL, Chrome, frontend dependencies and Lighthouse setup described above. The workspace runner builds a separate production bundle with the same-origin API in its temporary directory. No external account or deployment is needed.

```powershell
.venv/Scripts/python.exe tests/run_isolated.py report-users
.venv/Scripts/python.exe tests/run_isolated.py report-checkpoint
.venv/Scripts/python.exe tests/run_isolated.py report-workspaces
node tests/e2e/render-audit-evidence.cjs
node notes/report/scripts/check-integrated.mjs
```

- [Ten readers](ten-users.json) stores account name, request start offset in ms, elapsed ms, status and bytes for each attempt. The 250 ms pause starts after response consumption. All readers use one seeded list.
- [Trained workflow](trained-e2e.json) stores seconds per stage, checkpoint SHA-256, foreground count and compressed bytes for each public case. The input files under src/data/ISLES-2022 and the trained checkpoint under notes/report/model must be present. The fixture registers storage keys after API intake and obtains the artifact URL from the database. HTTP retrieval uses a separate authenticated radiologist. Local files, immediate worker claims and sequential processing exclude real scanner transfer, queue contention and browser rendering.
- The repeat run saves [metrics and failed checks](lighthouse/repeat.json) and one screen per workspace. Lighthouse writes its HTML reports to `.cache/lh-html/` at the repository root. The rendering command captures the snapshot headers and timespan metrics from these local reports and renders both worklist SVGs as PNGs. Run both commands in order. The [figure index](evidence-guide.md#figures-embedded-in-chapters-6-and-7) links each capture.
- [Workspace audits](workspace-audits.json) contains the accepted Lighthouse timespans and snapshots. Each transition has one observation. Initial attempts using a fixed API port failed to authenticate and were excluded. An intermediate partial run in workspaces.json omitted radiology pages and is excluded. Failed audit IDs are retained for follow-up.
- [Worklist figure](../assets/worklist-performance.svg) depicts only the initial seven bursts. Regenerate with node notes/report/scripts/plot-worklist.mjs.
 
## Daily case volume and browser endpoint

Run from the repository root on Windows with the same packages as the trained model experiment. The two runners create separate temporary clusters. Start the browser run after the workload has finished. Preserve existing JSON and screenshots before repeating these commands.

```powershell
.venv/Scripts/python.exe -u tests/run_isolated.py report-day
.venv/Scripts/python.exe -u tests/run_isolated.py report-station
```

The first command processes public studies 0001 through 0050 with the trained checkpoint. The next intake follows verification of the previous download. Ten reader accounts poll the growing worklist at one second after each response. The IT identity dispatches jobs, and reader 1 also retrieves masks. [Study intervals](day.json) are in seconds from the common monotonic origin. The [request log](day-reads.json) stores reader number, start offset, elapsed seconds, HTTP status and study count per response. A zero status denotes a transport failure. Intake to publication is total minus download. The timing does not cover a literal 24-hour observation window. The prior interrupted campaign was excluded in full.

The second command uses a loopback HTTP file archive with three public NIfTI volumes per case. This is a file PACS simulator. DICOM transport is tested separately by TC-12. Source bytes are checked before registration and all following requests use the test API. A fresh Chrome page signs in and selects the exact worklist accession. The timer includes the independent verification download, login and Jump to lesion action. It excludes starting the browser process and saving the screenshot. See [display measurements](station.json) and QA-MRI-0001.png through QA-MRI-0005.png. The panel log records grayscale pixel and level counts plus pixels satisfying green minus red and blue minus red above 18 with green above 45. This establishes visible overlay signal on the selected slice. The test does not verify the shape against manual labels or measure all slices.
