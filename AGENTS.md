
## UI, Motion & Workflow Standards (`apps/web`)

When creating, refactoring, or auditing any UI, layout, styling, or animation in `apps/web`, automatically apply the following skills and design constraints without waiting for the user to list them in the prompt:

### 1. Active Skills & Communication Style
- **Design & Craft:** Follow `taste-skill` and `impeccable` (`animate`, `delight`, `adapt`) to eliminate generic templates, preserve visual hierarchy, and tailor motion density to clinical context.
- **Animation Architecture:** Follow `gsap` (`SKILL.md`). Register GSAP plugins once at module level, scope all React animations inside `gsap.context()` / `gsap.matchMedia()` within `useLayoutEffect` (or `useEffect` when DOM refs are mounted), and return `() => ctx.revert()` on unmount.
- **Concise Output (`caveman`):** Keep reasoning summaries, implementation notes, and final verification tables compact and direct; omit conversational greetings or filler.

### 2. UDA-StrokeSeg Design Tokens (`apps/web/.impeccable/design-tokens.md`)
- **Surfaces & Borders** Use the Login palette. Canvas `#0E0F11`, page and panels `#161719`, raised cards `#202124`, 1px divider `#3A3B3E`, control edge `#777A81`. Keep glass, blur and spotlight effects inside the public landing hero.
- **Actions and status** Use Login blue `#7CC4F2` for primary actions and focus, hover `#A5D8F8`, ink `#10151A`. Amber `#F5C451` is for warnings only. Reserve clinical teal for MRI masks and imaging overlays.
- **Scope** Consume `--ds-*` directly from `apps/web/src/styles/design-tokens.css`. Scope selectors to the owning feature. Preserve Be Vietnam Pro 400/500/600, existing sizes, line heights and responsive type rules.
- **Typography:** `Be Vietnam Pro` (`400`, `500`, `600`) for UI prose and headings; `Be Vietnam Pro` for case IDs, DICOM/NIfTI slice indices, lesion volumes, and clinical metrics.

### 3. Clinical Motion & Safety Guardrails
- **Context-Aware Pacing:** Allow expressive depth (`ScrollTrigger`, staged entrances) on the unified Landing/Login and Story Walkthrough views; keep clinical workspaces (`Worklist`, `Reading Station`, `Physician`, `HoD/IT`, `Schedule`) fast (`0.18s`–`0.32s`, `power2.out`/`power3.out`), non-blocking, and free of distracting ambient loops.
- **Accessibility & Input Safeguards:** Wrap motion branches in `gsap.matchMedia()` to respect `(prefers-reduced-motion: reduce)`. Pause/suppress background motion when login forms have `:focus-within` or during active MRI mask annotation.
- **GPU-Only Properties:** Animate `transform` (`x`, `y`, `scale`, `rotation`) and `opacity`, or use `Flip` for layout state transitions. Never leave elements stuck at `opacity: 0` on route change, loading, empty, or error states.

### 4. Mandatory Verification
- Before finishing any change in `apps/web`, run `npm run typecheck` and `npm run build` inside `apps/web` and report the pass/fail status alongside modified files.
## UI verification (mandatory)

Rendered measurements and viewed screenshots take precedence over DESIGN.md and PRODUCT.md, then the matching sketch, then skill advice. Record conflicting or broken sketches under Open questions. Never reproduce a broken board.

For each changed screen separately, follow these steps in order.

1. Read apps/web/{PRODUCT,DESIGN}.md, .impeccable/design-tokens.md and the board. Describe the structure.
2. Review existing captures with critique, audit and design-taste-frontend anti-slop guidance. Prioritize defects.
3. Build with existing components and tokens. Check states with harden and responsiveness with adapt. Label sidebar, page header, toolbar, content, detail panel, dialog and footer with data-ui-region="<name>". Use data-ui-ignore="<reason>" only for documented exceptions.
4. Start the dev server and load the change in Playwright Chromium. Run npm run ui:audit, npm run ui:shots and npm run ui:parity. Use fixed mocks, frozen clock, document.fonts.ready, reduced motion and stable scrollbars. Check 1440x900, 1280x720, 1024x768 and 390x844. Cover default, loading, empty, error, long text and names, 0/1/many rows and every dialog, drawer and right panel.
5. OPEN every screenshot beside the matching board. Critique it and write one line per image describing what you see, including defects, before fixing. Never guess padding, margins, gaps, widths or stacking. Measure, fix ONE shared cause, remeasure. No per-page patches, inline layout styles, magic numbers or !important.
6. Polish alignment, borders and spacing only. Check keyboard access and compute contrast on actual dark tokens (muted #C4C6C3 on #161719). Repeat step 4.
7. Require zero audit ERRORs for touched routes and states. Require every matching region within parity tolerance or individually list and justify deviations. Include routes, viewports, counts, screenshot paths and observations, parity deltas, skill commands and accepted/rejected advice with reasons, removals, issues found and fixed in the PR or summary. No evidence means incomplete.

Reject hard-coded colors, radii, shadows or font sizes outside tokens and type scale. Space only by 4, 8, 12, 16, 24, 32, 48, 64 or 96px. Use flex/grid gap. No absolute layout, margin hacks, workspace gradients, glow, glass, decorative blur, triple nested cards, decorative emoji, filler, lorem ipsum or invented features. Use one icon set. Use segmentation, suggestion or model instead of “AI” in UI. Always supplement status color with text or a symbol. One primary action per region. Reuse shared components. Search touched screens for old tokens, hex, obsolete classes and superseded components. Delete dead CSS and replaced implementations. Record removals and leave one system.

Use docs/design-skills.md for real names. Limit system, interaction, responsive, audit, critique, accessibility and refinement guidance to the project contract. Use size and weight for hierarchy, Be Vietnam Pro 400/500/600 only, readable line length and tabular slashed zeros. Layer existing surfaces with 1px hairlines. Reject font pairing, new colors or accents, shadows, larger radii and decorative effects. Check composition only for grouping and rhythm. Preserve sketch layout without asymmetric recomposition. No global token, font stack or sidebar template edits without an explicit task. Workspace motion is limited to 180ms GSAP power2.out fades on panels, notices and drawers, immediate with reduced motion. Never animate MRI pixels, slice or sequence controls, overlays, typing or measurements. Skill verdicts never count as evidence. Log each conflict as "rejected: <skill> <advice> <reason>".

### Shared workspace regression gates

Use the Login palette. Active navigation and callouts share --ds-selection-fill and --ds-selection-edge. The sidebar context action uses --ds-radius-control (6px) like other workspace buttons. Keep the 248px desktop sidebar and 400px default consultation rail. Stack on small screens. Boards guide structure, dimensions and captions only. Document intentional differences under Sketch deviations. Never copy clipped content or off-scale spacing.

Before a PR run ui:test, ui:roles, ui:check and ui:review-status through npm. Open the route contact sheet, then the original 1440×900 capture, then every remaining state and viewport. Record path, date, PNG hash and a specific observation in docs/ui-review-log.md. Include unreviewed counts, ratchet totals, per-route deltas, structural deviations, removals and test results. Never raise an existing limit. Follow docs/ui-verification.md for the downward-only update.
