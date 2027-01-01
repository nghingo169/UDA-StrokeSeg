# UDA-StrokeSeg screen map

The export contains 60 nested HTML documents. Board numbers below are zero-based positions among the HTML entries in the bundled manifest. The separate PNG folders include duplicate boards. The app restores each actor’s internal page through `initialPage` and `savePage`. A selected radiology study also uses `?study=`.

| Board | Page or state | React owner | Data |
|---|---|---|---|
| 0, 1, 2, 7 | Physician Home, Patient worklist, Cases, Study status | PhysicianView, StudyList | useStudies, signed studies, plans |
| 3 | Cases → Open result | SignedResult | signed study, signed mask, versioned PDF, recordTreatment |
| 8, 9 | HoD Home, Dashboard | HodPortal, OverviewScreen | fetchOversight, open and signed studies |
| 10, 18 | Department cases, Reassign | Cases | governanceApi |
| 11–13 | Doctors, Organization chart, Leave requests | Doctors, LeaveEditor | roster and leave data |
| 14 | Assignment policy | Policy | governanceApi |
| 19, 20 | IT Home, Ops dashboard | AdminPortal, Overview | loadAdmin |
| 21, 24 | Accounts, Audit log | Records | admin overview and events |
| 22, 23, 26, 27 | Model versions, Quarantine & backups, Enable, Restore | Infrastructure, Actions | registry and backup endpoints |
| 28, 29, 31 | Radiologist Home, Worklist, Reports | RadiologistPortal | useStudies, listConsultation |
| 30, 36 | Reading station, Sign report | CaseWorkspace | Cornerstone, mask revisions, diagnostic note |
| 4, 16, 32, 35, 37–39, 47–53 | Consultation list, invitations, request, assignment, session details | ConsultationDesk, RequestDrawer, ConsultationRequestForm, InvitationActions | workspaceApi |
| 6, 17, 33, 40–46, 54–59 | Room, opinions, decision, people, dialogs and minutes | VirtualReviewRoom, ConsultationPanel, ConsultationViews | workspaceApi, websocketService, LiveKit |
| 5, 15, 25, 34 | My schedule | WeekGrid with each portal’s schedule adapter | consultation membership or IT tasks |

## Review groups

1. Design tokens in `src/styles/design-tokens.css` and the chart primitives in `src/features/shared/ClinicalCharts.tsx` and `clinical-charts.css`.
2. Shared sidebar in `shared/AppShell.tsx`. The four portals retain navigation effects, role-specific context and logout handling.
3. Home and radiologist triage in `radiologist/RadiologistPortal.tsx`, `radiologist/radiologist-portal.css`, `physician/StudyList.tsx`, `governance/OverviewScreen.tsx` and `admin/Overview.tsx`.
4. Physician results, requests and PDF handling in `physician/{PhysicianView,SignedResult,Consultations}.tsx`, `physician/model.ts` and `src/services/workspaceApi.ts`.
5. Department dashboard and removal of the model approval view from Settings in `governance/{HodPortal,OverviewScreen,Parts}.tsx` and `governance/department.ts`.
6. IT dashboard, readiness and sidebar in `admin/{AdminPortal,Overview,Infrastructure}.tsx`, `admin/data.ts` and `admin/admin.css`.
7. Consultation list and dialogs in `consultation/{ConsultationDesk,ConsultationPanel,ConsultationRequestForm,RequestConsultationDialog}.tsx` and `consultation/consultation-desk.css`.
8. The existing shared tool renderer in `viewer/useStationTools.tsx` is consumed by `radiologist/CaseWorkspace.tsx` and `consultation/CollaborativeCanvas.tsx`.
9. `shared/WeekGrid.tsx`, `shared/week-grid.css`, the three role-specific `Schedule.tsx` adapters and `radiologist/ShiftCalendar.tsx`.

## Reproduction

Run Vite from the repository root with `node node_modules/vite/bin/vite.js apps/web --host 127.0.0.1 --port 5187`. In another terminal run `node tests/e2e/sketch-roles.cjs`. Set `SKETCH_SHOTS` to a local folder to capture populated pages. The Playwright fixture intercepts requests, leaving the production transport unchanged. It uses the same consultation object for list, detail and join responses. The chart load series comes from the Ops board’s polyline coordinates.

The navigation matrix exercises four transport states. It checks horizontal overflow and runtime exceptions. It also checks the shared schedule, consultation chair option and absence of clinical actions for IT. It does not prove visual equality or cover every modal, permission combination, signed mask, media device or server transition. Additional tests live in `tests/e2e/physician.cjs` and `tests/e2e/hod-portal.cjs`.

## Integration questions

- The current server registry checks readiness against the checkpoint digest. There is no HoD approval step. Disable requires a reason.
- Current admin stats provide a GPU sample. Chart history and outcome percentages are optional fields. No history is inferred from instantaneous totals.
- The physician waiting list retains the app’s authorized original-image view when the server explicitly allows it. Signed results and overlays remain separate.
- Request notes share the existing trigger reason payload. A distinct persistent note would need an API field.
- The UI preserves the selected study and unsaved edits if a radiologist encounters a duplicate while editing. A clean study can navigate to the existing session.
- The current consultation endpoint allows HoD requests and membership. Session permissions are still required for chair actions. New assessments accept Agree, Partial and Disagree. The last two require an explanation. The API retains COMPLETED for finalized minutes and supports older requests without any scheduling fields. Supplying any meeting details requires a complete schedule, venue, method, form and issues.
- Recovery submits an operator request for a verified backup. It does not execute a restore. Confirm the operator workflow and delivery of both reader notifications against a live system.
- The study status page uses available timestamps, quality checks and inference status. The physician study response lacks a reliable queue position and assigned-reader field.

## Review evidence

Open [the local comparison](sketch-review.html) in a browser on this machine. It pairs the 60 source boards with 1440×900 and 390×900 Playwright screenshots. The screenshots depend on local files in `.cache` and are excluded from Git. Some boards show the closest existing app state. In particular, the shared room and mobile station captures use missing-series fixtures. The 1440px station capture now uses local ISLES-2022 images. Sign-off, pre-join, minutes, duplicate handling and admin confirmations retain existing app interactions and differ in layout. The request dialog scrolls at small sizes. Study status and reassignment now open a dedicated view and dialog respectively.

Additional files include `shared/ClinicalList.tsx`, `physician/physician.css`, `governance/Cases.tsx`, `consultation/{VirtualReviewRoom,ConsultationViews,MemberPollPanel}.tsx`, `consultation/panel.css`, `landing/LandingPage.tsx` and `radiologist/diagnosticReport.ts`. Existing domain-specific table, notice, step and person renderers remain in use. The changes are grouped here for local review, without published PRs.

Use PowerShell from the repository root with Vite running on port 5187. The test transport in `tests/e2e/sketch-service.cjs` uses typed fixtures. Navigation tests exercise 24 sidebar destinations with populated, empty, loading and failed responses. Room tests cover 16 actor and session combinations. These checks do not establish independent four-state coverage for every dialog or complete visual fidelity. Production signatures and delivery outside the test database remain unverified.

## Cross-role verification

- 24 sidebar destinations × 1280, 1440, 1920 and 390px. All 96 populated checks passed for document width, tested text widths and computed font families. Empty, error and loading checks ran at 1440px. These checks sample headings, labels, sidebar buttons and form controls. They do not cover every possible menu combination.
- At 1280px, the station truncated all four measurement values. Changed the scoped measurement grid from four columns to two with wrapping and token spacing. The appointment hint overlapped its row by 8px. Removing the negative margin restored separation in all three clinical portals. The IT model page no longer mounts the study inference control.
- With STATION_TEST=1 and ISLES_TEST=1, consultation-desk.cjs intercepts series metadata and supplies the three local ISLES-2022 case 0001 NIfTI files to Cornerstone. At slice 37/73 the 1280, 1440, 1920 canvases measured 249×740, 287×740, 400×740 each. All had grayscale variation and matched display sizes. The test collapses and reopens the note and toggles full screen, preserving slice index. This does not establish anatomical registration or medical accuracy.
- LiveKit local probe uses the server token issuer and two Chrome peers. The second decoded generated video. Run tests/e2e/livekit_cloud.py --local with UDA_LOCAL_LIVEKIT_URL pointing at 127.0.0.1 and matching temporary server credentials. The separate device run is documented below.
- The backend trace and imaging access tests passed on disposable PostgreSQL. The two signed report versions produced different PDFs. A browser test replayed the second response through a local intercept after simulating a failed request. Retry downloaded SYN36-025.pdf with the same 41779 bytes. Set TEST_SIGNED_PDF to an absolute path to that synthetic fixture when running physician.cjs from apps/web.

## Short displays, real devices and HTTP export

- With CLINICAL_ZOOM set to 1.25 or 1.5 and PAGE_AUDIT enabled, tests/e2e/sketch-roles.cjs emulates the effective viewport and device scale for 1280, 1440 and 1920 × 720 screens. This is layout emulation, independent of the native browser zoom menu. All 144 page samples passed width checks. The sampled controls showed no visible rectangle collisions, clipped labels or computed font mismatches after the fixes. Intrinsic table width is allowed within the scroll container.
- Long names caused overflow on the department dashboard. The reviewer name now wraps and the status and workload can flow to another line. The radiologist mini calendar lacked the matching seven-column grid. Its header, navigation, month cells, filters and event detail styles now use a schedule-specific scope. Week/month and filter toggles were exercised. IT Models excludes study inference.
- With LONG_REPORT, ISLES_TEST and STATION_TEST enabled, the reading station test inserted 12,300 characters into the sign-off preview only. At 1024×576 and 853×480, the text wrapped without horizontal scrolling. With a notification mounted and the viewer in full screen, both the close and final action controls passed hit testing after scrolling. No sign-off was submitted. An application notice outside native full screen may be hidden by the browser top layer.
- In an authorized one-way device check, the HoD room sent real camera and microphone tracks over the configured LiveKit Cloud service. The radiologist room decoded both audio samples and video frames in a second Chrome context on the same machine. Consultation data and workspace WebSockets used test fixtures. Room credentials came from the server token issuer. No recordings or call screenshots were saved. The receiver was muted to avoid feedback. Bidirectional quality between separate devices remains untested.
- The opt-in test in tests/backend/test_browser_pdf.py ran a real FastAPI server on localhost port 18091 with PostgreSQL demo36 data. Vite on port 5219 proxied requests. Chrome logged in, selected SYN36-025 from Cases and downloaded report version 2. HTTP status 200, 41,779 bytes, expected filename, PDF header and EOF marker were verified without response interception.

## Clinical review

The original mobile layout put chat below the viewer. The decision form and case metadata competed for attention. The visual review and detector found no reason to change clinical actions or impose a minimum vote count. Questions skipped: the requested order and scope already specified the fixes.

| Region | Check | Finding | Before → after |
|---|---|---|---|
| .consult-rail-nav | Distance | Adjacent tab controls | 0 → 4px |
| .meeting-chat form | Mobile anchor | Composer below viewer at 390×900 | y 1408 → 1075, still requires scrolling |
| .cx-dock | Stacking | Tablet dock over scrollable content | sticky → normal flow |
| .meeting-meta | Alignment | Long IDs and Vietnamese name fallback | flexible minimum → 0, Vietnamese font subset loaded |
| .consensus-finalize-modal | Dynamic states | Nested scroll and glass background | single scroll area and opaque surface |
| .rad-nav | Scope | Consultation font selector included shell | removed cross-page selector |

Changed clinical CSS in `meeting.css`, `panel.css`, `consultation.css` and the font declarations in `design-tokens.css`. Vietnamese subsets come from @fontsource/be-vietnam-pro 6.0.1 under the existing OFL. The Chrome check uses computed styles and platform font inspection. Run `$env:SPATIAL="1"; node tests/e2e/sketch-roles.cjs` in a separate terminal with Vite on 5187. It measures the HoD room at 320, 390, 768, 1280, 1440 and 1920px, with a long study ID, panel toggling on desktop, decision and confirmation. It checks visible controls, excluding intentional canvas overlays. The test uses missing-series fixtures. Check actual Cornerstone geometry with loaded MRI data.

The consultation and IT backend suites passed 17 tests with an isolated local PostgreSQL instance and mocked external services. Tests include notification records, privacy, membership, invalid meeting details, voting and finalized minutes. See `tests/backend/api-gateway/consultations` and `tests/backend/test_it_admin.py`.

```powershell
$env:UDA_E2E_WEB_ORIGIN = "http://127.0.0.1:5187"
$env:SKETCH_SHOTS = ".cache/role-sketch"
$env:DESK_CAPTURE = ".cache/role-sketch"
$env:PH_SHOTS = ".cache"
$env:HOD_SHOTS = "1"
node --experimental-strip-types --test tests/frontend/*.test.mjs
node tests/e2e/sketch-roles.cjs
node tests/e2e/hod-portal.cjs
node tests/e2e/physician.cjs
node tests/e2e/consultation-desk.cjs
$env:STATION_TEST = "1"
node tests/e2e/consultation-desk.cjs
$env:ROOM_TESTS = "1"
node tests/e2e/sketch-roles.cjs
Set-Location apps/web
npm run typecheck
npm run build
```
