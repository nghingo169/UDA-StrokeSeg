# UI verification

Run `npm run ui:pr` once from the root for a full PR check. Preflight runs
first. Typecheck, build and synthetic tests run together, followed by role
checks. A failure in these prerequisites stops the capture phase. The full
check and standalone ratchet each render the entire matrix. They run in
parallel with at least eight logical CPUs and 6 GiB free memory. Set
`UI_PR_SERIAL=1` to serialize the two capture runs. The final review status
uses the new manifest. Any failed step keeps the command unsuccessful.
After recording observations for unchanged PNGs, use `npm run ui:review-status`
to recount reviews without recapturing. This does not clear other failures.

Use Node 22.18+ with npm ci at the repository root, tests/e2e and scripts/ui-tools. Local Playwright and the Windows UI job use installed Chrome for matching font rasterization. CI also installs Chromium for standalone tests. Vite binds to loopback and serves the role portals against the intercepted sketch-service API. No clinical database is needed. Clocks use 26 December 2026 and the Asia/Ho_Chi_Minh zone. Capture waits for fonts with reduced motion.

## Step 5 contracts

For the approved PR2 baseline update in Windows PowerShell, use
`npm.cmd --% run ui:ratchet -- --update` on one line. The command echoed by
npm must end in `scripts/ui-ratchet.ts --update`. A comparison prints totals
even when no file was written. Record the digest from `Baseline updated` only
after a successful run. Use the ordinary `npm run ui:ratchet` for subsequent
comparisons.

Windows and CI preflight require both inherited values to equal `1` before any
browser or server starts. Set them in the parent launcher before PowerShell starts.

`npm run ui:check` checks the shared primitives on the real HoD cases route
using the same 28 screenshots and geometry reports as the audit. Run
`npm run ui:primitives` to replay that check offline against the latest full
manifest. Each entry in `artifacts/ui/primitives.json` identifies the image,
round, hash, measured row count and failures. An old capture cannot verify a
fixture change. Retake it with the full check before sign-off.

The harness checks navigation, heading, filters, search, table, status chips,
detail rail and loading, empty and retry states. The one-row job isolates
the active case from signed history. Default and many still include both
sources. Keep the visual review, audit, parity and independent ratchet gates.

- Measure the painted control and its interactive area separately. Desktop controls have a 40px visual minimum, 6px radius and 1px border. At 390px and on coarse pointers the minimum height is 44px. Targets must reach 44px on both axes. Space neighbours before extending a hit area. Verify interaction and run the overlap check after expansion.
- Check selected and active styles against declarations in apps/web/src/styles/design-tokens.css. Matching a computed color alone is insufficient. Sidebar navigation is 6px, the context card and panels are 8px, only the sidebar Review action has 999px radius.
- Use 360px for side, 392px for detail and 400px for meeting, consultation desk and expanded reading station clinical panels. Keep the desktop sidebar at 248px. At widths up to 1024px verify the modal navigation drawer, keyboard containment, Escape, focus restoration and right-edge cues in local scroll regions.
- Verify visible intersections after scroll clipping. Hidden or clipped vertical content unreachable through normal scrolling is an unreachable-y error. Do not dismiss other viewport findings without evidence.
- Run node --experimental-strip-types scripts/ui-shell-test.ts and scripts/ui-step5-test.ts with the latter taking one case label per run (hit2, scroll or states). The states check clicks Retry and checks for API activity. STU-2026-0042 uses synthetic NIfTI DWI, ADC and FLAIR from tests/e2e/ui-series.cjs through the local mock only. Never use these geometric volumes for clinical interpretation.
- Keep the baseline immutable. Run npm run ui:check and npm run ui:ratchet separately. Standalone ratchet captures live under artifacts/ui/ratchet to keep the primary review hashes intact. See [Step 5](ui-step5.md) for results.

## Offline verification

Set `POWERSHELL_TELEMETRY_OPTOUT=1` and `DO_NOT_TRACK=1` in the parent environment **before** starting PowerShell. The first variable is the PowerShell startup setting. The second is advisory. A running shell cannot opt out retroactively. The example env file is documentation only. The workflow and new Windows VS Code integrated terminals supply these variables. External launchers including the agent host need their own inherited settings.

After installing dependencies and Chromium, run `npm run ui:preflight`. The Windows check requires the inherited PowerShell opt-out. Negative tests use in-memory doubles. A browser checks a loopback server and a mocked fixture. Every browser using the shared launcher records Playwright request types, origins and decisions in `artifacts/ui/network/*.jsonl`. A non-loopback HTTP or WebSocket attempt fails the process even when intercepted. Register `protectMocks(page)` after page-level mocks and before navigation. Service workers are blocked and local sockets are mocked. The sketch reader uses local files. The guard covers browser requests observed by Playwright, not OS services, parent shells, arbitrary Node clients or browser background processes.

## Commands

- `npm run ui:test` runs the synthetic geometry, modal layering, raster output and ratchet tests.
- `npm run ui:login` compares the decoded login-card pixels, including the hovered HRM action, with the four original PNGs in tests/ui/login. Compare on the same browser, OS and font rasterizer. Never update references to hide differences.
- `npm run ui:roles` verifies Home and schedule navigation, IT isolation, requester/member restrictions and chair-only meeting actions in the seeded sessions.
- `npm run ui:audit` writes the standalone audit and per-capture reports under artifacts/ui/audit. Each TSV gives selector, rule, measured numbers and severity. JSON adds rectangles, axes, gap lists and tab stops.
- `npm run ui:shots` writes artifacts/ui/<route>/<width>x<height>-<state>.png, contact/<route>.png, and manifest.json. Use UI_ROUTE, UI_STATE or UI_WIDTH for local investigation only. Rebuild the full manifest before submission.
- `npm run ui:review-status` verifies manifest hashes against each current PNG and docs/ui-review-log.md. Open the route contact sheet first, then its original 1440×900 screenshot and other widths and states. Enter the date, full relative path, SHA-256 and a specific observation after opening each image. Append two table cells with `resolution: full` or `resolution: thumb` and the manifest round. A contact sheet counts only as thumb. Run with `-- --round=triage` for a separate inspection round. Matching earlier hashes are inherited. Missing resolution or round is invalid. Missing or stale observations mean not reviewed.
- `npm run ui:sanity` measures all 60 static frames inside notes/sketch/sketch_web.html. Board styling findings are diagnostic. Missing renders fail.
- `npm run ui:parity` rerenders boards and routes at 1440×900. Compare the 248px sidebar, page padding, panel and detail widths within 4px, header/toolbar/content order, table column sets, button captions and tab captions. ui-parity.json maps frame numbers, structural selectors and documented overlays. Ignore palette and literal gaps. Pair and absolute RGB diff PNGs are review hints only. Report each broken structural reference under Sketch deviations. No board is excluded solely for failing style sanity.
- `npm run ui:check` runs the combined pass with audit, captures, structural comparison, review coverage, lint, Login and ratchet. It writes summary.json and ratchet.json without replacing the original docs/ui-baseline.md. An incomplete capture is an error. Separate ui:lint uses the same Stylelint and ESLint config. The full check currently covers the entire shared shell.
- `npm run ui:ratchet` reruns the audit against the tracked artifacts/ui/baseline.json. Fail on any increase in total or per-key errors, including a previously clean key. Fail on missing keys unless the exact removal and reason appear in removedKeys in ui-audit.config.ts. Warning growth above two needs an exact entry in warningReasons. New keys are listed explicitly. Run `npm run ui:ratchet -- --update` only on complete runs. The updater refuses higher error or warning counts for existing keys and higher total errors. Commit improvements with the product changes. Never manually edit counts.

## Extending coverage

Add a portal and ordered navigation in ui-audit.config.ts. Define extra interactions in extras and register true dialogs in dialogs. Extend open() in scripts/app.ts for interactions needing specific fixture input. Map each screen to the correct board frame in ui-parity.json. Add service scenarios in states and vary() or the mock service. Empty, one and many describe fixture inputs. Combined endpoints can yield more than one visible row. A static frame cannot prove keyboard behavior.

Mark layout boundaries with data-ui-region. Use data-ui-scroll or the scroll selector list only on intentional scrollers. For a content region that must reach its bounds, set data-ui-padding="none"; this removes only the minimum gutter expectation and still checks for overflow. An explicit data-ui-ignore must name the reason, the exact element, review evidence and why the measure is inapplicable. Prefer correcting false positives in the rule. Login colors are mandatory. The muted foreground on the surface computes to 10.43:1. The meeting rail defaults to 400px, stacks at narrow widths, and preserves deliberate user resizing.

## Desktop demo

Run `npm run ui:pr:desktop` from the repository root. Clear UI_ROUTE, UI_STATE, UI_WIDTH and UI_BOARD first. The command runs the same prerequisites, both capture passes, both measurement rule sets, login comparisons, parity, lint and review checks for 1440×900, 1280×720 and 1024×768. The current matrix contains 609 desktop cases. The full `npm run ui:pr` still requires all 812 including mobile.

Check the three rows in the desktop summary for zero errors and zero regressions. A failed parity check, missing capture, pending review or other failed step still gives a nonzero exit code. Desktop results do not certify the full PR.

Desktop captures, manifest, contact sheets and comparison reports go to `artifacts/ui-desktop/`. Read `check-ratchet.json`, `original-ratchet.json` and `ratchet.json` for per-route deltas and failures. Comparisons select desktop keys from `artifacts/ui/baseline.json` in memory and recompute totals. No desktop update is allowed.

An existing full review can carry over only for the same route, state, viewport and identical PNG hash. Review changed images listed in `artifacts/ui-desktop/unreviewed.json`, log their desktop paths as usual and run `npm run ui:review-status:desktop` to recheck the manifest without recapturing. Desktop reviews never grant coverage to the full run.

Run `node --experimental-strip-types scripts/ui-scope.test.ts` with and without `--desktop` to test scope selection offline.
