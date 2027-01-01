# Step 5 · approved scope · PR1 BLOCKED

[Step 5 measurements, command results and supplemental screenshots](ui-step5.md) supersede the historical counts below.

The user approved triage and implementation on 2026-12-28. The historical tables below are pre-Step-5 measurements. Do not regenerate this document with the historical triage script over newer evidence.

1. Gate integrity. Trace selection declarations to tokens, check 6px controls and 8px panels including sidebar nav and context, allow only the 999px sidebar Review action. Measure actual target geometry and visible intersections. Keep popup/tab and toggle/input findings. Retest all 28 unstable pairs. Gate unreachable hidden content. Map the outer main, IT metric anchor and separate tab counters. HoD Minutes missing the sidebar and IT Ops extra Action remain structural differences.
2. Panel contracts. Shared 360px side, 392px detail and 400px meeting, desk and expanded reading rail. Use available width when stacked. Retain user-driven resizing.
3. Navigation and local scroll. At 1024px and below open a modal drawer with focus containment, Escape and focus return. Supply right-edge affordances for local tables and week grids.
4. Spacing before hit expansion. Reserve room for adjacent 44px targets. Desktop visuals stay 40px, 390px and coarse pointers use 44px. Reject intersecting targets. No universal pseudo-element expansion.
5. Product and fixture work. Exercise STU-2026-0042 with a local synthetic DWI/ADC/FLAIR volume through the real viewer. Center shared error messages and Retry without competing empty details. Keep clinical permissions and error paths.
6. Verify each group, log only images opened with matching hashes, check the gallery and exit criteria. No PR2 until the user approves the exit report.

# PR1 · blocked · original-rule triage

Working total 12,175. Current 4,362. All 7,813 differences remain unresolved. Both columns use 812 identical route/state/viewport keys. Neither baseline nor rules changed. The earlier 75,071 inventory below is historical. Comparable baseline 74,903.

[Rule decisions and probes](ui-rule-evidence.md) · [20 sample actions and review evidence](ui-triage-evidence.md) · [Structural triage](ui-parity-triage.md) · [Top ten exact selectors per rule and route ownership](ui-error-ledger.md) · [Panel inventory](ui-panel-widths.md)

## Shared component queues

First matching component by selector, with calendar pairs assigned to WeekGrid and modal descendants to Dialog. Zero means no direct attribution by selector. PR1 owns shared changes. Route-specific residuals stay blocked for PR2 approval.

| Owner | Original | Current | Original rule occurrences |
|---|---|---|---|
| Shell | 221 | 221 | viewport ×116, edge ×84, layout-shift ×10, alignment-X ×7, alignment-Y ×4 |
| Sidebar | 6610 | 137 | token-backgroundColor ×1669, token-borderLeftColor ×1117, token-borderRightColor ×1117, token-borderTopColor ×1117, token-borderBottomColor ×1117, control ×336, viewport ×131, layout-shift ×6 |
| PageHeader | 117 | 117 | viewport ×67, control ×12, scale-X ×8, numerals ×8, text-clip ×8, uneven-X ×6, target ×5, layout-shift ×2, uneven-Y ×1 |
| DataTable | 349 | 297 | control ×279, token-backgroundColor ×52, overlap ×18 |
| TabChips | 612 | 212 | token-backgroundColor ×176, control ×112, token-borderLeftColor ×56, token-borderRightColor ×56, token-borderTopColor ×56, token-borderBottomColor ×56, overlap ×52, viewport ×29, scale-X ×12, target ×7 |
| Dialog | 250 | 246 | control ×48, backdrop ×44, overlap ×38, numerals ×20, uneven-Y ×16, token-backgroundColor ×12, scale-X ×12, footer ×12, scale-Y ×12, scroll-lock ×8, focus-trap ×8, target ×7, focus-ring ×7, focus-return ×4, container-clip-X ×1, container-clip-Y ×1 |
| SidePanel | 901 | 809 | control ×196, uneven-Y ×120, scale-Y ×120, edge ×116, numerals ×108, panel-width ×56, radius ×56, overlap ×42, token-backgroundColor ×36, layout-shift ×23, grid-width ×12, viewport ×11, target ×5 |
| ToolRail | 653 | 469 | control ×228, target ×158, token-backgroundColor ×88, overlap ×49, token-borderLeftColor ×24, token-borderRightColor ×24, token-borderTopColor ×24, token-borderBottomColor ×24, grid-width ×10, uneven-X ×8, edge ×8, scale-X ×4, layout-shift ×2, uneven-Y ×1, viewport ×1 |
| Charts | 0 | 0 |  |
| WeekGrid | 1753 | 1193 | control ×399, overlap ×305, target ×273, token-backgroundColor ×112, token-borderLeftColor ×112, token-borderRightColor ×112, token-borderTopColor ×112, token-borderBottomColor ×112, covered ×87, uneven-X ×32, scale-X ×32, uneven-Y ×32, scale-Y ×32, viewport ×1 |
| Shared controls | 420 | 376 | control ×357, token-backgroundColor ×44, text-clip ×8, target ×6, scale-X ×4, viewport ×1 |
| Other content | 289 | 285 | uneven-Y ×132, numerals ×80, scale-X ×55, uneven-X ×9, scale-Y ×9, token-backgroundColor ×4 |

## Rules

| Rule | Original | Current | Unresolved delta | Distinct selectors | Verdict | Action |
|---|---|---|---|---|---|---|
| token-backgroundColor | 2193 | 8 | 2185 | 46 | FALSE POSITIVE | Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings. |
| control | 1967 | 1631 | 336 | 191 | SPEC CONFLICT | Split sidebar CTA from real height, radius or border deviations. Enforce 40/6/1 and coarse 44. |
| token-borderLeftColor | 1309 | 0 | 1309 | 20 | FALSE POSITIVE | Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings. |
| token-borderRightColor | 1309 | 0 | 1309 | 20 | FALSE POSITIVE | Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings. |
| token-borderTopColor | 1309 | 0 | 1309 | 20 | FALSE POSITIVE | Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings. |
| token-borderBottomColor | 1309 | 0 | 1309 | 20 | FALSE POSITIVE | Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings. |
| overlap | 504 | 504 | 0 | 212 | FALSE POSITIVE | Recheck visible intersections within scroll clips. Preserve any residual collisions. |
| target | 461 | 461 | 0 | 112 | REAL DEFECT | Reflow tight rows before adding hit padding. |
| viewport | 357 | 357 | 0 | 164 | SPEC CONFLICT | Separate scroll offsets after navigation from inaccessible overflow. |
| uneven-Y | 302 | 302 | 0 | 18 | SPEC CONFLICT | Separate multi-track grid wraps from actual spacing drift before changing gaps. |
| numerals | 216 | 216 | 0 | 31 | REAL DEFECT | Apply numeric font features only to numeric content and verify mixed labels. |
| edge | 208 | 208 | 0 | 7 | SPEC CONFLICT | Separate full-bleed workspace from missing gutters in nested cards. |
| scale-Y | 173 | 173 | 0 | 15 | SPEC CONFLICT | Separate multi-track grid wraps from actual spacing drift before changing gaps. |
| scale-X | 127 | 127 | 0 | 13 | SPEC CONFLICT | Separate multi-track grid wraps from actual spacing drift before changing gaps. |
| covered | 87 | 87 | 0 | 11 | FALSE POSITIVE | Compare fixed bars with visible portions of calendar cells after clipping. |
| panel-width | 56 | 0 | 56 | 4 | SPEC CONFLICT | Stacked panels fill parent. Keep 400 in a meeting row. |
| radius | 56 | 56 | 0 | 1 | SPEC CONFLICT | Clinical rail has square edges. Require 8 unless approved. |
| uneven-X | 55 | 55 | 0 | 5 | SPEC CONFLICT | Separate multi-track grid wraps from actual spacing drift before changing gaps. |
| backdrop | 44 | 44 | 0 | 6 | FALSE POSITIVE | Probe native dialog ::backdrop before attributing zero-sized parent to missing dimmer. |
| layout-shift | 43 | 43 | 0 | 10 | REAL DEFECT | Reserve panel and scroll space when opening an overlay. |
| grid-width | 22 | 22 | 0 | 2 | SPEC CONFLICT | Distinguish intentional spans from unequal tracks. |
| text-clip | 16 | 16 | 0 | 2 | FALSE POSITIVE | Check visually hidden accessible labels separately from visible truncation. |
| footer | 12 | 12 | 0 | 2 | REAL DEFECT | Keep dialog actions inside the viewport with a scrollable body. |
| scroll-lock | 8 | 8 | 0 | 1 | REAL DEFECT | Lock the document during modal interaction. |
| focus-trap | 8 | 8 | 0 | 1 | REAL DEFECT | Cycle Tab and Shift+Tab inside modal. |
| alignment-X | 7 | 7 | 0 | 1 | REAL DEFECT | Align shared shell edges and validate at each breakpoint. |
| focus-ring | 7 | 7 | 0 | 2 | REAL DEFECT | Ensure visible keyboard focus on textarea. |
| focus-return | 4 | 4 | 0 | 1 | REAL DEFECT | Restore focus to the invoking control. |
| alignment-Y | 4 | 4 | 0 | 1 | REAL DEFECT | Align shared shell edges and validate at each breakpoint. |
| container-clip-X | 1 | 1 | 0 | 1 | FALSE POSITIVE | Recheck top-layer dialog against viewport instead of parent. |
| container-clip-Y | 1 | 1 | 0 | 1 | FALSE POSITIVE | Top-layer dialog can extend beyond ancestor without clipping. |

## Responsive policy

At ≤1024 use a compact menu bar with focus-trapped drawer, Escape and focus return. Never wrap navigation. Tables and WeekGrid scroll locally with visible edge hints. No horizontal document scrolling. Support the entire workspace from 1024 and keep Home, lists, schedule and consultations reachable at 390.

198 current occurrences are a screening pool, not a predicted reduction. This counts viewport flags on navigation and viewport, covered, overlap or horizontal containment flags on week/table scroll selectors at these widths. Some are already scrollable and some involve a second component. Confirmed cleared now 0. A causal after-count requires an approved implementation.

| Width | Current errors | Policy candidates | Viewport and overflow owners |
|---|---|---|---|
| 390x844 | 1494 | 130 | Sidebar ×131, Shell ×42, PageHeader ×29, TabChips ×13, Dialog ×2, SidePanel ×2, Shared controls ×2, ToolRail ×1 |
| 1024x768 | 980 | 68 | Shell ×59, PageHeader ×34, TabChips ×16, Shared controls ×3, SidePanel ×2, WeekGrid ×1 |

## Historical inventory

# UI repair plan

Source: docs/ui-baseline.md (812 captures, 75,071 repeated errors) and docs/sketch-sanity.md (60 of 60 boards off scale, 19 clipping). Use board structure and copy only. Remeasure after each change. Preserve Login, clinical authority and viewer interaction.

## Shared causes

- AppShell and navigation repeat width, color, target, active border and count alignment issues across roles.
- Typography and data cells repeat off-scale sizes and missing numeric features. Preserve Login sizes.
- Controls, badges, panel surfaces and charts use independent fills, four border sides and radii. Migrate to shared tokens.
- WeekGrid and split views constrain event width and scroll. Verify clipping separately from intentional scrolling.
- Modal frames and drawers need internal scrolling, pinned actions, focus handling and unchanged background coordinates.

| Rule | Observed occurrences |
|---|---:|
| type | 14721 |
| token-borderBottomColor | 8796 |
| control | 8197 |
| token-borderRightColor | 6816 |
| token-borderTopColor | 6726 |
| token-borderLeftColor | 6078 |
| token-backgroundColor | 4965 |
| token-color | 4938 |
| numerals | 4465 |
| scale-X | 2240 |
| overlap | 2025 |
| uneven-Y | 990 |
| target | 983 |
| scale-Y | 804 |
| edge | 658 |
| radius | 544 |
| viewport | 290 |
| covered | 231 |
| uneven-X | 148 |
| panel-width | 140 |
| scroll-lock | 44 |
| backdrop | 44 |
| container-clip-X | 42 |
| panel-scroll | 40 |
| grid-width | 40 |
| focus-trap | 36 |
| layout-shift | 21 |
| text-clip | 16 |
| footer | 12 |
| alignment-X | 6 |
| focus-ring | 6 |
| focus-return | 4 |
| alignment-Y | 4 |
| container-clip-Y | 1 |

## PR sequence and ten highest totals

Planning estimates assume shared causes remove roughly 40% of occurrences. Subsequent estimates cover the remaining 60% once per route. Replace estimates with measurements when a PR opens. A zero-error gate applies regardless of forecast.

| PR | Scope | Before | Expected reduction |
|---|---|---:|---:|
| 1 | Shared foundation, navigation, components, lint, regression checks | 75071 | 30029 |
| 2 | hod-cases | 5472 | 3283 |
| 3 | radiologist-worklist | 4394 | 2636 |
| 4 | hod-schedule | 3551 | 2131 |
| 5 | radiologist-home | 3383 | 2030 |
| 6 | radiologist-schedule | 3381 | 2029 |
| 7 | hod-home | 3075 | 1845 |
| 8 | physician-worklist | 2996 | 1798 |
| 9 | hod-doctors | 2921 | 1753 |
| 10 | radiologist-reports | 2810 | 1686 |
| 11 | physician-consultation | 2734 | 1640 |
| 12 | Consultation and roles | 18317 | 10990 |
| 13+ | Remaining screens in severity order | 22037 | 13221 |

PR12 covers hod-consultation, radiologist-consultation, hod-finalize, hod-external, hod-secretary, hod-invite, hod-decision, hod-people, radiologist-decision, radiologist-opinions, radiologist-people, hod-opinions, hod-end, hod-room, physician-room, radiologist-room, physician-emergency-chair, radiologist-request, radiologist-in-person, hod-assign-chair, physician-invitation, hod-details, physician-notifications, radiologist-duplicate, radiologist-sent, hod-awaiting, hod-minutes, hod-join.

Remaining batches in order: physician-schedule (estimate 1580), hod-assignment (estimate 1496), hod-dashboard (estimate 1330), physician-home (estimate 1205), physician-cases (estimate 1163), it-ops (estimate 713), it-accounts (estimate 674), it-models (estimate 653), it-quarantine (estimate 619), it-home (estimate 520), radiologist-sign-off (estimate 498), it-audit (estimate 487), hod-reassign (estimate 440), it-schedule (estimate 421), radiologist-reading-station (estimate 416), hod-leave (estimate 229), physician-result (estimate 206), hod-org-chart (estimate 164), it-enable (estimate 160), it-restore (estimate 146), physician-status (estimate 101).

## Pre-change color inventory

Includes existing token references and literal overrides for review. Source line and surrounding expression identify TS and SVG sites. Token references are not automatically defects.

| File and line | Selector or source | Property | Value |
|---|---|---|---|
| `apps/web/src/features/admin/admin.css:2` | `.it-portal` | `--line` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/admin/admin.css:3` | `.it-portal` | `--surface` | `var(--ds-surface)` |
| `apps/web/src/features/admin/admin.css:4` | `.it-portal` | `--muted` | `var(--ds-text-secondary)` |
| `apps/web/src/features/admin/admin.css:5` | `.it-portal` | `--blue` | `var(--ds-action-bg)` |
| `apps/web/src/features/admin/admin.css:9` | `.it-portal` | `background` | `var(--ds-canvas)` |
| `apps/web/src/features/admin/admin.css:10` | `.it-portal` | `color` | `var(--ds-text)` |
| `apps/web/src/features/admin/admin.css:35` | `.it-portal & p, & small, & th` | `color` | `var(--muted)` |
| `apps/web/src/features/admin/admin.css:49` | `.it-portal & :is(button, select, input), & header .it-actions > span` | `background` | `var(--surface)` |
| `apps/web/src/features/admin/admin.css:50` | `.it-portal & :is(button, select, input), & header .it-actions > span` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/admin/admin.css:72` | `.it-portal & button:not(:disabled):hover, & tbody tr:has(button[aria-pressed]):hover` | `background` | `var(--ds-selected-bg)` |
| `apps/web/src/features/admin/admin.css:75` | `.it-portal & :focus-visible` | `outline` | `2px solid var(--blue)` |
| `apps/web/src/features/admin/admin.css:79` | `.it-portal & .it-primary` | `background` | `var(--blue)` |
| `apps/web/src/features/admin/admin.css:81` | `.it-portal & .it-primary` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/admin/admin.css:84` | `.it-portal & .it-primary:not(:disabled):hover` | `background` | `var(--ds-action-bg-hover)` |
| `apps/web/src/features/admin/admin.css:87` | `.it-portal & .good` | `color` | `#a9c5ad` |
| `apps/web/src/features/admin/admin.css:90` | `.it-portal & .bad` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/admin/admin.css:93` | `.it-portal & .warn` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/admin/admin.css:111` | `.it-portal & main > [role="alert"]` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/admin/admin.css:153` | `.it-portal & .it-side` | `background` | `var(--surface)` |
| `apps/web/src/features/admin/admin.css:154` | `.it-portal & .it-side` | `border-left` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:160` | `.it-portal & .it-side > .it-box` | `background` | `var(--ds-canvas)` |
| `apps/web/src/features/admin/admin.css:172` | `.it-portal & .it-box` | `background` | `var(--surface)` |
| `apps/web/src/features/admin/admin.css:173` | `.it-portal & .it-box` | `border` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:207` | `.it-portal & .it-row + .it-row` | `border-top` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:210` | `.it-portal & .it-row > span:first-child` | `color` | `var(--muted)` |
| `apps/web/src/features/admin/admin.css:226` | `.it-portal & .it-person b` | `background` | `#33363c` |
| `apps/web/src/features/admin/admin.css:243` | `.it-portal & .it-alert` | `background` | `var(--ds-status-critical-bg)` |
| `apps/web/src/features/admin/admin.css:244` | `.it-portal & .it-alert` | `border-color` | `#845e5a` |
| `apps/web/src/features/admin/admin.css:317` | `.it-portal & td` | `border-top` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:334` | `.it-portal & .chosen` | `background` | `#202226` |
| `apps/web/src/features/admin/admin.css:344` | `.it-portal & .it-tag, & .it-filter` | `background` | `#33363c` |
| `apps/web/src/features/admin/admin.css:349` | `.it-portal & .it-tag.good` | `background` | `#243229` |
| `apps/web/src/features/admin/admin.css:352` | `.it-portal & .it-tag.warn` | `background` | `var(--ds-status-warning-bg)` |
| `apps/web/src/features/admin/admin.css:355` | `.it-portal & .it-tag.bad` | `background` | `var(--ds-status-critical-bg)` |
| `apps/web/src/features/admin/admin.css:358` | `.it-portal & .it-filter[aria-pressed="true"]` | `border-color` | `var(--blue)` |
| `apps/web/src/features/admin/admin.css:372` | `.it-portal & .it-search svg` | `color` | `var(--muted)` |
| `apps/web/src/features/admin/admin.css:387` | `.it-portal & .it-week` | `background` | `var(--surface)` |
| `apps/web/src/features/admin/admin.css:388` | `.it-portal & .it-week` | `border` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:398` | `.it-portal & .it-week .it-hour` | `border-top` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:400` | `.it-portal & .it-week .it-hour` | `color` | `var(--muted)` |
| `apps/web/src/features/admin/admin.css:406` | `.it-portal & .it-week i` | `border-top` | `2px dotted var(--blue)` |
| `apps/web/src/features/admin/admin.css:417` | `.it-portal & .it-week button` | `background` | `#222326` |
| `apps/web/src/features/admin/admin.css:425` | `.it-portal & .it-week button:last-child` | `background` | `#332d24` |
| `apps/web/src/features/admin/admin.css:426` | `.it-portal & .it-week button:last-child` | `border-color` | `#997631` |
| `apps/web/src/features/admin/admin.css:429` | `.it-portal & .it-week button[aria-pressed="true"]` | `background` | `#202b33` |
| `apps/web/src/features/admin/admin.css:430` | `.it-portal & .it-week button[aria-pressed="true"]` | `border-color` | `var(--blue)` |
| `apps/web/src/features/admin/admin.css:438` | `.it-nav` | `background` | `var(--surface)` |
| `apps/web/src/features/admin/admin.css:439` | `.it-nav` | `border-right` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:474` | `.it-nav & footer section, & button[aria-current]` | `background` | `#202938` |
| `apps/web/src/features/admin/admin.css:475` | `.it-nav & footer section, & button[aria-current]` | `border` | `1px solid #487093` |
| `apps/web/src/features/admin/admin.css:491` | `.it-nav & .it-person` | `border-top` | `var(--line)` |
| `apps/web/src/features/admin/admin.css:587` | `.it-portal dialog` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/admin/admin.css:588` | `.it-portal dialog` | `color` | `var(--ds-text)` |
| `apps/web/src/features/admin/admin.css:589` | `.it-portal dialog` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/admin/admin.css:595` | `.it-portal dialog::backdrop` | `background` | `rgb(0 0 0 / 65%)` |
| `apps/web/src/features/admin/admin.css:613` | `.it-portal dialog :is(input, select, textarea)` | `background` | `var(--ds-canvas)` |
| `apps/web/src/features/admin/admin.css:615` | `.it-portal dialog :is(input, select, textarea)` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/admin/admin.css:626` | `.it-portal .it-row button[aria-pressed="true"]` | `border-color` | `var(--blue)` |
| `apps/web/src/features/auth/LoginPage.css:7` | `:where(.landing) .login-card` | `border` | `1px solid var(--ds-login-edge)` |
| `apps/web/src/features/auth/LoginPage.css:9` | `:where(.landing) .login-card` | `background` | `color-mix(in srgb, var(--ds-login-card) 82%, transparent)` |
| `apps/web/src/features/auth/LoginPage.css:11` | `:where(.landing) .login-card` | `color` | `var(--ds-text)` |
| `apps/web/src/features/auth/LoginPage.css:39` | `:where(.landing) .login-card .landing-primary:disabled` | `background` | `color-mix(in srgb, var(--ds-action-bg) 40%, var(--ds-surface))` |
| `apps/web/src/features/auth/LoginPage.css:40` | `:where(.landing) .login-card .landing-primary:disabled` | `color` | `var(--ds-text)` |
| `apps/web/src/features/auth/LoginPage.css:48` | `:where(.landing) .login-divider` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/auth/LoginPage.css:55` | `:where(.landing) .login-divider::before, :where(.landing) .login-divider::after` | `border-top` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/auth/LoginPage.css:79` | `:where(.landing) .login-credentials input` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/auth/LoginPage.css:81` | `:where(.landing) .login-credentials input` | `background` | `color-mix(in srgb, var(--ds-canvas) 60%, transparent)` |
| `apps/web/src/features/auth/LoginPage.css:82` | `:where(.landing) .login-credentials input` | `color` | `var(--ds-text)` |
| `apps/web/src/features/auth/LoginPage.css:90` | `:where(.landing) .login-credentials input:focus-visible` | `border-color` | `var(--ds-action-bg)` |
| `apps/web/src/features/auth/LoginPage.css:91` | `:where(.landing) .login-credentials input:focus-visible` | `box-shadow` | `0 0 0 2px color-mix(in srgb, var(--ds-action-bg) 28%, transparent)` |
| `apps/web/src/features/auth/LoginPage.css:95` | `:where(.landing) .login-credentials input::placeholder` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/auth/LoginPage.css:131` | `:where(.landing) .login-password-toggle` | `color` | `var(--ds-text)` |
| `apps/web/src/features/auth/LoginPage.css:138` | `:where(.landing) .login-password-toggle:hover` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/auth/LoginPage.css:142` | `:where(.landing) .login-password-toggle:focus-visible` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/auth/LoginPage.css:143` | `:where(.landing) .login-password-toggle:focus-visible` | `box-shadow` | `0 0 0 2px color-mix(in srgb, var(--ds-action-bg) 35%, transparent)` |
| `apps/web/src/features/auth/LoginPage.css:159` | `:where(.landing) .login-card .login-recovery-link` | `color` | `var(--ds-text)` |
| `apps/web/src/features/auth/LoginPage.css:165` | `:where(.landing) .login-card .login-recovery-link:hover` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/auth/LoginPage.css:177` | `:where(.landing) .login-card .login-error` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/auth/LoginPage.css:179` | `:where(.landing) .login-card .login-error` | `background` | `var(--ds-status-critical-bg)` |
| `apps/web/src/features/auth/LoginPage.css:180` | `:where(.landing) .login-card .login-error` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/auth/LoginPage.css:187` | `:where(.landing) .login-card .login-secondary` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/auth/LoginPage.css:189` | `:where(.landing) .login-card .login-secondary` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/auth/LoginPage.css:190` | `:where(.landing) .login-card .login-secondary` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/clinical-note.css:7` | `.clinical-note-facts > div` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/clinical-note.css:9` | `.clinical-note-facts dt` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/clinical-note.css:17` | `.radiologist-portal .signed-reading` | `background` | `var(--ds-canvas)` |
| `apps/web/src/features/consultation/clinical-note.css:25` | `.signed-reading header` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/clinical-note.css:31` | `.signed-reading article` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/clinical-note.css:32` | `.signed-reading article` | `border-left` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/clinical-note.css:34` | `.signed-reading article h3:not(:first-child)` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/clinical-note.css:35` | `.signed-reading article .rad-legal` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/consultation-desk.css:2` | `.consult-desk` | `--line` | `var(--ds-border-width) solid var(--ds-divider)` |
| `apps/web/src/features/consultation/consultation-desk.css:3` | `.consult-desk` | `--edge` | `var(--ds-border-width) solid var(--ds-control-border)` |
| `apps/web/src/features/consultation/consultation-desk.css:4` | `.consult-desk` | `--gap` | `var(--ds-space-24)` |
| `apps/web/src/features/consultation/consultation-desk.css:5` | `.consult-desk` | `--unit` | `var(--ds-space-8)` |
| `apps/web/src/features/consultation/consultation-desk.css:6` | `.consult-desk` | `--pad` | `var(--ds-space-16)` |
| `apps/web/src/features/consultation/consultation-desk.css:7` | `.consult-desk` | `--muted` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/consultation-desk.css:8` | `.consult-desk` | `--surface` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/consultation-desk.css:9` | `.consult-desk` | `--active` | `var(--ds-selected-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:11` | `.consult-desk` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:44` | `.consult-desk :is(h1, h2)` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:49` | `.consult-desk .desk-heading p` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:96` | `.consult-desk :is(button, input, select, textarea)` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:97` | `.consult-desk :is(button, input, select, textarea)` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation-desk.css:98` | `.consult-desk :is(button, input, select, textarea)` | `border` | `var(--edge)` |
| `apps/web/src/features/consultation/consultation-desk.css:99` | `.consult-desk :is(button, input, select, textarea)` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/consultation-desk.css:108` | `.consult-desk :is(button, input, select, textarea):focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/features/consultation/consultation-desk.css:122` | `.consult-desk button:enabled:hover` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/consultation/consultation-desk.css:127` | `.consult-desk button[aria-pressed="true"], .consult-desk button[aria-pressed="true"]:hover` | `background` | `var(--active)` |
| `apps/web/src/features/consultation/consultation-desk.css:128` | `.consult-desk button[aria-pressed="true"], .consult-desk button[aria-pressed="true"]:hover` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:137` | `.consult-desk button.desk-primary:enabled` | `background` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:138` | `.consult-desk button.desk-primary:enabled` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/consultation/consultation-desk.css:143` | `.consult-desk button.desk-primary:enabled:hover` | `background` | `var(--ds-action-bg-hover)` |
| `apps/web/src/features/consultation/consultation-desk.css:147` | `.consult-desk :is(input, textarea)::placeholder` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:156` | `.consult-desk [role="alert"]` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/consultation/consultation-desk.css:160` | `.consult-desk .desk-notice` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:203` | `.consult-desk .desk-tabs button[aria-pressed="false"]` | `border-color` | `var(--ds-control-border)` |
| `apps/web/src/features/consultation/consultation-desk.css:204` | `.consult-desk .desk-tabs button[aria-pressed="false"]` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:208` | `.consult-desk .desk-tabs button[aria-pressed="false"]:hover` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation-desk.css:218` | `.consult-desk .desk-tabs button b` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/consultation/consultation-desk.css:219` | `.consult-desk .desk-tabs button b` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:226` | `.consult-desk .desk-tabs button[aria-pressed="true"] b` | `background` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:227` | `.consult-desk .desk-tabs button[aria-pressed="true"] b` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/consultation/consultation-desk.css:240` | `.consult-desk .desk-search svg` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:252` | `.consult-desk .desk-list, .consult-desk .desk-panel` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation-desk.css:253` | `.consult-desk .desk-list, .consult-desk .desk-panel` | `border` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:254` | `.consult-desk .desk-list, .consult-desk .desk-panel` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/consultation/consultation-desk.css:266` | `.consult-desk .desk-empty-state` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:271` | `.consult-desk .desk-placeholder` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/consultation/consultation-desk.css:272` | `.consult-desk .desk-placeholder` | `border-bottom` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:289` | `.consult-desk .desk-row` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:304` | `.consult-desk .desk-row + .desk-row` | `border-top` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:308` | `.consult-desk .desk-row:enabled:hover` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/consultation/consultation-desk.css:313` | `.consult-desk .desk-row[aria-pressed="true"], .consult-desk .desk-row[aria-pressed="true"]:hover` | `background` | `var(--active)` |
| `apps/web/src/features/consultation/consultation-desk.css:329` | `.consult-desk .desk-row time` | `border-right` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:330` | `.consult-desk .desk-row time` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:336` | `.consult-desk .desk-row strong` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:360` | `.consult-desk .desk-info` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:369` | `.consult-desk .desk-info > span:nth-child(2):not(:last-child)` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:383` | `.consult-desk .desk-chip, .consult-desk .desk-avatar, .consult-desk .desk-step` | `background` | `var(--active)` |
| `apps/web/src/features/consultation/consultation-desk.css:384` | `.consult-desk .desk-chip, .consult-desk .desk-avatar, .consult-desk .desk-step` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:386` | `.consult-desk .desk-chip, .consult-desk .desk-avatar, .consult-desk .desk-step` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/consultation-desk.css:393` | `.consult-desk .desk-chip` | `background` | `color-mix(in srgb, var(--ds-control-border) 65%, var(--ds-selected-bg))` |
| `apps/web/src/features/consultation/consultation-desk.css:394` | `.consult-desk .desk-chip` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:395` | `.consult-desk .desk-chip` | `border` | `var(--ds-border-width) solid color-mix(in srgb, currentColor 32%, transparent)` |
| `apps/web/src/features/consultation/consultation-desk.css:400` | `.consult-desk .desk-chip[data-value="Live"]` | `background` | `var(--ds-status-success-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:401` | `.consult-desk .desk-chip[data-value="Live"]` | `color` | `var(--ds-status-success)` |
| `apps/web/src/features/consultation/consultation-desk.css:405` | `.consult-desk .desk-chip[data-value="Emergency"]` | `background` | `var(--ds-status-critical-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:406` | `.consult-desk .desk-chip[data-value="Emergency"]` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/consultation/consultation-desk.css:410` | `.consult-desk .desk-chip:is([data-value="Urgent"], [data-value="Waiting for chair"])` | `background` | `var(--ds-status-warning-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:411` | `.consult-desk .desk-chip:is([data-value="Urgent"], [data-value="Waiting for chair"])` | `color` | `var(--ds-status-warning)` |
| `apps/web/src/features/consultation/consultation-desk.css:418` | `.consult-desk .desk-avatar` | `background` | `var(--ds-divider)` |
| `apps/web/src/features/consultation/consultation-desk.css:419` | `.consult-desk .desk-avatar` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:441` | `.consult-desk .desk-stack > span:last-child, .consult-desk dt, .consult-desk small` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:471` | `.consult-desk .desk-step` | `border` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:480` | `.consult-desk li[data-done="true"] .desk-step` | `background` | `var(--ds-status-success)` |
| `apps/web/src/features/consultation/consultation-desk.css:481` | `.consult-desk li[data-done="true"] .desk-step` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/consultation/consultation-desk.css:489` | `.consult-desk li[aria-current] .desk-step` | `border-color` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:497` | `.consult-desk li[aria-current] .desk-step:before` | `background` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:501` | `.consult-desk li[data-done="false"]:not([aria-current])` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:510` | `.consult-desk .desk-drawer` | `border` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:513` | `.consult-desk .desk-drawer` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation-desk.css:520` | `.consult-desk .desk-drawer::backdrop` | `background` | `color-mix(in srgb, var(--ds-scan) 65%, transparent)` |
| `apps/web/src/features/consultation/consultation-desk.css:537` | `.consult-desk .desk-drawer :is(select, textarea)` | `background` | `var(--ds-canvas)` |
| `apps/web/src/features/consultation/consultation-desk.css:551` | `.consult-desk .desk-drawer form > label, .consult-desk .desk-drawer legend` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:571` | `.consult-desk .desk-drawer button[aria-pressed="true"]` | `border-color` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:591` | `.consult-desk .desk-drawer input[type="checkbox"]` | `border-color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:599` | `.consult-desk .desk-drawer input:checked:before` | `border` | `solid var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:611` | `.consult-desk .desk-footer` | `border-top` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:634` | `.consult-desk .desk-assign-form` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/consultation/consultation-desk.css:635` | `.consult-desk .desk-assign-form` | `border` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-desk.css:636` | `.consult-desk .desk-assign-form` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/consultation-desk.css:648` | `.consult-desk .desk-assign-form > label, .consult-desk .desk-assign-form fieldset` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-desk.css:653` | `.consult-desk .desk-assign-form select` | `background` | `var(--ds-canvas)` |
| `apps/web/src/features/consultation/consultation-desk.css:663` | `.consult-desk .desk-checklist` | `background` | `var(--ds-canvas)` |
| `apps/web/src/features/consultation/consultation-desk.css:664` | `.consult-desk .desk-checklist` | `border` | `var(--edge)` |
| `apps/web/src/features/consultation/consultation-desk.css:665` | `.consult-desk .desk-checklist` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/consultation-desk.css:672` | `.consult-desk .desk-checklist label` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/consultation-desk.css:783` | `.clinical-table:focus-visible` | `outline` | `2px solid var(--ds-action-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:799` | `.clinical-table th, .clinical-table td` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/consultation-desk.css:802` | `.clinical-table th` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/consultation-desk.css:811` | `.clinical-table tr[data-selected="true"], .clinical-table tbody tr:hover` | `background` | `var(--ds-selected-bg)` |
| `apps/web/src/features/consultation/consultation-desk.css:829` | `.clinical-table td small` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/consultation-lobby.css:2` | `.cx-lobby` | `--cx-line` | `var(--line)` |
| `apps/web/src/features/consultation/consultation-lobby.css:3` | `.cx-lobby` | `--muted-text` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-lobby.css:4` | `.cx-lobby` | `--field` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation-lobby.css:5` | `.cx-lobby` | `--selected` | `color-mix(in srgb, var(--accent) 16%, var(--surface-2))` |
| `apps/web/src/features/consultation/consultation-lobby.css:10` | `.cx-lobby` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:25` | `.cx-panel` | `background` | `var(--surface-2)` |
| `apps/web/src/features/consultation/consultation-lobby.css:26` | `.cx-panel` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation-lobby.css:31` | `.cx-jump` | `color` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation-lobby.css:38` | `.cx-lobby :is(button, select, textarea)` | `background` | `var(--field)` |
| `apps/web/src/features/consultation/consultation-lobby.css:39` | `.cx-lobby :is(button, select, textarea)` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/consultation-lobby.css:45` | `.cx-lobby button:enabled:hover` | `background` | `var(--selected)` |
| `apps/web/src/features/consultation/consultation-lobby.css:46` | `.cx-lobby button:disabled` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation-lobby.css:48` | `.cx-lobby button.primary-button` | `color` | `var(--action-ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:49` | `.cx-lobby button.primary-button` | `background` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation-lobby.css:53` | `.cx-lobby button.primary-button:enabled:hover` | `background` | `var(--action-hover)` |
| `apps/web/src/features/consultation/consultation-lobby.css:54` | `.cx-lobby :focus-visible` | `outline` | `2px solid var(--accent-soft)` |
| `apps/web/src/features/consultation/consultation-lobby.css:55` | `.cx-lobby [role=alert]` | `color` | `var(--bad)` |
| `apps/web/src/features/consultation/consultation-lobby.css:63` | `.cx-filters` | `border-bottom` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation-lobby.css:70` | `.cx-filters button` | `color` | `var(--muted-text)` |
| `apps/web/src/features/consultation/consultation-lobby.css:75` | `.cx-lobby button[aria-pressed=true]` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:76` | `.cx-lobby button[aria-pressed=true]` | `background` | `var(--selected)` |
| `apps/web/src/features/consultation/consultation-lobby.css:77` | `.cx-lobby button[aria-pressed=true]` | `border-color` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation-lobby.css:79` | `.cx-filters span` | `color` | `var(--muted-text)` |
| `apps/web/src/features/consultation/consultation-lobby.css:80` | `.cx-loading, .cx-empty` | `color` | `var(--muted-text)` |
| `apps/web/src/features/consultation/consultation-lobby.css:90` | `.cx-rows > .consultation-card` | `color` | `var(--muted-text)` |
| `apps/web/src/features/consultation/consultation-lobby.css:92` | `.cx-rows > li + li` | `border-top` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation-lobby.css:95` | `.cx-time` | `border-right` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation-lobby.css:96` | `.cx-time strong` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:98` | `.cx-case-heading strong` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:99` | `.cx-case p` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:107` | `.cx-invited > span` | `background` | `var(--selected)` |
| `apps/web/src/features/consultation/consultation-lobby.css:108` | `.cx-invited > span` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:112` | `.cx-action button` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:113` | `.cx-urgency[data-level=Critical]` | `color` | `var(--bad)` |
| `apps/web/src/features/consultation/consultation-lobby.css:114` | `.cx-waiting, .cx-urgency[data-level=Priority]` | `color` | `var(--warn)` |
| `apps/web/src/features/consultation/consultation-lobby.css:115` | `.cx-live` | `color` | `var(--ok)` |
| `apps/web/src/features/consultation/consultation-lobby.css:119` | `.cx-progress summary:hover` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:121` | `.cx-progress li` | `border-top` | `2px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation-lobby.css:122` | `.cx-progress [data-reached=true]` | `border-color` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation-lobby.css:122` | `.cx-progress [data-reached=true]` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:123` | `.cx-rows .assign-chairman-form` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:127` | `.cx-request-form > label, .cx-request-form legend` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation-lobby.css:133` | `.cx-request-form :is(select, textarea)` | `border-color` | `var(--line-strong)` |
| `apps/web/src/features/consultation/consultation-lobby.css:137` | `.cx-request-form textarea::placeholder, .cx-request-form small` | `color` | `var(--muted-text)` |
| `apps/web/src/features/consultation/consultation.css:2` | `.cx-page, .cx-room` | `--cx-line` | `var(--line)` |
| `apps/web/src/features/consultation/consultation.css:3` | `.cx-page, .cx-room` | `--cx-muted` | `var(--muted)` |
| `apps/web/src/features/consultation/consultation.css:4` | `.cx-page, .cx-room` | `--cx-accent` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation.css:11` | `.cx-page` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:13` | `.cx-page` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:25` | `.cx-check, .cx-summary article` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation.css:26` | `.cx-check, .cx-summary article` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:27` | `.cx-check, .cx-summary article` | `border-radius` | `var(--radius-lg)` |
| `apps/web/src/features/consultation/consultation.css:33` | `.cx-page p, .cx-page small, .cx-page dt` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:35` | `.cx-page strong` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:40` | `.cx-preview` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:41` | `.cx-preview` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:52` | `.cx-preview strong` | `background` | `var(--active-bg)` |
| `apps/web/src/features/consultation/consultation.css:61` | `.cx-check dl > div, .cx-summary header` | `border-bottom` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:73` | `.cx-page .primary-button, .cx-room .primary-button` | `background` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:74` | `.cx-page .primary-button, .cx-room .primary-button` | `color` | `var(--action-ink)` |
| `apps/web/src/features/consultation/consultation.css:79` | `.cx-summary h2:not(:first-child)` | `border-top` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:83` | `.cx-room .poll-group button.active, .cx-check button[aria-pressed=true]` | `border-color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:84` | `.cx-room .poll-group button.active, .cx-check button[aria-pressed=true]` | `background` | `var(--active-bg)` |
| `apps/web/src/features/consultation/consultation.css:85` | `.cx-room .poll-group button.active, .cx-check button[aria-pressed=true]` | `color` | `var(--action-hover)` |
| `apps/web/src/features/consultation/consultation.css:98` | `.cx-page:has(.cx-summary), .cx-summary article` | `background` | `white` |
| `apps/web/src/features/consultation/consultation.css:98` | `.cx-page:has(.cx-summary), .cx-summary article` | `color` | `black` |
| `apps/web/src/features/consultation/consultation.css:100` | `.cx-summary :is(h1,h2,p,strong,small)` | `color` | `black` |
| `apps/web/src/features/consultation/consultation.css:104` | `:is(.cx-page, .consensus-finalize-modal, .consultation-request-modal)` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:108` | `body :is(.cx-page, .cx-room, .consensus-finalize-modal, .consultation-request-modal) :is(button,input,textarea,select)` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:111` | `body :is(.cx-page, .cx-room, .consensus-finalize-modal, .consultation-request-modal) :focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/features/consultation/consultation.css:115` | `body :is(.cx-page, .cx-room, .consensus-finalize-modal, .consultation-request-modal) .primary-button:not(:disabled)` | `color` | `var(--action-ink)` |
| `apps/web/src/features/consultation/consultation.css:116` | `body :is(.cx-page, .cx-room, .consensus-finalize-modal, .consultation-request-modal) .primary-button:not(:disabled)` | `background` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation.css:120` | `body :is(.cx-page, .cx-room, .consensus-finalize-modal, .consultation-request-modal) .primary-button:hover:not(:disabled)` | `background` | `var(--action-hover)` |
| `apps/web/src/features/consultation/consultation.css:123` | `body :is(.cx-room,.consensus-finalize-modal,.consultation-request-modal) :is(select,textarea,input[type=password])` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:124` | `body :is(.cx-room,.consensus-finalize-modal,.consultation-request-modal) :is(select,textarea,input[type=password])` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:125` | `body :is(.cx-room,.consensus-finalize-modal,.consultation-request-modal) :is(select,textarea,input[type=password])` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:139` | `.dark-glass .cx-room.sketch-live` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:145` | `.cx-summary progress` | `background` | `var(--line)` |
| `apps/web/src/features/consultation/consultation.css:146` | `.cx-summary progress::-webkit-progress-bar` | `background` | `var(--line)` |
| `apps/web/src/features/consultation/consultation.css:147` | `.cx-summary progress::-webkit-progress-value` | `background` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation.css:148` | `.cx-summary progress::-moz-progress-bar` | `background` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation.css:162` | `.cx-top` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation.css:163` | `.cx-top` | `border-bottom` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:167` | `body .cx-top button` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:168` | `body .cx-top [aria-current]` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:168` | `body .cx-top [aria-current]` | `box-shadow` | `inset 0 -2px var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:175` | `.cx-top > span,.cx-opinion > span` | `background` | `var(--active-bg)` |
| `apps/web/src/features/consultation/consultation.css:183` | `.cx-check .cx-preview` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:195` | `.cx-summary .cx-record h2` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:199` | `.cx-summary progress` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:208` | `.dark-glass .cx-room.sketch-live .consult-rail` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation.css:209` | `.dark-glass .cx-room.sketch-live .consult-rail` | `border-left` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:248` | `.dark-glass .cx-room .poll-head h2` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:252` | `.dark-glass .cx-room .poll-head span` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:267` | `.dark-glass .cx-room .poll-options button` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:268` | `.dark-glass .cx-room .poll-options button` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:269` | `.dark-glass .cx-room .poll-options button` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation.css:270` | `.dark-glass .cx-room .poll-options button` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:275` | `.dark-glass .cx-room .poll-options button:hover:not(:disabled)` | `background` | `var(--surface-raised)` |
| `apps/web/src/features/consultation/consultation.css:276` | `.dark-glass .cx-room .poll-options button:hover:not(:disabled)` | `border-color` | `var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:279` | `.dark-glass .cx-room .poll-options button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/features/consultation/consultation.css:280` | `.dark-glass .cx-room .poll-options button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/features/consultation/consultation.css:281` | `.dark-glass .cx-room .poll-options button.active` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:288` | `.dark-glass .cx-room .poll-radio` | `border` | `1.5px solid var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:292` | `.dark-glass .cx-room .poll-options button.active .poll-radio` | `border-color` | `var(--accent)` |
| `apps/web/src/features/consultation/consultation.css:293` | `.dark-glass .cx-room .poll-options button.active .poll-radio` | `background` | `var(--accent)` |
| `apps/web/src/features/consultation/consultation.css:294` | `.dark-glass .cx-room .poll-options button.active .poll-radio` | `box-shadow` | `inset 0 0 0 3px var(--surface)` |
| `apps/web/src/features/consultation/consultation.css:297` | `.dark-glass .cx-room .poll-opinion .clinical-composer` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation.css:298` | `.dark-glass .cx-room .poll-opinion .clinical-composer` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:299` | `.dark-glass .cx-room .poll-opinion .clinical-composer` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:307` | `.dark-glass .cx-room .poll-opinion .composer-heading label` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:323` | `.dark-glass .cx-room .poll-submit` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:324` | `.dark-glass .cx-room .poll-submit` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:325` | `.dark-glass .cx-room .poll-submit` | `background` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation.css:326` | `.dark-glass .cx-room .poll-submit` | `color` | `var(--action-ink)` |
| `apps/web/src/features/consultation/consultation.css:330` | `.dark-glass .cx-room .poll-submit:hover:not(:disabled)` | `background` | `var(--action-hover)` |
| `apps/web/src/features/consultation/consultation.css:345` | `.dark-glass .cx-room .poll-meta-row .review-note` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:350` | `.dark-glass .cx-room .cx-vote-drawer` | `border-top` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:358` | `.dark-glass .cx-room .cx-vote-drawer details > summary` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:376` | `.dark-glass .cx-room .poll-tally strong` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:379` | `.dark-glass .cx-room .poll-tally span` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:392` | `.dark-glass .cx-room .disposition-options button::before` | `border` | `1px solid var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:399` | `.dark-glass .cx-room .disposition-options button.active::before` | `background` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:401` | `.cx-room summary` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:403` | `.cx-room .member-poll-panel .review-note` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:430` | `.cx-room .cx-draft > label` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:432` | `.dark-glass .cx-room .cx-draft > label textarea:hover` | `border-color` | `var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:433` | `.dark-glass .cx-room .cx-draft .clinical-composer` | `border` | `1px solid var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:433` | `.dark-glass .cx-room .cx-draft .clinical-composer` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:438` | `.radiologist-portal:has(.cx-page) .rad-nav` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/consultation.css:438` | `.radiologist-portal:has(.cx-page) .rad-nav` | `--rad-selected-line` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation.css:438` | `.radiologist-portal:has(.cx-page) .rad-nav` | `--rad-selected` | `var(--active-bg)` |
| `apps/web/src/features/consultation/consultation.css:457` | `.cx-invite input` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:459` | `.cx-reactions` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:459` | `.cx-reactions` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:470` | `.cx-room .media-video-strip:not([data-layout=Canvas]) .cx-feeds` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:471` | `.cx-room .media-video-strip:not([data-layout=Canvas]) .cx-feeds` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:475` | `.cx-chip` | `background` | `var(--active-bg)` |
| `apps/web/src/features/consultation/consultation.css:475` | `.cx-chip` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/features/consultation/consultation.css:480` | `.cx-page .cx-consent` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:482` | `.cx-page .cx-buttons .secondary-button` | `background` | `var(--surface-raised)` |
| `apps/web/src/features/consultation/consultation.css:482` | `.cx-page .cx-buttons .secondary-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:486` | `.cx-page .cx-summary .cx-record p` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:496` | `body .cx-page .cx-top button[aria-current]` | `box-shadow` | `inset 0 -4px var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:497` | `body .cx-page .cx-buttons button` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/consultation.css:504` | `body .cx-page :is(.cx-check,article)` | `border-radius` | `var(--radius-lg)` |
| `apps/web/src/features/consultation/consultation.css:514` | `body .cx-page .cx-summary progress` | `background` | `var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:515` | `body .cx-page .cx-summary progress::-webkit-progress-bar` | `background` | `var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:528` | `.dark-glass .cx-room .member-poll-panel .section-title em` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:529` | `.dark-glass .cx-room .member-poll-panel .disposition-options button` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:530` | `.dark-glass .cx-room .member-poll-panel .disposition-options button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/features/consultation/consultation.css:530` | `.dark-glass .cx-room .member-poll-panel .disposition-options button.active` | `border-color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:539` | `.cx-room .cx-recommendation > button` | `color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:546` | `.cx-summary .cx-opinion span` | `color` | `black` |
| `apps/web/src/features/consultation/consultation.css:551` | `body :is(.cx-page,.consensus-finalize-modal,.consultation-request-modal)` | `--cx-line` | `color-mix(in srgb, var(--ink) 13%, transparent)` |
| `apps/web/src/features/consultation/consultation.css:552` | `body :is(.cx-page,.consensus-finalize-modal,.consultation-request-modal)` | `--cx-accent` | `var(--action-bg)` |
| `apps/web/src/features/consultation/consultation.css:556` | `body .cx-page` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/consultation.css:561` | `body .cx-page .cx-check, body .cx-page .cx-summary article, body :is(.consensus-finalize-modal,.consultation-request-modal)` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/consultation.css:562` | `body .cx-page .cx-check, body .cx-page .cx-summary article, body :is(.consensus-finalize-modal,.consultation-request-modal)` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/consultation.css:563` | `body .cx-page .cx-check, body .cx-page .cx-summary article, body :is(.consensus-finalize-modal,.consultation-request-modal)` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/consultation/consultation.css:567` | `body :is(.consensus-finalize-modal,.consultation-request-modal),body .cx-page .cx-check` | `background-color` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/consultation.css:589` | `body :is(.cx-page,.cx-room,.consensus-finalize-modal,.consultation-request-modal) button:not(:disabled):hover:not(.primary-button,.danger)` | `background-color` | `color-mix(in srgb, var(--cx-accent) 10%, var(--surface-raised))` |
| `apps/web/src/features/consultation/consultation.css:590` | `body :is(.cx-page,.cx-room,.consensus-finalize-modal,.consultation-request-modal) button:not(:disabled):hover:not(.primary-button,.danger)` | `border-color` | `color-mix(in srgb, var(--cx-accent) 65%, transparent)` |
| `apps/web/src/features/consultation/consultation.css:600` | `body :is(.cx-room,.consensus-finalize-modal,.consultation-request-modal) :is(textarea,select,input:not([type=checkbox],[type=range]))` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:601` | `body :is(.cx-room,.consensus-finalize-modal,.consultation-request-modal) :is(textarea,select,input:not([type=checkbox],[type=range]))` | `background-color` | `color-mix(in srgb, var(--bg) 60%, transparent)` |
| `apps/web/src/features/consultation/consultation.css:604` | `.cx-room .cx-invite input` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/consultation.css:608` | `.cx-study-note .cx-measurements` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:620` | `.cx-study-note header button` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:620` | `.cx-study-note header button` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:621` | `.cx-note-source` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:622` | `.cx-note-source svg` | `color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:628` | `.dark-glass .cx-room .cx-study-note h3` | `border-top` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:629` | `.dark-glass .cx-room .cx-study-note h3` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:631` | `.dark-glass .cx-room .cx-study-note p` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:632` | `.cx-study-note p button` | `color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:633` | `.cx-room .cx-consensus` | `border-block` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:634` | `.dark-glass .cx-room .cx-consensus summary` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/consultation.css:635` | `.cx-consensus summary small` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:636` | `.cx-consensus summary::after` | `color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/consultation.css:639` | `.dark-glass .cx-room .cx-consensus .cx-draft textarea` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:657` | `body .cx-page:has(.cx-summary),body .cx-page .cx-summary article` | `color` | `black` |
| `apps/web/src/features/consultation/consultation.css:657` | `body .cx-page:has(.cx-summary),body .cx-page .cx-summary article` | `background` | `white` |
| `apps/web/src/features/consultation/consultation.css:658` | `body .cx-page .cx-summary article :is(h2,p,small,strong)` | `color` | `black` |
| `apps/web/src/features/consultation/consultation.css:676` | `.cx-record footer` | `border-top` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/consultation.css:679` | `.cx-page .cx-draft-status` | `color` | `var(--status-warning)` |
| `apps/web/src/features/consultation/consultation.css:680` | `.cx-page .cx-draft-status` | `background` | `color-mix(in srgb, var(--status-warning) 14%, transparent)` |
| `apps/web/src/features/consultation/consultation.css:682` | `.cx-page .cx-draft-status` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/features/consultation/consultation.css:686` | `.cx-attendance` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/consultation.css:687` | `body :is(.cx-page,.cx-room) :focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/features/consultation/consultation.css:689` | `.radiologist-portal:has(.cx-page) .rad-nav nav button:not(.active):hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/features/consultation/meeting.css:3` | `.dark-glass .cx-room.sketch-live.meeting` | `--font-sans` | `var(--ds-font-sans)` |
| `apps/web/src/features/consultation/meeting.css:4` | `.dark-glass .cx-room.sketch-live.meeting` | `--bg` | `var(--ds-canvas)` |
| `apps/web/src/features/consultation/meeting.css:5` | `.dark-glass .cx-room.sketch-live.meeting` | `--surface` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/meeting.css:6` | `.dark-glass .cx-room.sketch-live.meeting` | `--ink` | `var(--ds-text)` |
| `apps/web/src/features/consultation/meeting.css:7` | `.dark-glass .cx-room.sketch-live.meeting` | `--muted` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/meeting.css:8` | `.dark-glass .cx-room.sketch-live.meeting` | `--line` | `var(--ds-divider)` |
| `apps/web/src/features/consultation/meeting.css:10` | `.dark-glass .cx-room.sketch-live.meeting` | `--muted-ink` | `var(--muted)` |
| `apps/web/src/features/consultation/meeting.css:11` | `.dark-glass .cx-room.sketch-live.meeting` | `--selected` | `var(--active-bg)` |
| `apps/web/src/features/consultation/meeting.css:12` | `.dark-glass .cx-room.sketch-live.meeting` | `--cx-accent` | `var(--action-bg)` |
| `apps/web/src/features/consultation/meeting.css:13` | `.dark-glass .cx-room.sketch-live.meeting` | `--cx-muted` | `var(--muted)` |
| `apps/web/src/features/consultation/meeting.css:14` | `.dark-glass .cx-room.sketch-live.meeting` | `--cx-line` | `var(--line)` |
| `apps/web/src/features/consultation/meeting.css:23` | `.dark-glass .cx-room.sketch-live.meeting` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/meeting.css:24` | `.dark-glass .cx-room.sketch-live.meeting` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/meeting.css:29` | `.dark-glass .cx-room.sketch-live.meeting & :focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/features/consultation/meeting.css:39` | `.dark-glass .cx-room.sketch-live.meeting & :is(.sketch-live-bar,.cx-dock)` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/meeting.css:53` | `.dark-glass .cx-room.sketch-live.meeting & :is(.sketch-live-bar,.cx-dock,.meeting-chat) button` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:54` | `.dark-glass .cx-room.sketch-live.meeting & :is(.sketch-live-bar,.cx-dock,.meeting-chat) button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/features/consultation/meeting.css:56` | `.dark-glass .cx-room.sketch-live.meeting & :is(.sketch-live-bar,.cx-dock,.meeting-chat) button` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/meeting.css:60` | `.dark-glass .cx-room.sketch-live.meeting & button:not(:disabled):hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/features/consultation/meeting.css:61` | `.dark-glass .cx-room.sketch-live.meeting & .sketch-live-bar` | `border-bottom` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:63` | `.dark-glass .cx-room.sketch-live.meeting & .cx-chip, & .sketch-chip` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/meeting.css:64` | `.dark-glass .cx-room.sketch-live.meeting & .sketch-chip:has(time)` | `color` | `var(--status-success)` |
| `apps/web/src/features/consultation/meeting.css:66` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-meta div` | `border-left` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:67` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-meta dt` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/meeting.css:69` | `.dark-glass .cx-room.sketch-live.meeting & .sketch-live-actions .meeting-control` | `background` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/meeting.css:69` | `.dark-glass .cx-room.sketch-live.meeting & .sketch-live-actions .meeting-control` | `color` | `var(--action-ink)` |
| `apps/web/src/features/consultation/meeting.css:69` | `.dark-glass .cx-room.sketch-live.meeting & .sketch-live-actions .meeting-control` | `border-color` | `var(--line-strong)` |
| `apps/web/src/features/consultation/meeting.css:70` | `.dark-glass .cx-room.sketch-live.meeting & .sketch-live-actions .meeting-control:enabled:hover` | `background` | `var(--action-hover)` |
| `apps/web/src/features/consultation/meeting.css:73` | `.dark-glass .cx-room.sketch-live.meeting & .cx-dock .danger, & .sketch-live-actions .cx-end` | `color` | `var(--status-critical)` |
| `apps/web/src/features/consultation/meeting.css:85` | `.dark-glass .cx-room.sketch-live.meeting & .cx-station` | `--station-action` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/meeting.css:85` | `.dark-glass .cx-room.sketch-live.meeting & .cx-station` | `--station-bg` | `var(--surface)` |
| `apps/web/src/features/consultation/meeting.css:98` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-splitter::before` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/features/consultation/meeting.css:98` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-splitter::before` | `background` | `var(--line-strong)` |
| `apps/web/src/features/consultation/meeting.css:99` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-splitter:is(:hover,:focus-visible,:active)::before` | `background` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/meeting.css:114` | `.dark-glass .cx-room.sketch-live.meeting & .cx-station:not(.tools-narrow) .station-tool-menu .station-flyout` | `border-left` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:123` | `.dark-glass .cx-room.sketch-live.meeting & .cx-station button:disabled, & .meeting-chat button:disabled` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/meeting.css:124` | `.dark-glass .cx-room.sketch-live.meeting & .cx-station .viewer-layout button` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/meeting.css:129` | `.dark-glass .cx-room.sketch-live.meeting & .cx-image-area` | `background` | `var(--ds-scan)` |
| `apps/web/src/features/consultation/meeting.css:138` | `.dark-glass .cx-room.sketch-live.meeting & .cx-readings` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/meeting.css:139` | `.dark-glass .cx-room.sketch-live.meeting & .cx-readings` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/meeting.css:141` | `.dark-glass .cx-room.sketch-live.meeting & .cx-readings` | `border-bottom` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:152` | `.dark-glass .cx-room.sketch-live.meeting & .cx-readings b` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/meeting.css:156` | `.dark-glass .cx-room.sketch-live.meeting & .cx-invite` | `border-bottom` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:167` | `.dark-glass .cx-room.sketch-live.meeting & .clinical-panel.consult-rail` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/meeting.css:169` | `.dark-glass .cx-room.sketch-live.meeting & .clinical-panel.consult-rail` | `border-left` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:187` | `.dark-glass .cx-room.sketch-live.meeting & .consult-rail-resizer:hover, & .consult-rail[data-resizing="true"] .consult-rail-resizer` | `background` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/meeting.css:195` | `.dark-glass .cx-room.sketch-live.meeting & .consult-rail-nav` | `border-bottom` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:197` | `.dark-glass .cx-room.sketch-live.meeting & .consult-rail-nav` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/meeting.css:212` | `.dark-glass .cx-room.sketch-live.meeting & .consult-rail-nav button` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/meeting.css:226` | `.dark-glass .cx-room.sketch-live.meeting & .consult-rail-nav button[aria-selected=true]` | `color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/meeting.css:230` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-roster :is(h2 span,small,.meeting-presence)` | `color` | `var(--cx-muted)` |
| `apps/web/src/features/consultation/meeting.css:234` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-avatar` | `background` | `var(--selected)` |
| `apps/web/src/features/consultation/meeting.css:236` | `.dark-glass .cx-room.sketch-live.meeting & [data-present=true] .meeting-presence` | `color` | `var(--status-success)` |
| `apps/web/src/features/consultation/meeting.css:246` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat` | `background` | `var(--bg)` |
| `apps/web/src/features/consultation/meeting.css:271` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-message-meta` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/meeting.css:275` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-message-meta strong` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/meeting.css:278` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-message-meta time` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/meeting.css:286` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-messages p` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/meeting.css:299` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat form` | `background` | `var(--surface)` |
| `apps/web/src/features/consultation/meeting.css:300` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat form` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/features/consultation/meeting.css:307` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat textarea` | `background` | `var(--surface-raised)` |
| `apps/web/src/features/consultation/meeting.css:308` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat textarea` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/meeting.css:309` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat textarea` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/meeting.css:310` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat textarea` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/meeting.css:316` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat textarea::placeholder` | `color` | `var(--muted)` |
| `apps/web/src/features/consultation/meeting.css:320` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat textarea:focus-visible` | `border-color` | `var(--ds-focus-ring)` |
| `apps/web/src/features/consultation/meeting.css:327` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat button` | `background` | `var(--surface-raised)` |
| `apps/web/src/features/consultation/meeting.css:328` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat button` | `color` | `var(--ink)` |
| `apps/web/src/features/consultation/meeting.css:329` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/features/consultation/meeting.css:330` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat button` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/meeting.css:334` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-chat button:enabled:hover` | `background` | `var(--selected)` |
| `apps/web/src/features/consultation/meeting.css:339` | `.dark-glass .cx-room.sketch-live.meeting & .cx-dock` | `border-top` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:357` | `.dark-glass .cx-room.sketch-live.meeting & .cx-layouts` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:357` | `.dark-glass .cx-room.sketch-live.meeting & .cx-layouts` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/meeting.css:359` | `.dark-glass .cx-room.sketch-live.meeting & .cx-dock button[aria-pressed=true]` | `color` | `var(--cx-accent)` |
| `apps/web/src/features/consultation/meeting.css:359` | `.dark-glass .cx-room.sketch-live.meeting & .cx-dock button[aria-pressed=true]` | `background` | `var(--selected)` |
| `apps/web/src/features/consultation/meeting.css:370` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-info small` | `background` | `var(--surface-raised)` |
| `apps/web/src/features/consultation/meeting.css:370` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-info small` | `border` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/meeting.css:370` | `.dark-glass .cx-room.sketch-live.meeting & .meeting-info small` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/features/consultation/meeting.css:381` | `.dark-glass .cx-room.sketch-live.meeting & .clinical-panel.consult-rail` | `border-block` | `1px solid var(--cx-line)` |
| `apps/web/src/features/consultation/panel.css:25` | `.cx-panel-dialog, .consult-desk dialog.desk-drawer` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/consultation/panel.css:26` | `.cx-panel-dialog, .consult-desk dialog.desk-drawer` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/consultation/panel.css:28` | `.cx-panel-dialog, .consult-desk dialog.desk-drawer` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/panel.css:29` | `.cx-panel-dialog, .consult-desk dialog.desk-drawer` | `color` | `var(--ds-text)` |
| `apps/web/src/features/consultation/panel.css:35` | `.cx-panel-dialog::backdrop` | `background` | `color-mix(in srgb,var(--ds-scan) 67%,transparent)` |
| `apps/web/src/features/consultation/panel.css:58` | `.cx-panel-dialog .cx-panel-buttons button` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/panel.css:95` | `.cx-panel-fields :is(input:not([type="checkbox"]), select, textarea), .cx-panel-dialog button, .cx-panel-record button` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/panel.css:96` | `.cx-panel-fields :is(input:not([type="checkbox"]), select, textarea), .cx-panel-dialog button, .cx-panel-record button` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/consultation/panel.css:97` | `.cx-panel-fields :is(input:not([type="checkbox"]), select, textarea), .cx-panel-dialog button, .cx-panel-record button` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/consultation/panel.css:121` | `.cx-panel-dialog button.primary-button, .cx-panel-fields button.primary-button` | `background` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/panel.css:122` | `.cx-panel-dialog button.primary-button, .cx-panel-fields button.primary-button` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/consultation/panel.css:133` | `.cx-panel-fields small, .cx-panel-record small` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/panel.css:149` | `.cx-panel-record article, .cx-summary .cx-panel-record article` | `border-top` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/panel.css:159` | `.cx-panel-candidates label` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/panel.css:172` | `.cx-panel-alerts > div` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/panel.css:173` | `.cx-panel-alerts > div` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/consultation/panel.css:174` | `.cx-panel-alerts > div` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/consultation/panel.css:189` | `.cx-session-facts > div` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/panel.css:192` | `.cx-session-facts dt` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/consultation/panel.css:206` | `.consult-desk .desk-list button.desk-row` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/consultation/panel.css:207` | `.consult-desk .desk-list button.desk-row` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/consultation/panel.css:208` | `.consult-desk .desk-list button.desk-row` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/panel.css:211` | `.consult-desk .desk-list button.desk-row[aria-pressed="true"]` | `border-color` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/panel.css:212` | `.consult-desk .desk-list button.desk-row[aria-pressed="true"]` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/consultation/panel.css:215` | `.consult-desk .desk-grid .desk-panel` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/consultation/panel.css:290` | `.cx-page .cx-summary .cx-record > h2:first-child` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/consultation/panel.css:352` | `.cx-panel-dialog :focus-visible, .consult-desk dialog.desk-drawer :focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/features/governance/hod.css:31` | `.hd-rail` | `background` | `var(--rad-side)` |
| `apps/web/src/features/governance/hod.css:32` | `.hd-rail` | `border-left` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:41` | `.hd-rail .rad-card` | `background` | `var(--rad-bg)` |
| `apps/web/src/features/governance/hod.css:59` | `.hd-layout p, .hd-layout small, .hd-layout dt, .hd-layout .hd-metric > span` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/governance/hod.css:96` | `.hd-layout .rad-row, .hd-layout dl > div, .hd-load` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:114` | `.hd-layout :is(button, input, select, textarea)` | `background` | `var(--rad-input)` |
| `apps/web/src/features/governance/hod.css:115` | `.hd-layout :is(button, input, select, textarea)` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/governance/hod.css:123` | `.hd-layout button:hover:not(:disabled), .hd-layout button[aria-pressed="true"]` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/governance/hod.css:124` | `.hd-layout button:hover:not(:disabled), .hd-layout button[aria-pressed="true"]` | `border-color` | `var(--rad-selected-line)` |
| `apps/web/src/features/governance/hod.css:127` | `.hd-layout .rad-primary` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/governance/hod.css:128` | `.hd-layout .rad-primary` | `background` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:129` | `.hd-layout .rad-primary` | `border-color` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:132` | `.hd-layout button.rad-primary:hover:not(:disabled)` | `background` | `var(--ds-action-bg-hover)` |
| `apps/web/src/features/governance/hod.css:202` | `.hd-layout .hd-summary section:nth-child(3) strong, .hd-rail .hd-metric strong` | `color` | `var(--rad-text)` |
| `apps/web/src/features/governance/hod.css:205` | `.hd-layout .hd-summary section:nth-child(4) strong` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/governance/hod.css:208` | `.hd-metric:nth-child(-n + 2) :is(svg, small)` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/governance/hod.css:211` | `.hd-metric:nth-child(n + 3) :is(svg, small)` | `color` | `var(--ds-status-success)` |
| `apps/web/src/features/governance/hod.css:238` | `.hd-bars span` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/governance/hod.css:245` | `.hd-bars div` | `background` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:284` | `.hd-tools .hd-title > svg` | `background` | `var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:290` | `.hd-layout .hd-tabs` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:302` | `.hd-layout .hd-tabs button[aria-current]` | `border-color` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:303` | `.hd-layout .hd-tabs button[aria-current]` | `color` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:327` | `.hd-table :is(th, td)` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:333` | `.hd-table th` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/governance/hod.css:337` | `.hd-table tr[aria-selected="true"]` | `background` | `var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:366` | `.hd-badge` | `background` | `#343940` |
| `apps/web/src/features/governance/hod.css:370` | `.hd-badge[data-tone="red"]` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/governance/hod.css:371` | `.hd-badge[data-tone="red"]` | `background` | `var(--ds-status-critical-bg)` |
| `apps/web/src/features/governance/hod.css:374` | `.hd-badge[data-tone="yellow"]` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/governance/hod.css:375` | `.hd-badge[data-tone="yellow"]` | `background` | `var(--ds-status-warning-bg)` |
| `apps/web/src/features/governance/hod.css:378` | `.hd-badge[data-tone="green"]` | `color` | `var(--ds-status-success)` |
| `apps/web/src/features/governance/hod.css:379` | `.hd-badge[data-tone="green"]` | `background` | `var(--ds-status-success-bg)` |
| `apps/web/src/features/governance/hod.css:390` | `.hd-layout button.hd-choice` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:397` | `.hd-choice[aria-pressed="true"] span` | `outline` | `1px solid var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:405` | `.hd-tree` | `background-image` | `radial-gradient(var(--rad-input-line) 1px, transparent 1px)` |
| `apps/web/src/features/governance/hod.css:411` | `.hd-tree > .hd-person, .hd-tree button` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:412` | `.hd-tree > .hd-person, .hd-tree button` | `background` | `var(--rad-card)` |
| `apps/web/src/features/governance/hod.css:433` | `.hd-tree > div + div:before, .hd-tree section:before, .hd-tree button + button:before` | `border` | `solid var(--rad-input-line)` |
| `apps/web/src/features/governance/hod.css:454` | `.hd-tree h3` | `color` | `#10151a` |
| `apps/web/src/features/governance/hod.css:455` | `.hd-tree h3` | `background` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:461` | `.hd-tree section:nth-child(2) h3` | `background` | `#a9c5ad` |
| `apps/web/src/features/governance/hod.css:464` | `.hd-tree section:nth-child(3) h3` | `background` | `var(--ds-amber)` |
| `apps/web/src/features/governance/hod.css:503` | `.hd-day header[data-today="true"]` | `color` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:508` | `.hd-day > div, .hd-hours` | `background` | `repeating-linear-gradient(to bottom, var(--rad-line) 0 1px, transparent 1px 80px)` |
| `apps/web/src/features/governance/hod.css:513` | `.hd-hours > div` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/governance/hod.css:523` | `.hd-day button` | `background` | `var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:527` | `.hd-day button[data-invite="true"]` | `background` | `var(--ds-status-warning-bg)` |
| `apps/web/src/features/governance/hod.css:528` | `.hd-day button[data-invite="true"]` | `border-color` | `var(--ds-amber)` |
| `apps/web/src/features/governance/hod.css:534` | `.hd-week i` | `border-top` | `2px dotted var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:569` | `.hd-rail` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:618` | `.hd-mri` | `background` | `black` |
| `apps/web/src/features/governance/hod.css:629` | `.hd-load progress` | `background` | `var(--rad-input-line)` |
| `apps/web/src/features/governance/hod.css:634` | `.hd-load progress::-webkit-progress-bar` | `background` | `var(--rad-input-line)` |
| `apps/web/src/features/governance/hod.css:637` | `.hd-load progress::-webkit-progress-value` | `background` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:641` | `.hd-load progress::-moz-progress-bar` | `background` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:653` | `.hd .hd-layout .hd-summary section:nth-child(3) strong` | `color` | `var(--rad-text)` |
| `apps/web/src/features/governance/hod.css:656` | `.hd .hd-layout .hd-summary section:nth-child(4) strong` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/governance/hod.css:692` | `.hd .hd-layout .hd-tree` | `background-image` | `radial-gradient(#3a3b3e 1px, transparent 1px)` |
| `apps/web/src/features/governance/hod.css:697` | `.hd .hd-layout .hd-tabs button:hover` | `color` | `var(--rad-accent)` |
| `apps/web/src/features/governance/hod.css:711` | `.hd-table .hd-actions button:first-child` | `color` | `var(--ds-status-success)` |
| `apps/web/src/features/governance/hod.css:714` | `.hd-table .hd-actions button:nth-child(2)` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/governance/hod.css:719` | `.hd-leave` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/governance/hod.css:721` | `.hd-leave` | `background` | `var(--rad-card)` |
| `apps/web/src/features/governance/hod.css:722` | `.hd-leave` | `color` | `var(--rad-text)` |
| `apps/web/src/features/governance/hod.css:726` | `.hd-leave::backdrop` | `background` | `rgb(0 0 0 / 65%)` |
| `apps/web/src/features/governance/hod.css:737` | `.hd-layout [role="alert"]` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/landing/LandingPage.css:2` | `.landing` | `background` | `radial-gradient(ellipse 44rem 33rem at 96% 0, var(--ds-hero-light), transparent 72%) var(--ds-surface)` |
| `apps/web/src/features/landing/LandingPage.css:3` | `.landing` | `color` | `var(--ds-text)` |
| `apps/web/src/features/landing/LandingPage.css:9` | `.landing :is(a, button, input, summary, [tabindex]):focus-visible` | `outline` | `2px solid var(--ds-action-bg)` |
| `apps/web/src/features/landing/LandingPage.css:15` | `.landing p` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/landing/LandingPage.css:25` | `.landing .landing-skip` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/landing/LandingPage.css:36` | `.landing-header` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/landing/LandingPage.css:65` | `.landing-header nav a:hover, .landing-footer a:hover` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/landing/LandingPage.css:84` | `.landing-scene` | `mask-image` | `linear-gradient(90deg, transparent, #000 24%, #000 82%, transparent), linear-gradient(0deg, transparent, #000 12%, #000 86%, transparent)` |
| `apps/web/src/features/landing/LandingPage.css:104` | `.landing-content h1 span` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/landing/LandingPage.css:108` | `.landing-content p` | `color` | `var(--ds-text)` |
| `apps/web/src/features/landing/LandingPage.css:121` | `.landing .landing-primary` | `background` | `var(--ds-action-bg)` |
| `apps/web/src/features/landing/LandingPage.css:122` | `.landing .landing-primary` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/landing/LandingPage.css:127` | `.landing .landing-primary:hover:not(:disabled)` | `background` | `var(--ds-action-bg-hover)` |
| `apps/web/src/features/landing/LandingPage.css:146` | `.landing-card` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/landing/LandingPage.css:148` | `.landing-card` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/landing/LandingPage.css:156` | `.workflow-step` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/landing/LandingPage.css:172` | `.landing-faq summary:hover` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/landing/LandingPage.css:189` | `.landing-lesion` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/landing/LandingPage.css:191` | `.landing-lesion` | `background` | `#000` |
| `apps/web/src/features/landing/LandingPage.css:194` | `.landing-lesion figcaption` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/landing/LandingPage.css:197` | `.landing-faq details` | `border-top` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/landing/LandingPage.css:198` | `.landing-faq details:last-child` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/landing/LandingPage.css:213` | `.landing-footer` | `border-top` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/landing/LandingPage.css:214` | `.landing-footer` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/landing/LandingPage.tsx:131` | `1 21-11 34-36 31-63-2-26-18-49-42-57-12-4-29-6-38 2Z" fill="` | `inline or SVG` | `#23262A` |
| `apps/web/src/features/landing/LandingPage.tsx:131` | `63-2-26-18-49-42-57-12-4-29-6-38 2Z" fill="#23262A" stroke="` | `inline or SVG` | `#82878C` |
| `apps/web/src/features/landing/LandingPage.tsx:132` | `6 9 13 12 20 12m40-12c-6 9-13 12-20 12" fill="none" stroke="` | `inline or SVG` | `#53585E` |
| `apps/web/src/features/physician/physician.css:2` | `.ph` | `--edge` | `1px solid var(--ds-border, #3a3b3e)` |
| `apps/web/src/features/physician/physician.css:3` | `.ph` | `--soft` | `#c4c6c3` |
| `apps/web/src/features/physician/physician.css:4` | `.ph` | `--panel` | `var(--ds-surface, #161719)` |
| `apps/web/src/features/physician/physician.css:33` | `.ph-side` | `background` | `var(--panel)` |
| `apps/web/src/features/physician/physician.css:34` | `.ph-side` | `border-left` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:63` | `.ph main p, .ph main small` | `color` | `var(--soft)` |
| `apps/web/src/features/physician/physician.css:77` | `.ph main section` | `background` | `var(--panel)` |
| `apps/web/src/features/physician/physician.css:78` | `.ph main section` | `border` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:84` | `.ph main .ph-side section` | `background` | `var(--rad-bg)` |
| `apps/web/src/features/physician/physician.css:112` | `.ph main button, .ph-dialog button` | `border` | `1px solid #555960` |
| `apps/web/src/features/physician/physician.css:118` | `.ph main button, .ph-dialog button` | `background` | `var(--panel)` |
| `apps/web/src/features/physician/physician.css:119` | `.ph main button, .ph-dialog button` | `color` | `var(--rad-text)` |
| `apps/web/src/features/physician/physician.css:125` | `.ph main button:hover:not(:disabled), .ph main [data-selected="true"], .ph main tr:hover` | `background` | `#232529` |
| `apps/web/src/features/physician/physician.css:129` | `.ph main button.ph-primary, .ph main button.ph-primary:hover:not(:disabled)` | `background` | `var(--rad-accent)` |
| `apps/web/src/features/physician/physician.css:130` | `.ph main button.ph-primary, .ph main button.ph-primary:hover:not(:disabled)` | `color` | `#10151a` |
| `apps/web/src/features/physician/physician.css:134` | `.ph main button.ph-primary:hover:not(:disabled)` | `background` | `#a5d8f8` |
| `apps/web/src/features/physician/physician.css:159` | `.ph main .ph-filters button, .ph-tag, .ph-pending, .ph-good` | `background` | `#33363c` |
| `apps/web/src/features/physician/physician.css:171` | `.ph main button[aria-pressed="true"]` | `border-color` | `var(--rad-accent)` |
| `apps/web/src/features/physician/physician.css:172` | `.ph main button[aria-pressed="true"]` | `background` | `#273646` |
| `apps/web/src/features/physician/physician.css:175` | `.ph-good` | `background` | `#243229` |
| `apps/web/src/features/physician/physician.css:176` | `.ph-good` | `color` | `#a9c5ad` |
| `apps/web/src/features/physician/physician.css:179` | `.ph-pending` | `background` | `#332d24` |
| `apps/web/src/features/physician/physician.css:180` | `.ph-pending` | `color` | `#f5c451` |
| `apps/web/src/features/physician/physician.css:184` | `.ph-warn, .ph-stats section:nth-child(3) strong` | `color` | `#f5c451` |
| `apps/web/src/features/physician/physician.css:192` | `.ph-row + .ph-row, .ph-group + .ph-row` | `border-top` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:207` | `.ph-group` | `color` | `var(--soft)` |
| `apps/web/src/features/physician/physician.css:210` | `.ph-group strong` | `color` | `var(--rad-text)` |
| `apps/web/src/features/physician/physician.css:237` | `.ph-stats section` | `color` | `var(--soft)` |
| `apps/web/src/features/physician/physician.css:240` | `.ph-activity` | `color` | `#a9c5ad` |
| `apps/web/src/features/physician/physician.css:258` | `.ph-stats strong` | `color` | `var(--rad-text)` |
| `apps/web/src/features/physician/physician.css:265` | `.ph-home .ph-stats section:first-child strong` | `color` | `#a9c5ad` |
| `apps/web/src/features/physician/physician.css:270` | `.ph-search, .ph main textarea, .ph-dialog select` | `background` | `var(--panel)` |
| `apps/web/src/features/physician/physician.css:271` | `.ph-search, .ph main textarea, .ph-dialog select` | `border` | `1px solid #555960` |
| `apps/web/src/features/physician/physician.css:297` | `.ph main :is(input, textarea)::placeholder` | `color` | `var(--soft)` |
| `apps/web/src/features/physician/physician.css:315` | `.ph th` | `color` | `var(--soft)` |
| `apps/web/src/features/physician/physician.css:320` | `.ph td` | `border-top` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:342` | `.ph-week > div + div` | `border-top` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:351` | `.ph-week span` | `color` | `var(--soft)` |
| `apps/web/src/features/physician/physician.css:355` | `.ph-week [data-today="true"]` | `color` | `var(--rad-accent)` |
| `apps/web/src/features/physician/physician.css:362` | `.ph main .ph-week button` | `background` | `#222326` |
| `apps/web/src/features/physician/physician.css:367` | `.ph-week i` | `border-top` | `1px dashed var(--rad-accent)` |
| `apps/web/src/features/physician/physician.css:373` | `.ph-scan` | `background` | `#000` |
| `apps/web/src/features/physician/physician.css:381` | `.ph-scan` | `border` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:401` | `.ph-dialog` | `background` | `var(--panel)` |
| `apps/web/src/features/physician/physician.css:404` | `.ph-dialog` | `border` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:408` | `.ph-dialog::backdrop` | `background` | `#000a` |
| `apps/web/src/features/physician/physician.css:435` | `.ph-side` | `border-top` | `var(--edge)` |
| `apps/web/src/features/physician/physician.css:477` | `.ph-week > div:first-child` | `background` | `var(--panel)` |
| `apps/web/src/features/physician/physician.css:493` | `.ph main *` | `color` | `black` |
| `apps/web/src/features/physician/physician.css:494` | `.ph main *` | `background` | `white` |
| `apps/web/src/features/physician/physician.css:511` | `.ph-progress li` | `border-top` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/physician/physician.css:514` | `.ph-progress [aria-current]` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/radiologist/RadiologistPortal.tsx:102` | `1.6 Arial,sans-serif;max-width:800px;margin:40px auto;color:` | `inline or SVG` | `#17212a` |
| `apps/web/src/features/radiologist/RadiologistPortal.tsx:102` | `te-space:pre-wrap;font:inherit}.meta{border-block:1px solid ` | `inline or SVG` | `#ccc` |
| `apps/web/src/features/radiologist/RadiologistPortal.tsx:102` | `;padding:12px 0}footer{margin-top:32px;border-top:1px solid ` | `inline or SVG` | `#ccc` |
| `apps/web/src/features/radiologist/radiologist-portal.css:2` | `.radiologist-portal` | `--rad-bg` | `var(--ds-canvas)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:3` | `.radiologist-portal` | `--rad-side` | `var(--ds-surface)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:4` | `.radiologist-portal` | `--rad-card` | `#191c21` |
| `apps/web/src/features/radiologist/radiologist-portal.css:5` | `.radiologist-portal` | `--rad-line` | `#272c33` |
| `apps/web/src/features/radiologist/radiologist-portal.css:6` | `.radiologist-portal` | `--rad-input` | `#14171b` |
| `apps/web/src/features/radiologist/radiologist-portal.css:7` | `.radiologist-portal` | `--rad-input-line` | `#343b45` |
| `apps/web/src/features/radiologist/radiologist-portal.css:8` | `.radiologist-portal` | `--rad-text` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:9` | `.radiologist-portal` | `--rad-muted` | `#a6adb7` |
| `apps/web/src/features/radiologist/radiologist-portal.css:10` | `.radiologist-portal` | `--rad-accent` | `var(--ds-action-bg)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:11` | `.radiologist-portal` | `--rad-selected` | `#203448` |
| `apps/web/src/features/radiologist/radiologist-portal.css:12` | `.radiologist-portal` | `--rad-selected-line` | `#5086aa` |
| `apps/web/src/features/radiologist/radiologist-portal.css:15` | `.radiologist-portal` | `background` | `var(--rad-bg)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:16` | `.radiologist-portal` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:26` | `.radiologist-portal :is(button, input, select, textarea):focus-visible` | `outline` | `2px solid var(--rad-accent)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:40` | `.radiologist-portal .rad-nav` | `background` | `var(--rad-side)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:41` | `.radiologist-portal .rad-nav` | `border-right` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:65` | `.rad-nav button` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:70` | `.rad-nav nav button.active` | `border-color` | `var(--rad-selected-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:70` | `.rad-nav nav button.active` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:71` | `.rad-nav button:hover` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:73` | `.rad-nav-count` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:80` | `.rad-shift` | `border` | `1px solid #6385a7` |
| `apps/web/src/features/radiologist/radiologist-portal.css:82` | `.rad-shift` | `background` | `#273446` |
| `apps/web/src/features/radiologist/radiologist-portal.css:92` | `.rad-shift p` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:97` | `.radiologist-portal .rad-shift .rad-primary` | `border-color` | `#95c3ed` |
| `apps/web/src/features/radiologist/radiologist-portal.css:99` | `.radiologist-portal .rad-shift .rad-primary` | `background` | `#95c3ed` |
| `apps/web/src/features/radiologist/radiologist-portal.css:109` | `.rad-user` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:114` | `.rad-user small` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:122` | `.rad-avatar` | `background` | `#2c3b4a` |
| `apps/web/src/features/radiologist/radiologist-portal.css:131` | `.rad-page-heading > p` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:135` | `.rad-page-head h1` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:147` | `.rad-head-actions button, .rad-card button, .rad-tabs button` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:149` | `.rad-head-actions button, .rad-card button, .rad-tabs button` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:150` | `.rad-head-actions button, .rad-card button, .rad-tabs button` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:154` | `.rad-card button:hover, .rad-head-actions button:hover, .rad-tabs button:hover` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:156` | `.radiologist-portal .rad-primary` | `border` | `1px solid var(--rad-accent)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:157` | `.radiologist-portal .rad-primary` | `background` | `var(--rad-accent)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:158` | `.radiologist-portal .rad-primary` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:161` | `.radiologist-portal .rad-primary:hover:not(:disabled)` | `background` | `var(--ds-action-bg-hover)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:165` | `.rad-stats section, .rad-card` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:165` | `.rad-stats section, .rad-card` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:168` | `.rad-stats section:nth-child(2) strong, .radiologist-portal .critical` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:169` | `.rad-stats:not(.rad-work-stats) section:nth-child(3) strong` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:170` | `.rad-stats:not(.rad-work-stats) section:nth-child(4) strong` | `color` | `var(--ds-status-success)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:171` | `.rad-stats span` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:183` | `.rad-card p, .rad-card time` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:184` | `.rad-row` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:189` | `.rad-row small` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:205` | `.rad-tabs button.active` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:205` | `.rad-tabs button.active` | `border-color` | `var(--rad-selected-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:213` | `.rad-tabs b` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:214` | `.rad-tabs b` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:219` | `.rad-tabs button.active b` | `background` | `var(--rad-selected-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:219` | `.rad-tabs button.active b` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:223` | `.rad-controls input` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:225` | `.rad-controls input` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:226` | `.rad-controls input` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:244` | `.rad-sort` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:257` | `.rad-sort-menu summary` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:259` | `.rad-sort-menu summary` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:260` | `.rad-sort-menu summary` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:266` | `.rad-sort-menu summary:focus-visible` | `outline` | `2px solid var(--rad-accent)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:276` | `.rad-sort-options` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:278` | `.rad-sort-options` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:279` | `.rad-sort-options` | `box-shadow` | `0 10px 24px #0007` |
| `apps/web/src/features/radiologist/radiologist-portal.css:287` | `.rad-sort-options button` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:291` | `.rad-sort-options button:hover, .rad-sort-options button[aria-pressed="true"]` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:292` | `.rad-sort-options button[aria-pressed="true"]` | `color` | `var(--rad-accent)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:317` | `.radiologist-portal .worklist-pager` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:327` | `.radiologist-portal .worklist-pager .pager-arrow` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:329` | `.radiologist-portal .worklist-pager .pager-arrow` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:330` | `.radiologist-portal .worklist-pager .pager-arrow` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:332` | `.radiologist-portal .worklist-pager .pager-arrow:hover:not(:disabled)` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:335` | `.rad-card th` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:336` | `.rad-card :is(th, td)` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:338` | `.rad-card td small` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:339` | `.rad-card tr.selected` | `background` | `color-mix(in srgb, var(--rad-selected) 58%, var(--rad-card))` |
| `apps/web/src/features/radiologist/radiologist-portal.css:340` | `.rad-card .rad-study-link` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:354` | `.rad-preview dl div` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:355` | `.rad-preview dt, .rad-report dt` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:363` | `.rad-report-list li` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:376` | `.rad-report-list button[aria-current]` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:379` | `.rad-report-meta` | `border-block` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:385` | `.rad-report-details > div` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:387` | `.rad-legal` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:410` | `.rad-card` | `background` | `white` |
| `apps/web/src/features/radiologist/radiologist-portal.css:410` | `.rad-card` | `color` | `black` |
| `apps/web/src/features/radiologist/radiologist-portal.css:416` | `.radiologist-portal.reading-mode .sketch-studio .clinical-panel` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:416` | `.radiologist-portal.reading-mode .sketch-studio .clinical-panel` | `border-left` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.radiologist-portal.reading-mode .clinical-facts>div` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.radiologist-portal.reading-mode .clinical-facts>div` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.radiologist-portal.reading-mode .clinical-facts dt` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-box` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-box textarea` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-box textarea` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-box textarea` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-foot` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-foot button` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-foot button` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-note-foot button` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-sign-summary>div` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-sign-summary>div` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-sign-summary dt` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:417` | `.rad-sign-impression` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:420` | `.rad-assessment-status` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:420` | `.rad-critical-banner` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:420` | `.rad-critical-banner` | `border` | `1px solid #f4b0a8` |
| `apps/web/src/features/radiologist/radiologist-portal.css:420` | `.rad-critical-banner` | `color` | `#f4b0a8` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.rad-report-scans` | `background` | `#000` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.rad-report-scans` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.radiologist-portal .rad-urgency button.active` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.radiologist-portal .rad-urgency button.active` | `border-color` | `var(--rad-selected-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.radiologist-portal .rad-urgency legend` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.radiologist-portal .rad-urgency button` | `background` | `var(--rad-input)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.radiologist-portal .rad-urgency button` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:422` | `.radiologist-portal .rad-urgency button` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:492` | `.rad-table-scroll:focus-visible` | `outline` | `2px solid var(--rad-accent)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:648` | `.rad-preview-scan` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:648` | `.rad-preview-scan` | `background` | `var(--ds-scan)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:649` | `.rad-preview-scan > span` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:651` | `.radiologist-portal .dark-glass .gcal-panel` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:651` | `.radiologist-portal .dark-glass .gcal-panel` | `border-color` | `var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:657` | `.radiologist-portal .sketch-studio-bar` | `background` | `var(--rad-side)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:658` | `.radiologist-portal .sketch-studio-bar` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:663` | `.studio-case-heading p` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:666` | `.studio-rail-label` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:667` | `.studio-brush-radius` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:669` | `.studio-brush-radius strong` | `color` | `var(--rad-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:674` | `.radiologist-portal .cs-tool-palette` | `border-top` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:675` | `.radiologist-portal .cs-tool-palette > summary` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:676` | `.radiologist-portal .cs-tool-palette > summary:focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:681` | `.radiologist-portal .cs-tool-family label` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:685` | `.radiologist-portal .cs-threshold-range input` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:685` | `.radiologist-portal .cs-threshold-range input` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:685` | `.radiologist-portal .cs-threshold-range input` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:686` | `.radiologist-portal .cs-tool-family small` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:713` | `.radiologist-portal .rad-sign-modal` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:714` | `.radiologist-portal .rad-sign-modal` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:724` | `.rad-sign-modal .rad-sign-summary > div` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:756` | `.rad-report-sequences button[aria-pressed="true"]` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:756` | `.rad-report-sequences button[aria-pressed="true"]` | `border-color` | `var(--rad-selected-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:763` | `.rad-review-room` | `background` | `var(--rad-bg)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:764` | `.dark-glass .rad-review-room .sketch-live-bar` | `background` | `var(--rad-bg)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:769` | `.dark-glass .rad-review-room .consult-rail` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:771` | `.dark-glass .rad-review-room .consult-rail` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:776` | `.rad-review-room .with-companion .scan` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:782` | `.rad-review-room .consultation-video-tile` | `border` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:784` | `.rad-review-room .consultation-video-tile` | `background` | `var(--rad-card)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:790` | `.dark-glass .rad-review-room .consultation-video-tile .consultation-participants` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:796` | `.rad-consensus-panel` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:798` | `.rad-consensus-panel p` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:799` | `.consultation-shared-note` | `color` | `var(--muted)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:826` | `.rad-triage small` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:828` | `.rad-triage section>div>div` | `border-left` | `3px solid var(--ds-action-bg)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:829` | `.rad-triage section>div>div:first-child` | `border-color` | `var(--ds-status-critical)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:830` | `.rad-triage section>div>div:nth-child(2)` | `border-color` | `var(--ds-status-warning)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:857` | `.radiologist-portal .gcal-schedule-shell & :is(.gcal-topbar,.gcal-left-col,.gcal-detail-drawer,.gcal-month-view) button` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:858` | `.radiologist-portal .gcal-schedule-shell & :is(.gcal-topbar,.gcal-left-col,.gcal-detail-drawer,.gcal-month-view) button` | `border-radius` | `var(--ds-radius-control)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:860` | `.radiologist-portal .gcal-schedule-shell & :is(.gcal-topbar,.gcal-left-col,.gcal-detail-drawer,.gcal-month-view) button` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:864` | `.radiologist-portal .gcal-schedule-shell & :is(.gcal-topbar,.gcal-left-col,.gcal-month-view) button[aria-pressed=true]` | `background` | `var(--rad-selected)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:865` | `.radiologist-portal .gcal-schedule-shell & :is(.gcal-topbar,.gcal-left-col,.gcal-month-view) button[aria-pressed=true]` | `border-color` | `var(--rad-selected-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:880` | `.radiologist-portal .gcal-schedule-shell & :is(.mini-cal-box,.calendars-box,.gcal-detail-drawer)` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:881` | `.radiologist-portal .gcal-schedule-shell & :is(.mini-cal-box,.calendars-box,.gcal-detail-drawer)` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:897` | `.radiologist-portal .gcal-schedule-shell & .mini-cal-matrix .is-selected` | `border-color` | `var(--rad-selected-line)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:898` | `.radiologist-portal .gcal-schedule-shell & .mini-day.is-out, & .mini-dow` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:905` | `.radiologist-portal .gcal-schedule-shell & .gcal-month-cell` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/radiologist-portal.css:909` | `.radiologist-portal .gcal-schedule-shell & .drawer-meta-row` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/reading-station.css:5` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station, .cx-room .consult-rail)` | `--station-action` | `#96c3ec` |
| `apps/web/src/features/radiologist/reading-station.css:6` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station, .cx-room .consult-rail)` | `--station-edge` | `var(--rad-input-line)` |
| `apps/web/src/features/radiologist/reading-station.css:7` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station, .cx-room .consult-rail)` | `--station-bg` | `var(--ds-canvas-edge)` |
| `apps/web/src/features/radiologist/reading-station.css:8` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station, .cx-room .consult-rail)` | `--station-panel` | `var(--ds-surface-raised)` |
| `apps/web/src/features/radiologist/reading-station.css:9` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station, .cx-room .consult-rail)` | `--station-active` | `color-mix(in srgb, var(--rad-selected) 60%, var(--ds-selected-bg))` |
| `apps/web/src/features/radiologist/reading-station.css:22` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station)` | `background` | `var(--station-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:23` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station)` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:42` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & :is(.sketch-studio-bar, .viewer-layout) button` | `border` | `1px solid var(--station-edge)` |
| `apps/web/src/features/radiologist/reading-station.css:43` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & :is(.sketch-studio-bar, .viewer-layout) button` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:46` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & :is(.sketch-studio-bar, .viewer-layout) button` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:54` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & :is(.sketch-studio-bar, .viewer-layout) button:not(:disabled):hover` | `background-color` | `var(--ds-selected-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:55` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & :is(.sketch-studio-bar, .viewer-layout) button:not(:disabled):hover` | `border-color` | `var(--ds-control-border)` |
| `apps/web/src/features/radiologist/reading-station.css:57` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & :is(.sketch-studio-bar, .viewer-layout) button:disabled` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:59` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & :is(.sketch-studio-bar, .viewer-layout) :is(button, summary, input, select, textarea):focus-visible` | `outline` | `2px solid var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:63` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer-layout :is(button[aria-pressed="true"], button[aria-expanded="true"])` | `background` | `var(--station-active)` |
| `apps/web/src/features/radiologist/reading-station.css:64` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer-layout :is(button[aria-pressed="true"], button[aria-expanded="true"])` | `border-color` | `var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:65` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer-layout :is(button[aria-pressed="true"], button[aria-expanded="true"])` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:81` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sketch-studio-bar` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:82` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sketch-studio-bar` | `background` | `var(--station-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:96` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sketch-studio-bar .priority.critical` | `background` | `var(--ds-status-critical-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:102` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .studio-meta > span` | `border-left` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/reading-station.css:109` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .studio-meta small` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:112` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .studio-deadline` | `border-right` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/reading-station.css:114` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sketch-studio-bar .station-next` | `border-color` | `var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:152` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sketch-tools-rail` | `background` | `var(--station-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:153` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sketch-tools-rail` | `border-right` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:184` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .station-flyout` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/radiologist/reading-station.css:186` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .station-flyout` | `background` | `var(--station-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:187` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .station-flyout` | `box-shadow` | `0 8px 22px rgb(0 0 0 / 0.45)` |
| `apps/web/src/features/radiologist/reading-station.css:191` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .station-flyout small` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:198` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer` | `background` | `var(--ds-scan)` |
| `apps/web/src/features/radiologist/reading-station.css:209` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer-toolbar, & .slice-control` | `background` | `var(--station-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:211` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer-toolbar, & .slice-control` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:236` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer-toolbar :is(input[type="number"], select)` | `background` | `var(--station-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:239` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .viewer-toolbar :is(input[type="number"], select)` | `border` | `1px solid var(--station-edge)` |
| `apps/web/src/features/radiologist/reading-station.css:250` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sequence-tabs.force-visible` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:251` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .sequence-tabs [aria-selected="true"]` | `border-color` | `var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:260` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .scan-grid` | `background` | `var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:265` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .scan-grid .scan` | `background` | `var(--ds-scan)` |
| `apps/web/src/features/radiologist/reading-station.css:273` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .scan .sequence-label` | `background` | `var(--ds-scan)` |
| `apps/web/src/features/radiologist/reading-station.css:275` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .scan-hud, & .scan-side` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:280` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .slice-control` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:290` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel` | `background` | `var(--station-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:291` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel` | `border-left` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:295` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .station-metrics` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:309` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-facts dt` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:317` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-facts dd` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:334` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-note-gap, & .note-narrow-summary > span` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/radiologist/reading-station.css:352` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .findings .rad-note-line` | `border-bottom` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:370` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-note-line-value.needs-review` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/radiologist/reading-station.css:374` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-note-line-label` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:378` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel .rad-add-finding` | `color` | `var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:380` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-note-technique` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:388` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-review-field` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:390` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-aspects` | `border` | `1px solid var(--station-edge)` |
| `apps/web/src/features/radiologist/reading-station.css:401` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-line-editor :is(textarea, select, input:not([type="checkbox"])), & .rad-critical-card textarea` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/radiologist/reading-station.css:402` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-line-editor :is(textarea, select, input:not([type="checkbox"])), & .rad-critical-card textarea` | `background` | `var(--station-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:403` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-line-editor :is(textarea, select, input:not([type="checkbox"])), & .rad-critical-card textarea` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:406` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-note-stale` | `background` | `var(--ds-status-warning-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:406` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-note-stale` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/radiologist/reading-station.css:414` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .station-recommendation` | `border` | `2px solid var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:416` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .station-recommendation` | `background` | `var(--station-active)` |
| `apps/web/src/features/radiologist/reading-station.css:425` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-note-conflict` | `color` | `var(--ds-status-warning)` |
| `apps/web/src/features/radiologist/reading-station.css:433` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-card` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/reading-station.css:434` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-card` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:435` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-card` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/radiologist/reading-station.css:439` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-card.is-detected` | `border-color` | `#F2555A` |
| `apps/web/src/features/radiologist/reading-station.css:440` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-card.is-detected` | `background` | `#1F2126` |
| `apps/web/src/features/radiologist/reading-station.css:441` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-card.is-detected` | `color` | `#F1F2EF` |
| `apps/web/src/features/radiologist/reading-station.css:443` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-card.is-sent` | `border-color` | `var(--ds-status-success)` |
| `apps/web/src/features/radiologist/reading-station.css:453` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-meta strong` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:454` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-badge` | `color` | `#FF8589` |
| `apps/web/src/features/radiologist/reading-station.css:455` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-error` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/radiologist/reading-station.css:456` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-receipt` | `color` | `var(--ds-status-success)` |
| `apps/web/src/features/radiologist/reading-station.css:462` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .rad-critical-meta` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/radiologist/reading-station.css:473` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel .rad-critical-notify:not(:disabled)` | `background` | `#CD2B31` |
| `apps/web/src/features/radiologist/reading-station.css:474` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel .rad-critical-notify:not(:disabled)` | `border-color` | `#CD2B31` |
| `apps/web/src/features/radiologist/reading-station.css:475` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel .rad-critical-notify:not(:disabled)` | `color` | `#FFFFFF` |
| `apps/web/src/features/radiologist/reading-station.css:478` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel .rad-critical-notify:not(:disabled):hover` | `background` | `color-mix(in srgb, #CD2B31 88%, black)` |
| `apps/web/src/features/radiologist/reading-station.css:482` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel .rad-critical-dismiss` | `color` | `#B4BAC5` |
| `apps/web/src/features/radiologist/reading-station.css:486` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .clinical-panel .rad-critical-dismiss:not(:disabled):hover` | `color` | `#F1F2EF` |
| `apps/web/src/features/radiologist/reading-station.css:498` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock` | `background` | `var(--station-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:499` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/radiologist/reading-station.css:505` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock .rad-note-foot > span, & .review-dock-status` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/radiologist/reading-station.css:511` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock-status` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/radiologist/reading-station.css:520` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock .primary-button` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/radiologist/reading-station.css:521` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock .primary-button` | `background` | `var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:526` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock .primary-button:not(:disabled):hover` | `background` | `var(--ds-action-bg-hover)` |
| `apps/web/src/features/radiologist/reading-station.css:527` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .review-dock .primary-button:disabled` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/features/radiologist/reading-station.css:549` | `:is(.radiologist-portal.reading-mode .workspace.sketch-studio, .cx-room .cx-station) & .note-narrow-summary button` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/radiologist/reading-station.css:622` | `.cx-room .consult-rail .rad-note-editor, .rad-note-box, .rad-note-boxes` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:629` | `.cx-room .consult-rail h3` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:645` | `.cx-room .consult-rail .findings .rad-note-line` | `border-bottom` | `1px solid var(--rad-line, var(--ds-divider))` |
| `apps/web/src/features/radiologist/reading-station.css:659` | `.cx-room .consult-rail .rad-note-line-value` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:673` | `.cx-room .consult-rail .rad-note-line-value:hover` | `background-color` | `var(--ds-selected-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:677` | `.cx-room .consult-rail .rad-note-line-value.needs-review` | `color` | `var(--ds-amber)` |
| `apps/web/src/features/radiologist/reading-station.css:683` | `.cx-room .consult-rail .rad-note-line-label` | `color` | `var(--rad-muted, var(--ds-text-secondary))` |
| `apps/web/src/features/radiologist/reading-station.css:704` | `.cx-room .consult-rail .rad-add-finding, .rad-note-reset` | `color` | `var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:732` | `.cx-room .consult-rail .rad-line-editor textarea, .rad-critical-card textarea` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/radiologist/reading-station.css:733` | `.cx-room .consult-rail .rad-line-editor textarea, .rad-critical-card textarea` | `background` | `var(--station-bg)` |
| `apps/web/src/features/radiologist/reading-station.css:734` | `.cx-room .consult-rail .rad-line-editor textarea, .rad-critical-card textarea` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:741` | `.cx-room .consult-rail .station-recommendation` | `border` | `2px solid var(--station-action)` |
| `apps/web/src/features/radiologist/reading-station.css:743` | `.cx-room .consult-rail .station-recommendation` | `background` | `var(--station-active)` |
| `apps/web/src/features/radiologist/reading-station.css:758` | `.cx-room .consult-rail .rad-critical-card` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/radiologist/reading-station.css:759` | `.cx-room .consult-rail .rad-critical-card` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:760` | `.cx-room .consult-rail .rad-critical-card` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/radiologist/reading-station.css:765` | `.cx-room .consult-rail .rad-critical-card.is-detected` | `border-color` | `#F2555A` |
| `apps/web/src/features/radiologist/reading-station.css:766` | `.cx-room .consult-rail .rad-critical-card.is-detected` | `background` | `#1F2126` |
| `apps/web/src/features/radiologist/reading-station.css:767` | `.cx-room .consult-rail .rad-critical-card.is-detected` | `color` | `#F1F2EF` |
| `apps/web/src/features/radiologist/reading-station.css:771` | `.cx-room .consult-rail .rad-critical-card.is-sent` | `border-color` | `var(--ds-status-success)` |
| `apps/web/src/features/radiologist/reading-station.css:782` | `.cx-room .consult-rail .rad-critical-badge` | `color` | `#FF8589` |
| `apps/web/src/features/radiologist/reading-station.css:783` | `.cx-room .consult-rail .rad-critical-error` | `color` | `var(--ds-status-critical)` |
| `apps/web/src/features/radiologist/reading-station.css:784` | `.cx-room .consult-rail .rad-critical-receipt` | `color` | `var(--ds-status-success)` |
| `apps/web/src/features/radiologist/reading-station.css:786` | `.cx-room .consult-rail .rad-critical-meta` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/radiologist/reading-station.css:794` | `.cx-room .consult-rail .rad-critical-trigger, .rad-critical-notify, .rad-critical-dismiss` | `border` | `1px solid var(--station-edge)` |
| `apps/web/src/features/radiologist/reading-station.css:795` | `.cx-room .consult-rail .rad-critical-trigger, .rad-critical-notify, .rad-critical-dismiss` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:797` | `.cx-room .consult-rail .rad-critical-trigger, .rad-critical-notify, .rad-critical-dismiss` | `color` | `var(--ds-text)` |
| `apps/web/src/features/radiologist/reading-station.css:803` | `.cx-room .consult-rail .rad-critical-notify:not(:disabled)` | `background` | `#CD2B31` |
| `apps/web/src/features/radiologist/reading-station.css:804` | `.cx-room .consult-rail .rad-critical-notify:not(:disabled)` | `border-color` | `#CD2B31` |
| `apps/web/src/features/radiologist/reading-station.css:805` | `.cx-room .consult-rail .rad-critical-notify:not(:disabled)` | `color` | `#FFFFFF` |
| `apps/web/src/features/radiologist/reading-station.css:810` | `.cx-room .consult-rail .rad-critical-dismiss` | `color` | `#B4BAC5` |
| `apps/web/src/features/radiologist/reading-station.css:820` | `.cx-room .consult-rail .rad-note-foot` | `border-top` | `1px solid var(--rad-line, var(--ds-divider))` |
| `apps/web/src/features/radiologist/reading-station.css:821` | `.cx-room .consult-rail .rad-note-foot` | `color` | `var(--rad-muted, var(--ds-text-secondary))` |
| `apps/web/src/features/radiologist/reading-station.css:832` | `.cx-room .consult-rail .rad-note-foot button` | `border` | `1px solid var(--station-edge)` |
| `apps/web/src/features/radiologist/reading-station.css:833` | `.cx-room .consult-rail .rad-note-foot button` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/features/radiologist/reading-station.css:835` | `.cx-room .consult-rail .rad-note-foot button` | `color` | `var(--ds-text)` |
| `apps/web/src/features/shared/clinical-charts.css:52` | `.clinical-pair > section` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/shared/clinical-charts.css:53` | `.clinical-pair > section` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/shared/clinical-charts.css:74` | `.dashboard-row :is(td, th)` | `border-bottom` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/shared/report-correspondence.css:3` | `.report-thread article` | `border-top` | `1px solid var(--rad-line)` |
| `apps/web/src/features/shared/report-correspondence.css:9` | `.report-thread article small` | `color` | `var(--rad-muted)` |
| `apps/web/src/features/shared/report-correspondence.css:17` | `.radiologist-portal .report-thread textarea` | `background` | `var(--rad-input)` |
| `apps/web/src/features/shared/report-correspondence.css:18` | `.radiologist-portal .report-thread textarea` | `color` | `var(--rad-text)` |
| `apps/web/src/features/shared/report-correspondence.css:19` | `.radiologist-portal .report-thread textarea` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/shared/report-correspondence.css:27` | `.radiologist-portal .report-thread button` | `color` | `var(--rad-text)` |
| `apps/web/src/features/shared/report-correspondence.css:28` | `.radiologist-portal .report-thread button` | `background` | `var(--rad-card)` |
| `apps/web/src/features/shared/report-correspondence.css:29` | `.radiologist-portal .report-thread button` | `border` | `1px solid var(--rad-input-line)` |
| `apps/web/src/features/shared/report-correspondence.css:33` | `.radiologist-portal .report-thread button:hover:not(:disabled)` | `border-color` | `var(--rad-accent)` |
| `apps/web/src/features/shared/strokeseg-mark.svg:2` | ` <circle cx="20" cy="20" r="18" stroke="` | `inline or SVG` | `#7CC4F2` |
| `apps/web/src/features/shared/strokeseg-mark.svg:3` | ` <circle cx="20" cy="20" r="11.5" stroke="` | `inline or SVG` | `#7CC4F2` |
| `apps/web/src/features/shared/strokeseg-mark.svg:4` | ` <path d="M20 8.5v23" stroke="` | `inline or SVG` | `#7CC4F2` |
| `apps/web/src/features/shared/strokeseg-mark.svg:5` | ` <circle cx="25.5" cy="17.5" r="3.5" fill="` | `inline or SVG` | `#7CC4F2` |
| `apps/web/src/features/shared/week-grid.css:7` | `.week-scroll` | `border` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/shared/week-grid.css:9` | `.week-scroll` | `background` | `var(--ds-surface)` |
| `apps/web/src/features/shared/week-grid.css:22` | `.week-date, .week-hour` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/features/shared/week-grid.css:29` | `.week-table .week-date` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/shared/week-grid.css:37` | `.week-day` | `border-left` | `1px solid var(--ds-divider)` |
| `apps/web/src/features/shared/week-grid.css:38` | `.week-day` | `background` | `repeating-linear-gradient(transparent 0 79px, var(--ds-divider) 79px 80px)` |
| `apps/web/src/features/shared/week-grid.css:52` | `.week-scroll .week-table .week-entry` | `background` | `var(--ds-surface-raised)` |
| `apps/web/src/features/shared/week-grid.css:53` | `.week-scroll .week-table .week-entry` | `border` | `1px solid var(--ds-control-border)` |
| `apps/web/src/features/shared/week-grid.css:55` | `.week-scroll .week-table .week-entry` | `color` | `var(--ds-text)` |
| `apps/web/src/features/shared/week-grid.css:60` | `.week-scroll .week-table [aria-pressed="true"]` | `background` | `var(--ds-selected-bg)` |
| `apps/web/src/features/shared/week-grid.css:61` | `.week-scroll .week-table [aria-pressed="true"]` | `border-color` | `var(--ds-action-bg)` |
| `apps/web/src/features/shared/week-grid.css:62` | `.week-scroll .week-table [aria-pressed="true"]` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/features/viewer/CornerstoneMaskViewer.tsx:504` | ` const contourColor = overlayColor("--mask-contour", "` | `inline or SVG` | `#61b8be` |
| `apps/web/src/features/viewer/CornerstoneMaskViewer.tsx:505` | ` const rimColor = overlayColor("--mask-rim", "` | `inline or SVG` | `#57969b` |
| `apps/web/src/features/viewer/CornerstoneMaskViewer.tsx:506` | ` const previousMaskColor = overlayColor("--muted", "` | `inline or SVG` | `#a8b1b7` |
| `apps/web/src/styles/00-token-and-base.css:4` | `:root` | `--bg` | `var(--ds-canvas)` |
| `apps/web/src/styles/00-token-and-base.css:5` | `:root` | `--surface` | `var(--ds-surface)` |
| `apps/web/src/styles/00-token-and-base.css:6` | `:root` | `--surface-raised` | `var(--ds-surface-raised)` |
| `apps/web/src/styles/00-token-and-base.css:7` | `:root` | `--scan-bg` | `var(--ds-scan)` |
| `apps/web/src/styles/00-token-and-base.css:8` | `:root` | `--ink` | `var(--ds-text)` |
| `apps/web/src/styles/00-token-and-base.css:9` | `:root` | `--muted` | `var(--ds-text-secondary)` |
| `apps/web/src/styles/00-token-and-base.css:10` | `:root` | `--line` | `var(--ds-divider)` |
| `apps/web/src/styles/00-token-and-base.css:11` | `:root` | `--line-strong` | `var(--ds-control-border)` |
| `apps/web/src/styles/00-token-and-base.css:12` | `:root` | `--action-bg` | `var(--ds-action-bg)` |
| `apps/web/src/styles/00-token-and-base.css:13` | `:root` | `--action-hover` | `var(--ds-action-bg-hover)` |
| `apps/web/src/styles/00-token-and-base.css:14` | `:root` | `--action-ink` | `var(--ds-action-ink)` |
| `apps/web/src/styles/00-token-and-base.css:15` | `:root` | `--accent` | `var(--ds-action-bg)` |
| `apps/web/src/styles/00-token-and-base.css:16` | `:root` | `--active-bg` | `var(--ds-selected-bg)` |
| `apps/web/src/styles/00-token-and-base.css:17` | `:root` | `--mask-contour` | `var(--ds-mask-contour)` |
| `apps/web/src/styles/00-token-and-base.css:18` | `:root` | `--mask-rim` | `var(--ds-mask-rim)` |
| `apps/web/src/styles/00-token-and-base.css:19` | `:root` | `--status-critical` | `var(--ds-status-critical)` |
| `apps/web/src/styles/00-token-and-base.css:20` | `:root` | `--status-critical-bg` | `var(--ds-status-critical-bg)` |
| `apps/web/src/styles/00-token-and-base.css:21` | `:root` | `--status-warning` | `var(--ds-status-warning)` |
| `apps/web/src/styles/00-token-and-base.css:22` | `:root` | `--status-warning-bg` | `var(--ds-status-warning-bg)` |
| `apps/web/src/styles/00-token-and-base.css:23` | `:root` | `--scrim` | `rgb(0 0 0 / 68%)` |
| `apps/web/src/styles/00-token-and-base.css:24` | `:root` | `--status-success` | `var(--ds-status-success)` |
| `apps/web/src/styles/00-token-and-base.css:25` | `:root` | `--status-success-bg` | `var(--ds-status-success-bg)` |
| `apps/web/src/styles/00-token-and-base.css:28` | `:root` | `--navy` | `var(--ds-canvas)` |
| `apps/web/src/styles/00-token-and-base.css:29` | `:root` | `--navy-2` | `var(--ds-surface)` |
| `apps/web/src/styles/00-token-and-base.css:30` | `:root` | `--white` | `var(--ds-surface)` |
| `apps/web/src/styles/00-token-and-base.css:31` | `:root` | `--line-soft` | `var(--ds-divider)` |
| `apps/web/src/styles/00-token-and-base.css:32` | `:root` | `--blue` | `var(--ds-action-bg)` |
| `apps/web/src/styles/00-token-and-base.css:33` | `:root` | `--blue-dark` | `var(--ds-action-bg-hover)` |
| `apps/web/src/styles/00-token-and-base.css:34` | `:root` | `--red` | `var(--ds-status-critical)` |
| `apps/web/src/styles/00-token-and-base.css:35` | `:root` | `--amber` | `var(--ds-status-warning)` |
| `apps/web/src/styles/00-token-and-base.css:36` | `:root` | `--status-neutral` | `var(--ds-text-secondary)` |
| `apps/web/src/styles/00-token-and-base.css:37` | `:root` | `--status-neutral-bg` | `var(--ds-surface)` |
| `apps/web/src/styles/00-token-and-base.css:38` | `:root` | `--status-neutral-line` | `var(--ds-divider)` |
| `apps/web/src/styles/00-token-and-base.css:39` | `:root` | `--status-info` | `var(--ds-action-bg)` |
| `apps/web/src/styles/00-token-and-base.css:40` | `:root` | `--status-info-bg` | `var(--ds-selected-bg)` |
| `apps/web/src/styles/00-token-and-base.css:41` | `:root` | `--status-info-line` | `var(--ds-control-border)` |
| `apps/web/src/styles/00-token-and-base.css:42` | `:root` | `--status-warning-line` | `var(--ds-control-border)` |
| `apps/web/src/styles/00-token-and-base.css:43` | `:root` | `--status-critical-line` | `var(--ds-control-border)` |
| `apps/web/src/styles/00-token-and-base.css:44` | `:root` | `--sidebar-bg` | `var(--ds-canvas)` |
| `apps/web/src/styles/00-token-and-base.css:45` | `:root` | `--sidebar-ink` | `var(--ds-text)` |
| `apps/web/src/styles/00-token-and-base.css:46` | `:root` | `--font-sans` | `var(--ds-font-sans)` |
| `apps/web/src/styles/00-token-and-base.css:47` | `:root` | `--font-display` | `var(--ds-font-sans)` |
| `apps/web/src/styles/00-token-and-base.css:48` | `:root` | `--font-mono` | `var(--ds-font-sans)` |
| `apps/web/src/styles/00-token-and-base.css:57` | `:root` | `--radius-sm` | `var(--ds-radius-control)` |
| `apps/web/src/styles/00-token-and-base.css:59` | `:root` | `--radius-panel` | `var(--ds-radius-panel)` |
| `apps/web/src/styles/00-token-and-base.css:63` | `:root` | `--space-1` | `var(--ds-space-4)` |
| `apps/web/src/styles/00-token-and-base.css:64` | `:root` | `--space-2` | `var(--ds-space-8)` |
| `apps/web/src/styles/00-token-and-base.css:65` | `:root` | `--space-3` | `var(--ds-space-12)` |
| `apps/web/src/styles/00-token-and-base.css:66` | `:root` | `--space-4` | `var(--ds-space-16)` |
| `apps/web/src/styles/00-token-and-base.css:67` | `:root` | `--space-5` | `calc(var(--ds-space-16) + var(--ds-space-4))` |
| `apps/web/src/styles/00-token-and-base.css:68` | `:root` | `--space-6` | `var(--ds-space-24)` |
| `apps/web/src/styles/00-token-and-base.css:87` | `:root` | `--control-h` | `var(--ds-control-min)` |
| `apps/web/src/styles/00-token-and-base.css:93` | `` | `--font-sans` | `var(--ds-font-sans)` |
| `apps/web/src/styles/00-token-and-base.css:94` | `` | `--font-display` | `var(--ds-font-sans)` |
| `apps/web/src/styles/00-token-and-base.css:95` | `` | `--default-font-family` | `var(--ds-font-sans)` |
| `apps/web/src/styles/00-token-and-base.css:108` | `::selection` | `color` | `var(--ds-action-ink)` |
| `apps/web/src/styles/00-token-and-base.css:109` | `::selection` | `background` | `var(--ds-action-bg)` |
| `apps/web/src/styles/00-token-and-base.css:112` | `:focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/styles/00-token-and-base.css:119` | `body` | `color` | `var(--ds-text)` |
| `apps/web/src/styles/00-token-and-base.css:120` | `body` | `background` | `var(--ds-canvas)` |
| `apps/web/src/styles/00-token-and-base.css:179` | `.app-loading` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/styles/01-components.css:10` | `.sidebar` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:11` | `.sidebar` | `background` | `var(--navy)` |
| `apps/web/src/styles/01-components.css:12` | `.sidebar` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:21` | `.brand` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:30` | `.brand-mark` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/01-components.css:31` | `.brand-mark` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:32` | `.brand-mark` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:37` | `.brand strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:43` | `.brand strong span` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:49` | `.brand small` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:65` | `.workspace-label span` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:74` | `.workspace-label strong` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/01-components.css:75` | `.workspace-label strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:76` | `.workspace-label strong` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:93` | `.side-nav button` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:95` | `.side-nav button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/01-components.css:104` | `.side-nav button:hover` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:105` | `.side-nav button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/01-components.css:109` | `.side-nav button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:110` | `.side-nav button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/01-components.css:125` | `.side-nav button b` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:126` | `.side-nav button b` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/01-components.css:127` | `.side-nav button b` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/01-components.css:138` | `.side-nav button i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/01-components.css:144` | `.side-divider` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:156` | `.safety-note` | `color` | `var(--muted)` |
| `apps/web/src/styles/01-components.css:157` | `.safety-note` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:159` | `.safety-note` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:173` | `.safety-note strong` | `color` | `var(--muted)` |
| `apps/web/src/styles/01-components.css:178` | `.safety-note span` | `color` | `var(--muted)` |
| `apps/web/src/styles/01-components.css:189` | `.sidebar-user` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:191` | `.sidebar-user` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:203` | `.avatar` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:204` | `.avatar` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:228` | `.sidebar-user small` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:241` | `.topbar` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:255` | `.topbar-title span` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:272` | `.service-pill` | `color` | `var(--status-info)` |
| `apps/web/src/styles/01-components.css:273` | `.service-pill` | `border` | `1px solid var(--status-info-line)` |
| `apps/web/src/styles/01-components.css:275` | `.service-pill` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/01-components.css:287` | `.service-pill i, .last-update i, .live-label i` | `background` | `var(--status-info)` |
| `apps/web/src/styles/01-components.css:291` | `.service-pill.stopped` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:292` | `.service-pill.stopped` | `border-color` | `var(--status-critical-line)` |
| `apps/web/src/styles/01-components.css:293` | `.service-pill.stopped` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/01-components.css:297` | `.service-pill.stopped i` | `background` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:306` | `.service-pill.paused, .service-pill.connecting` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/01-components.css:307` | `.service-pill.paused, .service-pill.connecting` | `border-color` | `var(--status-warning-line)` |
| `apps/web/src/styles/01-components.css:308` | `.service-pill.paused, .service-pill.connecting` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/01-components.css:313` | `.service-pill.paused i, .service-pill.connecting i` | `background` | `var(--status-warning)` |
| `apps/web/src/styles/01-components.css:323` | `.role-control > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:335` | `.role-switcher` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:336` | `.role-switcher` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/01-components.css:337` | `.role-switcher` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:343` | `.role-switcher button` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:345` | `.role-switcher button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/01-components.css:365` | `.role-switcher button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:366` | `.role-switcher button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/01-components.css:367` | `.role-switcher button.active` | `box-shadow` | `inset 0 0 0 1px var(--accent)` |
| `apps/web/src/styles/01-components.css:379` | `.icon-button, .menu-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:380` | `.icon-button, .menu-button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:381` | `.icon-button, .menu-button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/01-components.css:382` | `.icon-button, .menu-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:395` | `.notification-button span` | `border` | `2px solid var(--line-strong)` |
| `apps/web/src/styles/01-components.css:397` | `.notification-button span` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:414` | `.page-intro > div:first-child > span, .section-kicker` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:423` | `.page-intro h1` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:430` | `.page-intro p` | `color` | `var(--muted)` |
| `apps/web/src/styles/01-components.css:454` | `.primary-button` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/01-components.css:455` | `.primary-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/01-components.css:460` | `.secondary-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:461` | `.secondary-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/01-components.css:462` | `.secondary-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:466` | `.danger-button` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:467` | `.danger-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/01-components.css:468` | `.danger-button` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/01-components.css:472` | `.danger-button.resume` | `color` | `var(--status-info)` |
| `apps/web/src/styles/01-components.css:473` | `.danger-button.resume` | `border-color` | `var(--status-info-line)` |
| `apps/web/src/styles/01-components.css:474` | `.danger-button.resume` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/01-components.css:483` | `.text-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:494` | `.text-button:hover` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:535` | `.metric-card` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:536` | `.metric-card` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:549` | `.metric-icon.red` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:550` | `.metric-icon.red` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/01-components.css:554` | `.metric-icon.blue, .metric-icon.green` | `color` | `var(--status-info)` |
| `apps/web/src/styles/01-components.css:555` | `.metric-icon.blue, .metric-icon.green` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/01-components.css:558` | `.metric-icon.violet` | `color` | `var(--status-neutral)` |
| `apps/web/src/styles/01-components.css:559` | `.metric-icon.violet` | `background` | `var(--status-neutral-bg)` |
| `apps/web/src/styles/01-components.css:562` | `.metric-icon.amber` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/01-components.css:563` | `.metric-icon.amber` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/01-components.css:577` | `.metric-card > div > strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:583` | `.metric-card > div > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:590` | `.metric-card small` | `color` | `var(--muted)` |
| `apps/web/src/styles/01-components.css:595` | `.panel` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:596` | `.panel` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:605` | `.panel-head` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/01-components.css:623` | `.live-label, .last-update` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:633` | `.table-tools` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/01-components.css:643` | `.search-field` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:644` | `.search-field` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:646` | `.search-field` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:657` | `.search-field input` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:674` | `.filter-tabs button` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:676` | `.filter-tabs button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/01-components.css:682` | `.filter-tabs button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:683` | `.filter-tabs button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/01-components.css:692` | `.filter-tabs button span` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:693` | `.filter-tabs button span` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:707` | `.processing-study` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:708` | `.processing-study` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/01-components.css:709` | `.processing-study` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:713` | `.processing-study.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/01-components.css:717` | `.processing-study.critical` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:718` | `.processing-study.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/01-components.css:728` | `.processing-pulse` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:729` | `.processing-pulse` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:733` | `.processing-study.warning .processing-pulse` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/01-components.css:734` | `.processing-study.warning .processing-pulse` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/01-components.css:738` | `.processing-study.critical .processing-pulse` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:739` | `.processing-study.critical .processing-pulse` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/01-components.css:754` | `.processing-study small` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:760` | `.processing-stage` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:771` | `.processing-timer span` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:785` | `.priority` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/01-components.css:796` | `.priority.critical` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:797` | `.priority.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/01-components.css:800` | `.priority.critical i` | `background` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:803` | `.priority.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/01-components.css:806` | `.priority.warning i` | `background` | `var(--status-warning)` |
| `apps/web/src/styles/01-components.css:809` | `.priority.normal` | `color` | `var(--status-neutral)` |
| `apps/web/src/styles/01-components.css:810` | `.priority.normal` | `background` | `var(--status-neutral-bg)` |
| `apps/web/src/styles/01-components.css:813` | `.priority.normal i` | `background` | `var(--status-neutral)` |
| `apps/web/src/styles/01-components.css:822` | `.case-identity strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:827` | `.case-identity small` | `color` | `var(--muted)` |
| `apps/web/src/styles/01-components.css:838` | `.sla.urgent` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/01-components.css:848` | `.empty-state strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:869` | `.info-strip` | `color` | `var(--status-info)` |
| `apps/web/src/styles/01-components.css:870` | `.info-strip` | `border` | `1px solid var(--status-info-line)` |
| `apps/web/src/styles/01-components.css:871` | `.info-strip` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/01-components.css:872` | `.info-strip` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/01-components.css:877` | `.info-strip.neutral` | `color` | `var(--status-neutral)` |
| `apps/web/src/styles/01-components.css:878` | `.info-strip.neutral` | `border-color` | `var(--status-neutral-line)` |
| `apps/web/src/styles/01-components.css:879` | `.info-strip.neutral` | `background` | `var(--status-neutral-bg)` |
| `apps/web/src/styles/01-components.css:898` | `.sign-summary span` | `color` | `var(--muted)` |
| `apps/web/src/styles/01-components.css:908` | `.form-label` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:918` | `.form-label input, .form-label textarea` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:919` | `.form-label input, .form-label textarea` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/01-components.css:920` | `.form-label input, .form-label textarea` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/01-components.css:922` | `.form-label input, .form-label textarea` | `background` | `var(--surface)` |
| `apps/web/src/styles/01-components.css:935` | `.confirm-check` | `color` | `var(--ink)` |
| `apps/web/src/styles/01-components.css:941` | `.confirm-check input` | `accent-color` | `var(--blue)` |
| `apps/web/src/styles/01-components.css:947` | `.modal-foot` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:12` | `.workspace-top` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:13` | `.workspace-top` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:22` | `.back-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:24` | `.back-button` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:48` | `.workspace-breadcrumb` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:56` | `.workspace-breadcrumb button` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/02-layout-and-workspace.css:65` | `.workspace-breadcrumb [aria-current="page"]` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:86` | `.workspace-identity > span:last-child` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:109` | `.sla-clock` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:110` | `.sla-clock` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:129` | `.viewer-layout` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:137` | `.viewer` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:146` | `.viewer-toolbar` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:147` | `.viewer-toolbar` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:148` | `.viewer-toolbar` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:159` | `.viewer-sync-label` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:184` | `.sequence-tabs` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:185` | `.sequence-tabs` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:191` | `.sequence-tabs button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:192` | `.sequence-tabs button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:193` | `.sequence-tabs button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:194` | `.sequence-tabs button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:201` | `.sequence-tabs button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:202` | `.sequence-tabs button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/02-layout-and-workspace.css:203` | `.sequence-tabs button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:215` | `.viewport-layout-toggle button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:216` | `.viewport-layout-toggle button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:217` | `.viewport-layout-toggle button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:218` | `.viewport-layout-toggle button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:225` | `.viewport-layout-toggle button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:226` | `.viewport-layout-toggle button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/02-layout-and-workspace.css:227` | `.viewport-layout-toggle button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:265` | `.scan` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:266` | `.scan` | `background` | `var(--scan-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:284` | `.cs-viewer-status` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:301` | `.cs-brush-overlay` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:302` | `.cs-brush-overlay` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:318` | `.sequence-label` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:319` | `.sequence-label` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:320` | `.sequence-label` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:321` | `.sequence-label` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:333` | `.scan > small` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:352` | `.scan-hud` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:390` | `.crosshair-x, .crosshair-y` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:414` | `.edit-ring` | `border` | `1px dashed var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:424` | `.slice-control` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:425` | `.slice-control` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:426` | `.slice-control` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:439` | `.slice-control button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:440` | `.slice-control button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:441` | `.slice-control button` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:442` | `.slice-control button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:451` | `.edit-tools` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:452` | `.edit-tools` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:453` | `.edit-tools` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:466` | `.edit-tools button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:467` | `.edit-tools button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:468` | `.edit-tools button` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:469` | `.edit-tools button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:474` | `.edit-tools button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:475` | `.edit-tools button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/02-layout-and-workspace.css:476` | `.edit-tools button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:488` | `.edit-tools input` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:489` | `.edit-tools input` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:490` | `.edit-tools input` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:492` | `.edit-tools input` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:504` | `.clinical-panel` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:505` | `.clinical-panel` | `background` | `var(--white)` |
| `apps/web/src/styles/02-layout-and-workspace.css:506` | `.clinical-panel` | `border-left` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:511` | `.clinical-section` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/02-layout-and-workspace.css:539` | `.section-title > span, .impression-label` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:550` | `.section-title b, .section-title em` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/02-layout-and-workspace.css:551` | `.section-title b, .section-title em` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:552` | `.section-title b, .section-title em` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:569` | `.patient-summary dt` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:573` | `.patient-summary dd` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:580` | `.volume-result` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/02-layout-and-workspace.css:581` | `.volume-result` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/02-layout-and-workspace.css:588` | `.volume-result span` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:595` | `.volume-result strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:600` | `.volume-result small` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:624` | `.measurement-grid span` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:630` | `.measurement-grid strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:635` | `.measurement-grid strong.good` | `color` | `var(--status-info)` |
| `apps/web/src/styles/02-layout-and-workspace.css:643` | `.empty-mask-warning` | `border-left` | `3px solid var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:645` | `.empty-mask-warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:660` | `.empty-mask-warning span` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:667` | `.ai-finding` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:675` | `.ai-suggestion` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/02-layout-and-workspace.css:684` | `.ai-suggestion section` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/02-layout-and-workspace.css:697` | `.suggestion-index` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/02-layout-and-workspace.css:698` | `.suggestion-index` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:699` | `.suggestion-index` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:710` | `.ai-suggestion strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:718` | `.ai-suggestion ul, .ai-suggestion ol` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:728` | `.ai-suggestion li b` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:734` | `.ai-suggestion p` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:743` | `.ai-suggestion .collapse-panel ul, .ai-suggestion .collapse-panel ol` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:754` | `.ai-suggestion .suggestion-references` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:758` | `.suggestion-references ol` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:773` | `.disposition-options button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:774` | `.disposition-options button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:776` | `.disposition-options button` | `background` | `var(--white)` |
| `apps/web/src/styles/02-layout-and-workspace.css:786` | `.disposition-options button > span` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:791` | `.disposition-options button.active` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/02-layout-and-workspace.css:792` | `.disposition-options button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/02-layout-and-workspace.css:793` | `.disposition-options button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:797` | `.disposition-options button.active > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:798` | `.disposition-options button.active > span` | `border-color` | `var(--blue)` |
| `apps/web/src/styles/02-layout-and-workspace.css:799` | `.disposition-options button.active > span` | `background` | `var(--blue)` |
| `apps/web/src/styles/02-layout-and-workspace.css:806` | `.rejection-reason, .disposition-note` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:819` | `.rejection-reason textarea, .disposition-note textarea` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:820` | `.rejection-reason textarea, .disposition-note textarea` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:822` | `.rejection-reason textarea, .disposition-note textarea` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:835` | `.dictation-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:836` | `.dictation-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:838` | `.dictation-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:844` | `.recording .dictation-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:845` | `.recording .dictation-button` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:846` | `.recording .dictation-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:861` | `.audio-wave i` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:862` | `.audio-wave i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:866` | `.recording .audio-wave i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:875` | `.report-draft-actions button` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/02-layout-and-workspace.css:876` | `.report-draft-actions button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:877` | `.report-draft-actions button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:878` | `.report-draft-actions button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:885` | `.dictation-note` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:902` | `.report-draft-actions > span` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:909` | `.clinical-composer` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:910` | `.clinical-composer` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/02-layout-and-workspace.css:911` | `.clinical-composer` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:915` | `.clinical-composer.recording` | `border-color` | `var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:919` | `.clinical-composer.invalid` | `border-color` | `var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:937` | `.composer-heading label` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:946` | `.composer-heading span, .composer-save-status` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:953` | `.composer-save-status.saving` | `color` | `var(--status-info)` |
| `apps/web/src/styles/02-layout-and-workspace.css:957` | `.composer-save-status.saved` | `color` | `var(--status-info)` |
| `apps/web/src/styles/02-layout-and-workspace.css:966` | `.composer-save-button` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/02-layout-and-workspace.css:967` | `.composer-save-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:969` | `.composer-save-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:986` | `.clinical-composer > textarea` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1001` | `.composer-toolbar` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1008` | `.composer-toolbar > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1029` | `.composer-toolbar select` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1030` | `.composer-toolbar select` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1033` | `.composer-toolbar select` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1044` | `.composer-toolbar-actions > button:not(.autofill-button):not(.composer-save-button)` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1047` | `.composer-toolbar-actions > button:not(.autofill-button):not(.composer-save-button)` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1051` | `.composer-toolbar-actions > button:not(.autofill-button):not(.composer-save-button):hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1058` | `.composer-toolbar-actions > .composer-save-button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1060` | `.composer-toolbar-actions > .composer-save-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1061` | `.composer-toolbar-actions > .composer-save-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1062` | `.composer-toolbar-actions > .composer-save-button` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1066` | `.composer-toolbar-actions > button.recording` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1077` | `.composer-toolbar .autofill-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1078` | `.composer-toolbar .autofill-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1079` | `.composer-toolbar .autofill-button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1080` | `.composer-toolbar .autofill-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1095` | `.composer-listening` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1097` | `.composer-listening` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1112` | `.composer-listening > span i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1126` | `.composer-listening > div i` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1127` | `.composer-listening > div i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1135` | `.composer-listening small` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1156` | `.ai-disclaimer, .ai-caution` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1158` | `.ai-disclaimer, .ai-caution` | `border-left` | `3px solid var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1160` | `.ai-disclaimer, .ai-caution` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1179` | `.ai-caution span, .ai-disclaimer span` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1197` | `.caution-badge, .section-title em.caution-badge` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1198` | `.caution-badge, .section-title em.caution-badge` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1215` | `.sign-requirements` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1230` | `.clinical-section textarea` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1231` | `.clinical-section textarea` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1234` | `.clinical-section textarea` | `background` | `var(--white)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1253` | `.success-icon` | `color` | `var(--status-info)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1255` | `.success-icon` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1274` | `.success-meta` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1276` | `.success-meta` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1288` | `.success-meta span` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1302` | `.modal-wrap` | `background` | `var(--scrim)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1309` | `.modal` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1310` | `.modal` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1319` | `.modal-close` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1321` | `.modal-close` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1322` | `.modal-close` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1331` | `.modal-icon` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1333` | `.modal-icon` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1337` | `.modal-icon.danger` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1338` | `.modal-icon.danger` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1341` | `.modal-icon.safe` | `color` | `var(--status-info)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1342` | `.modal-icon.safe` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1352` | `.modal > p` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1362` | `.sign-summary` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1364` | `.sign-summary` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1375` | `.quality-feedback` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1376` | `.quality-feedback` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1381` | `.quality-feedback legend` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1398` | `.quality-feedback > div > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1405` | `.quality-feedback button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1406` | `.quality-feedback button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1407` | `.quality-feedback button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1408` | `.quality-feedback button` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1413` | `.quality-feedback button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1414` | `.quality-feedback button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1415` | `.quality-feedback button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1458` | `.sketch-app` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1458` | `.sketch-app` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1465` | `.sketch-app .app-main` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1470` | `.sketch-app .sidebar` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1480` | `.sketch-app .sidebar .brand strong, .sketch-app .sidebar .brand strong span` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1491` | `.sketch-app .side-nav button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1497` | `.sketch-app .side-nav button:hover` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1499` | `.sketch-app .side-nav button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1500` | `.sketch-app .side-nav button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1507` | `.sketch-identity` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1511` | `.sketch-identity strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1519` | `.sketch-app .safety-note` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1527` | `.sketch-app .sketch-signout` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1543` | `.cds-badge` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1544` | `.cds-badge` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1555` | `.engine-pill` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1556` | `.engine-pill` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1557` | `.engine-pill` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1565` | `.engine-pill i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1569` | `.engine-pill.paused, .engine-pill.connecting` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1570` | `.engine-pill.paused, .engine-pill.connecting` | `border-color` | `var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1571` | `.engine-pill.paused, .engine-pill.connecting` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1574` | `.engine-pill.paused i, .engine-pill.connecting i` | `background` | `var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1576` | `.engine-pill.offline` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1577` | `.engine-pill.offline` | `border-color` | `var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1578` | `.engine-pill.offline` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1580` | `.engine-pill.offline i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1588` | `.sla-strip` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1590` | `.sla-strip` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1591` | `.sla-strip` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1594` | `.sla-strip.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1594` | `.sla-strip.warning` | `border-color` | `var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1594` | `.sla-strip.warning` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1595` | `.sla-strip.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1595` | `.sla-strip.critical` | `border-color` | `var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1595` | `.sla-strip.critical` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1607` | `.sketch-top h1` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1608` | `.sketch-muted, .sketch-top .sketch-muted` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1619` | `.sketch-worklist .worklist-panel` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1620` | `.sketch-worklist .worklist-panel` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1625` | `.sketch-sort` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1629` | `.sketch-sort select` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1631` | `.sketch-sort select` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1632` | `.sketch-sort select` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1642` | `.sketch-search` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1644` | `.sketch-search` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1645` | `.sketch-search` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1663` | `.sketch-chip.all, .sketch-chip.crit, .sketch-chip.pri, .sketch-chip.routine` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1663` | `.sketch-chip.all, .sketch-chip.crit, .sketch-chip.pri, .sketch-chip.routine` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1699` | `.sketch-worklist .worklist-table th, .sketch-worklist .worklist-table td` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1726` | `.sketch-worklist .worklist-table th` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1730` | `.sketch-worklist tbody tr.tone-critical td, .sketch-worklist tbody tr.tone-critical.is-preview td` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1739` | `.sketch-worklist .priority.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1739` | `.sketch-worklist .priority.critical` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1741` | `.sketch-worklist .priority.warning, .sketch-worklist .priority.normal` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1741` | `.sketch-worklist .priority.warning, .sketch-worklist .priority.normal` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1742` | `.sketch-worklist small` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1747` | `.workflow-chip` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1748` | `.workflow-chip` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1754` | `.workflow-chip.draft, .workflow-chip.received` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1754` | `.workflow-chip.draft, .workflow-chip.received` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1757` | `.processing-row td` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1758` | `.processing-row td` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1778` | `.processing-spin` | `border` | `2px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1779` | `.processing-spin` | `border-top-color` | `var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1785` | `.sketch-worklist .sla-hot, .sketch-worklist .sla-warn` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1786` | `.sketch-progress-label` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1787` | `.sketch-bar` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1787` | `.sketch-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1788` | `.sketch-bar i` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1788` | `.sketch-bar i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1794` | `.sketch-preview` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1795` | `.sketch-preview` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1804` | `.preview-sequences div` | `background` | `var(--scan-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1805` | `.preview-sequences div` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1817` | `.preview-sequences .has-lesion::after` | `background` | `var(--scan-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1818` | `.preview-sequences .has-lesion::after` | `border` | `2px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1822` | `.preview-facts dt` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1826` | `.preview-facts dd.good, .preview-facts dd.warn, .preview-facts dd.bad` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1834` | `.sketch-metrics span, .preview-facts span` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1840` | `.sketch-btn` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1841` | `.sketch-btn` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1849` | `.sketch-btn.outline` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1849` | `.sketch-btn.outline` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1849` | `.sketch-btn.outline` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1854` | `.preview-action` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1856` | `.sketch-btn.fill-blue` | `background` | `var(--action-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1856` | `.sketch-btn.fill-blue` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1857` | `.sketch-btn.danger` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1857` | `.sketch-btn.danger` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1857` | `.sketch-btn.danger` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1875` | `.sketch-studio-bar, .sketch-live-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1876` | `.sketch-studio-bar, .sketch-live-bar` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1880` | `.sketch-studio-bar > span, .sketch-live-bar > span:not(.sketch-chip)` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1884` | `.studio-meta span` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1885` | `.studio-meta span` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1886` | `.studio-meta span` | `color` | `var(--muted)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1901` | `.sketch-studio .viewer-layout` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1906` | `.sketch-warn` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1907` | `.sketch-warn` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1914` | `.sketch-tools-rail` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1925` | `.sketch-tools-rail button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1927` | `.sketch-tools-rail button` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1932` | `.sketch-tools-rail button.on` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1932` | `.sketch-tools-rail button.on` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1932` | `.sketch-tools-rail button.on` | `color` | `var(--ink)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1933` | `.sketch-studio .viewer` | `background` | `var(--surface)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1941` | `.sketch-studio .clinical-panel` | `background` | `var(--bg)` |
| `apps/web/src/styles/02-layout-and-workspace.css:1962` | `.overlay-opacity` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:19` | `.signed-list button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:21` | `.signed-list button` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:22` | `.signed-list button` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:27` | `.signed-list button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:42` | `.signed-list button small` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:49` | `.signed-list button > span:nth-child(3) strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:57` | `.signed-check` | `color` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:59` | `.signed-check` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:71` | `.result-header` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:80` | `.verified-badge` | `color` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:81` | `.verified-badge` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:82` | `.verified-badge` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:97` | `.result-header p` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:108` | `.clinical-banner` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:117` | `.clinical-banner > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:118` | `.clinical-banner > span` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:119` | `.clinical-banner > span` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:128` | `.clinical-banner small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:134` | `.clinical-banner strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:139` | `.clinical-banner p` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:171` | `.big-measurements .featured` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:180` | `.big-measurements span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:185` | `.big-measurements strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:189` | `.big-measurements .featured strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:203` | `.approved-scan` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:205` | `.approved-scan` | `background` | `var(--scan-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:212` | `.approved-scan > span, .approved-scan > small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:223` | `.approved-scan > small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:232` | `.signer-row` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:233` | `.signer-row` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:246` | `.signer-row small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:260` | `.immutable` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:261` | `.immutable` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:262` | `.immutable` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:285` | `.treatment-checks label` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:304` | `.treatment-options button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:305` | `.treatment-options button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:306` | `.treatment-options button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:307` | `.treatment-options button` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:316` | `.treatment-options button > span` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:321` | `.treatment-options button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:322` | `.treatment-options button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/03-pages-and-responsive.css:323` | `.treatment-options button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:327` | `.treatment-options button.active > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:328` | `.treatment-options button.active > span` | `border-color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:329` | `.treatment-options button.active > span` | `background` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:339` | `.suspended-banner` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:340` | `.suspended-banner` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:341` | `.suspended-banner` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:342` | `.suspended-banner` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:351` | `.fallback-queue` | `border-color` | `var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:352` | `.fallback-queue` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:378` | `.fallback-queue p small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:386` | `.fallback-queue label` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:394` | `.fallback-queue select` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:395` | `.fallback-queue select` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:396` | `.fallback-queue select` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:397` | `.fallback-queue select` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:412` | `.suspended-banner div span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:417` | `.suspended-banner > span` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:418` | `.suspended-banner > span` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:435` | `.hod-time-select` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:437` | `.hod-time-select` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:443` | `.hod-time-select button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:471` | `.hod-doctor-filter select` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:472` | `.hod-doctor-filter select` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:474` | `.hod-doctor-filter select` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:486` | `.progress-pill` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:492` | `.progress-pill.waiting` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:496` | `.progress-pill.in_progress` | `color` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:497` | `.progress-pill.in_progress` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:501` | `.progress-pill.overdue` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:511` | `.queue-chart` | `background` | `repeating-linear-gradient(to top, transparent 0 39px, var(--line) 39px 40px)` |
| `apps/web/src/styles/03-pages-and-responsive.css:526` | `.queue-chart > div > span` | `border-radius` | `var(--radius-xs) var(--radius-xs) 0 0` |
| `apps/web/src/styles/03-pages-and-responsive.css:527` | `.queue-chart > div > span` | `background` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:531` | `.queue-chart > div > span.high` | `background` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:537` | `.queue-chart small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:547` | `.target-line` | `border-top` | `1px dashed var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:554` | `.target-line span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:560` | `.goal-line` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:568` | `.chart-legend` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:580` | `.chart-legend i` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:583` | `.chart-legend i.blue` | `background` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:586` | `.chart-legend i.red` | `background` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:604` | `.donut` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:613` | `.donut > div` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:640` | `.donut-legend i` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:644` | `.donut-legend .unchanged` | `background` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:647` | `.donut-legend .adjusted` | `background` | `var(--status-warning)` |
| `apps/web/src/styles/03-pages-and-responsive.css:650` | `.donut-legend .rejected` | `background` | `var(--status-neutral)` |
| `apps/web/src/styles/03-pages-and-responsive.css:653` | `.donut-legend strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:662` | `.privacy-note` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:663` | `.privacy-note` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:676` | `.roster-list > div` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:694` | `.roster-list > div > span:nth-child(2) small` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:702` | `.availability` | `color` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:710` | `.availability i` | `background` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:714` | `.availability.off` | `color` | `var(--status-neutral)` |
| `apps/web/src/styles/03-pages-and-responsive.css:717` | `.availability.off i` | `background` | `var(--status-neutral)` |
| `apps/web/src/styles/03-pages-and-responsive.css:727` | `.toggle` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:728` | `.toggle` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:735` | `.toggle i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:740` | `.toggle.on` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:746` | `.review-badge, .count-badge` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:747` | `.review-badge, .count-badge` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:748` | `.review-badge, .count-badge` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:756` | `.model-gate > p` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:766` | `.gate-row` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:776` | `.gate-row > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:778` | `.gate-row > span` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:784` | `.gate-row.done > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:785` | `.gate-row.done > span` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:797` | `.gate-row small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:812` | `.health-strip` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:814` | `.health-strip` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:826` | `.health-strip > div` | `border-right` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:852` | `.health-strip > div > span` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:856` | `.health-strip > div > span i` | `background` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:866` | `.health-strip strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:900` | `.pipeline-node` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:901` | `.pipeline-node` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:902` | `.pipeline-node` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:910` | `.pipeline-node > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:912` | `.pipeline-node > span` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:926` | `.pipeline-node small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:933` | `.pipeline-node em` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:942` | `.pipeline-arrow` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:948` | `.pipeline-arrow i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1004` | `.ops-facts > div + div, .ops-facts > div + button, .ops-facts > button + div, .ops-facts > button + button` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1056` | `.resource-row > div:first-child` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1061` | `.resource-row strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1066` | `.progress` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1067` | `.progress` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1072` | `.progress i` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1084` | `.incident-list > div` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1099` | `.incident-icon.red` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1100` | `.incident-icon.red` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1103` | `.incident-icon.amber` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1104` | `.incident-icon.amber` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1119` | `.incident-list small` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1124` | `.incident-list button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1125` | `.incident-list button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1126` | `.incident-list button` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1127` | `.incident-list button` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1136` | `.backup-time` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1144` | `.backup-time strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1149` | `.backup-time span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1158` | `.backup-meta` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1159` | `.backup-meta` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1160` | `.backup-meta` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1166` | `.backup-meta span` | `border-right` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1173` | `.backup-meta strong` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1184` | `.backup-panel > p` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1202` | `.audit-table > div` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1203` | `.audit-table > div` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1208` | `.audit-table strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1214` | `.audit-table em` | `color` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1215` | `.audit-table em` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1216` | `.audit-table em` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1222` | `.audit-table em.error` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1223` | `.audit-table em.error` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1236` | `.toast` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1237` | `.toast` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1238` | `.toast` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1239` | `.toast` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1248` | `.toast > span:first-child` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1250` | `.toast > span:first-child` | `background` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1311` | `.sidebar-scrim` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1340` | `.health-strip > div` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1356` | `.role-select` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1357` | `.role-select` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1359` | `.role-select` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1448` | `.health-strip > div` | `border-right` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1460` | `.topbar` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1473` | `.panel, .metric-card` | `border-radius` | `var(--radius-lg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1489` | `.primary-button` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1490` | `.primary-button` | `background` | `var(--action-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1494` | `.primary-button:hover` | `background` | `var(--action-hover)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1503` | `.focus-card` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1504` | `.focus-card` | `border` | `1px solid var(--status-info-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1505` | `.focus-card` | `border-radius` | `var(--radius-lg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1506` | `.focus-card` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1515` | `.focus-icon` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1516` | `.focus-icon` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1517` | `.focus-icon` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1526` | `.focus-copy > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1540` | `.focus-copy p` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1544` | `.focus-card.warning` | `color` | `var(--status-warning-ink, var(--status-warning))` |
| `apps/web/src/styles/03-pages-and-responsive.css:1545` | `.focus-card.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1546` | `.focus-card.warning` | `border-color` | `var(--status-warning-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1549` | `.focus-card.critical` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1550` | `.focus-card.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1551` | `.focus-card.critical` | `border-color` | `var(--status-critical-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1554` | `.focus-card.warning .focus-icon` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1555` | `.focus-card.warning .focus-icon` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1558` | `.focus-card.critical .focus-icon` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1559` | `.focus-card.critical .focus-icon` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1568` | `.focus-stats` | `border-left` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1574` | `.focus-stats span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1581` | `.focus-stats strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1600` | `.review-steps` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1601` | `.review-steps` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1602` | `.review-steps` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1621` | `.review-steps span b` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1629` | `.review-steps span.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1634` | `.review-steps span.active b` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1635` | `.review-steps span.active b` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1636` | `.review-steps span.active b` | `background` | `var(--accent)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1640` | `.review-steps span.done` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1645` | `.review-steps span.done b` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1646` | `.review-steps span.done b` | `border-color` | `var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1647` | `.review-steps span.done b` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1653` | `.cta-hint` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1663` | `.toast-undo` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1664` | `.toast-undo` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1665` | `.toast-undo` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1674` | `.toast-undo:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1685` | `.toast-message` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1699` | `.notification-panel` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1700` | `.notification-panel` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1701` | `.notification-panel` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1702` | `.notification-panel` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1713` | `.notification-panel > p` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1721` | `.notification-empty-hints` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1735` | `.skeleton-block` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1736` | `.skeleton-block` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1765` | `.review-steps > i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1774` | `.care-path` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1775` | `.care-path` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1776` | `.care-path` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1777` | `.care-path` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1790` | `.care-path .done` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1794` | `.care-path .active` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1795` | `.care-path .active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1805` | `.workspace-boundary` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1806` | `.workspace-boundary` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1807` | `.workspace-boundary` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1808` | `.workspace-boundary` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1817` | `.workflow-callout` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1818` | `.workflow-callout` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1819` | `.workflow-callout` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1834` | `.workflow-callout > div strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1840` | `.workflow-callout > div small` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1855` | `.gate-status.done` | `color` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1856` | `.gate-status.done` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1860` | `.gate-status.pending` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1864` | `.quarantine-detail` | `border-color` | `var(--status-warning-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1865` | `.quarantine-detail` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1874` | `.workspace-role-icon` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1876` | `.workspace-role-icon` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1891` | `.workspace-boundary p strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1897` | `.workspace-boundary p span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1906` | `.access-badge` | `color` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1908` | `.access-badge` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1922` | `.subpage-tools` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1927` | `.subpage-tools > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1942` | `.subpage-empty` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1947` | `.subpage-empty strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1956` | `.clinical-banner` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1957` | `.clinical-banner` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1958` | `.clinical-banner` | `border-color` | `var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:1964` | `.result-header h2, .result-body h3, .treatment-section h3` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2046` | `.skip-link` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2048` | `.skip-link` | `background` | `var(--action-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2059` | `:focus-visible` | `outline` | `3px solid var(--accent)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2167` | `.unsaved-banner` | `border-left` | `3px solid var(--status-warning)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2192` | `.account-menu` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2193` | `.account-menu` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2194` | `.account-menu` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2204` | `.account-menu button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2206` | `.account-menu button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2213` | `.account-menu button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2218` | `.auth-error` | `color` | `var(--red)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2228` | `.text-link` | `color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2239` | `.session-lock` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2245` | `.session-lock-card` | `border-radius` | `var(--radius-lg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2246` | `.session-lock-card` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2257` | `.session-lock-card small` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2281` | `.worklist-table th, .worklist-table td, .data-table th, .data-table td` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2289` | `.worklist-table th, .data-table th` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2307` | `.table-link` | `color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2312` | `.case-identity-btn strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2319` | `.case-identity-btn small, .cell-sub` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2325` | `.dense-metric` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2329` | `.dense-metric.hot` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2340` | `.open-case` | `color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2350` | `.keepalive-pill` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2351` | `.keepalive-pill` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2366` | `.heatmap-legend` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2374` | `.heatmap-legend i` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2389` | `.confidence-bar` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2390` | `.confidence-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2397` | `.confidence-bar i` | `background` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2401` | `.confidence-bar.mid i` | `background` | `var(--status-warning)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2405` | `.confidence-bar.low i` | `background` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2410` | `.confidence-meta` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2419` | `.missing-inputs` | `border-left` | `3px solid var(--status-warning)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2421` | `.missing-inputs` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2430` | `.collapse-section` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2443` | `.collapse-trigger` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2452` | `.collapse-trigger em` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2453` | `.collapse-trigger em` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2454` | `.collapse-trigger em` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2461` | `.collapse-trigger svg` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2472` | `.collapse-panel` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2496` | `.ai-draft-preview` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2498` | `.ai-draft-preview` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2499` | `.ai-draft-preview` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2516` | `.physician-viewer` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2544` | `.account-panel.compact .account-identity` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2553` | `.account-identity p` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2581` | `.account-grid.dense > div` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2585` | `.account-grid dt` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2613` | `.account-prefs label` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2680` | `.create-consultation-panel textarea, .create-consultation-panel input:not([type="checkbox"]), .consensus-finalize-modal textarea, .consensus-finalize-modal input, .consensus-notes-preview` | `border` | `1px solid var(--border, var(--line-strong))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2684` | `.create-consultation-panel textarea, .create-consultation-panel input:not([type="checkbox"]), .consensus-finalize-modal textarea, .consensus-finalize-modal input, .consensus-notes-preview` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2723` | `.consultation-session-list li` | `border-bottom` | `1px solid var(--border, var(--line))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2740` | `.consultation-session-list span, .consultation-session-list p, .member-presence, .canvas-follow-hint, .media-fallback-note` | `color` | `var(--muted, var(--muted))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2772` | `.peer-cursor span` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2773` | `.peer-cursor span` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2774` | `.peer-cursor span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2784` | `.peer-cursor em` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2785` | `.peer-cursor em` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2787` | `.peer-cursor em` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2810` | `.media-video-strip` | `border-top` | `1px solid var(--border, var(--line))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2812` | `.media-video-strip` | `background` | `var(--surface-2, var(--surface))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2816` | `.media-video-strip video` | `background` | `#0E0F11` |
| `apps/web/src/styles/03-pages-and-responsive.css:2818` | `.media-controls button[aria-pressed="true"]` | `color` | `#F5C451` |
| `apps/web/src/styles/03-pages-and-responsive.css:2825` | `.assign-chairman-form` | `border-top` | `1px solid var(--border, var(--line))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2831` | `.assign-chairman-form select, .assign-chairman-form input[type="text"]` | `border` | `1px solid var(--border, var(--line-strong))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2835` | `.assign-chairman-form select, .assign-chairman-form input[type="text"]` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2866` | `.lifecycle-banner` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2895` | `.create-consultation-panel select, .assign-chairman-form select, .media-invite-row select` | `border` | `1px solid var(--border, var(--line-strong))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2899` | `.create-consultation-panel select, .assign-chairman-form select, .media-invite-row select` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2971` | `.duty-roster small, .discussion-list time, .chair-line, .panel-avatars small` | `color` | `var(--muted, var(--ink))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2978` | `.duty-pill, .session-badge.finalized` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2979` | `.duty-pill, .session-badge.finalized` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2980` | `.duty-pill, .session-badge.finalized` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2994` | `.session-filters button` | `border` | `1px solid var(--border, var(--line-strong))` |
| `apps/web/src/styles/03-pages-and-responsive.css:2995` | `.session-filters button` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:2996` | `.session-filters button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3003` | `.session-filters button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3004` | `.session-filters button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3005` | `.session-filters button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3097` | `.consultation-lobby .session-heading .count-badge` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3098` | `.consultation-lobby .session-heading .count-badge` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3099` | `.consultation-lobby .session-heading .count-badge` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3107` | `.assignment-status` | `color` | `var(--muted, var(--ink))` |
| `apps/web/src/styles/03-pages-and-responsive.css:3134` | `.duty-dot` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3150` | `.room-status-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3207` | `.modal-backdrop` | `background` | `var(--scrim)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3216` | `.modal-card` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3217` | `.modal-card` | `border-radius` | `var(--radius-lg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3231` | `.modal-card p` | `color` | `var(--muted, var(--ink))` |
| `apps/web/src/styles/03-pages-and-responsive.css:3243` | `.form-error` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3315` | `.schedule-mode` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3316` | `.schedule-mode` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3317` | `.schedule-mode` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3324` | `.schedule-mode button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3326` | `.schedule-mode button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3332` | `.schedule-mode button.on` | `background` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3333` | `.schedule-mode button.on` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3352` | `.shift-calendar-bar h2` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3381` | `.shift-month-names span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3395` | `.shift-day` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3396` | `.shift-day` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3397` | `.shift-day` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3398` | `.shift-day` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3403` | `.shift-day-name` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3417` | `.shift-day em` | `color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3431` | `.shift-day.am .shift-day-kind` | `color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3432` | `.shift-day.pm .shift-day-kind` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3433` | `.shift-day.off .shift-day-kind` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3436` | `.shift-day.is-today` | `border-color` | `var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3437` | `.shift-day.is-today` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3441` | `.shift-day.is-selected` | `border-color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3442` | `.shift-day.is-selected` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3443` | `.shift-day.is-selected` | `box-shadow` | `inset 0 0 0 1px var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3453` | `.shift-day:focus-visible, .schedule-mode button:focus-visible, .shift-nav-button:focus-visible` | `outline` | `2px solid var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3477` | `.shift-summary h2` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3486` | `.shift-summary p, .shift-note, .shift-handoff, .shift-people span` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3503` | `.shift-status` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3509` | `.shift-status.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3509` | `.shift-status.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3510` | `.shift-status.upcoming` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3510` | `.shift-status.upcoming` | `color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3512` | `.shift-status.completed, .shift-status.off` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3512` | `.shift-status.completed, .shift-status.off` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3527` | `.shift-card h3` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3550` | `.shift-people strong, .shift-handoff` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3632` | `:root` | `--status-warning-ink` | `var(--status-warning)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3633` | `:root` | `--status-critical-ink` | `var(--status-critical)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3634` | `:root` | `--status-info-ink` | `var(--status-info)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3635` | `:root` | `--status-neutral-ink` | `var(--status-neutral)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3639` | `.section-kicker` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3657` | `.worklist-table th, .data-table th` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3679` | `.muted-line` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3689` | `.chip` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3697` | `.chip.neutral` | `color` | `var(--status-neutral-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3698` | `.chip.neutral` | `background` | `var(--status-neutral-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3702` | `.chip.info` | `color` | `var(--status-info-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3703` | `.chip.info` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3707` | `.chip.warning` | `color` | `var(--status-warning-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3708` | `.chip.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3712` | `.chip.critical` | `color` | `var(--status-critical-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3713` | `.chip.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3729` | `.studio-tabs` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3730` | `.studio-tabs` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3731` | `.studio-tabs` | `background` | `var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3741` | `.studio-tabs button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3743` | `.studio-tabs button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3748` | `.studio-tabs button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3752` | `.studio-tabs button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3753` | `.studio-tabs button.active` | `background` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3786` | `.roster-directory small, .roster-name small` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3820` | `.chip-group button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3821` | `.chip-group button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3822` | `.chip-group button` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3823` | `.chip-group button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3828` | `.chip-group button b` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3833` | `.chip-group button.active` | `border-color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3834` | `.chip-group button.active` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3835` | `.chip-group button.active` | `color` | `var(--status-info-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3839` | `.roster-table tr.selected td` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3849` | `.roster-name` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3894` | `.roster-detail-head p` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3914` | `.roster-history` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3923` | `.roster-remove-confirm` | `border` | `1px solid var(--status-critical-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3924` | `.roster-remove-confirm` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3925` | `.roster-remove-confirm` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3934` | `.text-button.danger` | `color` | `var(--status-critical-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3944` | `.empty-state` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3969` | `.edit-guide` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3976` | `.edit-guide-note` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3987` | `.signoff-main, .signoff-side` | `background` | `var(--white)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3988` | `.signoff-main, .signoff-side` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:3989` | `.signoff-main, .signoff-side` | `border-radius` | `var(--radius-lg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4007` | `.signoff-side > p` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4018` | `.signoff-back` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4049` | `.service-pill.connecting, .processing-study.warning, .priority.warning, .empty-mask-warning, .composer-save-status.dirty, .ai-caution, .progress-pill.waiting, .gate-status.pending, .unsaved-banner, .dense-metric.warn, .keepalive-pill, .missing-inputs, .ai-caution strong, .missing-inputs strong` | `color` | `var(--status-warning-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4052` | `.section-title em.caution-badge` | `color` | `var(--status-warning-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4055` | `.signed-list .chip.warning` | `color` | `var(--status-warning-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4055` | `.signed-list .chip.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4056` | `.signed-list .chip.info` | `color` | `var(--status-info-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4056` | `.signed-list .chip.info` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4057` | `.signed-list .chip.neutral` | `color` | `var(--status-neutral-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4057` | `.signed-list .chip.neutral` | `background` | `var(--status-neutral-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4068` | `.big-measurements.physician-kpis > div` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4069` | `.big-measurements.physician-kpis > div` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4070` | `.big-measurements.physician-kpis > div` | `background` | `var(--white)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4073` | `.big-measurements.physician-kpis span` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4074` | `.big-measurements.physician-kpis strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4075` | `.big-measurements.physician-kpis .featured strong` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4081` | `.ai-usefulness > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4085` | `.ai-usefulness button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4085` | `.ai-usefulness button` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4086` | `.ai-usefulness button` | `background` | `var(--white)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4086` | `.ai-usefulness button` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4089` | `.ai-usefulness button.active` | `border-color` | `var(--blue)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4089` | `.ai-usefulness button.active` | `background` | `var(--status-info-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4089` | `.ai-usefulness button.active` | `color` | `var(--status-info-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4090` | `.ai-usefulness small` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4102` | `.fallback-panel` | `border-color` | `var(--status-critical-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4105` | `.fallback-assign select` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4106` | `.fallback-assign select` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4106` | `.fallback-assign select` | `background` | `var(--white)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4106` | `.fallback-assign select` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4109` | `.policy-summary dl > div` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4110` | `.policy-summary dt` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4114` | `.workload-row span` | `color` | `var(--muted)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4116` | `.workload-row em.on` | `color` | `var(--status-info-ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4117` | `.workload-list .bar` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4117` | `.workload-list .bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4118` | `.workload-list .bar i` | `border-radius` | `var(--radius-xs)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4122` | `.emergency-room-panel` | `border-color` | `var(--status-critical-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4125` | `.emergency-room-panel select` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4125` | `.emergency-room-panel select` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4125` | `.emergency-room-panel select` | `background` | `var(--white)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4125` | `.emergency-room-panel select` | `color` | `var(--ink)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4126` | `.emergency-confirm` | `border` | `1px solid var(--status-critical-line)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4126` | `.emergency-confirm` | `border-radius` | `var(--radius-md)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4126` | `.emergency-confirm` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/03-pages-and-responsive.css:4127` | `.emergency-confirm span` | `color` | `var(--status-critical-ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:66` | `.app-shell button:focus-visible, .app-shell a:focus-visible, .app-shell input:focus-visible, .app-shell select:focus-visible, .app-shell textarea:focus-visible` | `outline` | `3px solid var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:113` | `.password-toggle` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:116` | `.field-help` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:117` | `.field-error` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/04-theme-dark-glass.css:135` | `.sketch-studio .volume-result small` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:142` | `.sketch-studio .quality-flat` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:152` | `.sketch-studio .quality-row > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:160` | `.sketch-studio .quality-row > button, .sketch-studio .utility-scale-options button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:162` | `.sketch-studio .quality-row > button, .sketch-studio .utility-scale-options button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:163` | `.sketch-studio .quality-row > button, .sketch-studio .utility-scale-options button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:171` | `.sketch-studio .quality-row > button.active, .sketch-studio .utility-scale-options button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:172` | `.sketch-studio .quality-row > button.active, .sketch-studio .utility-scale-options button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:173` | `.sketch-studio .quality-row > button.active, .sketch-studio .utility-scale-options button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:195` | `.sketch-studio .clinical-panel .section-title > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:205` | `.sketch-studio .clinical-panel .section-title b` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:206` | `.sketch-studio .clinical-panel .section-title b` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:218` | `.sketch-studio .summary-split` | `border-top` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/04-theme-dark-glass.css:230` | `.sketch-studio .clinical-panel .patient-summary dt, .sketch-studio .clinical-panel .volume-result > span, .sketch-studio .clinical-panel .measurement-grid span, .sketch-studio .clinical-panel .confidence-row > span, .sketch-studio .clinical-panel .confidence-meta, .sketch-studio .clinical-panel .quality-row > span, .sketch-studio .clinical-panel .form-label, .sketch-studio .clinical-panel .confirm-check, .sketch-studio .clinical-panel .sign-requirements, .sketch-studio .clinical-panel .composer-heading label` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:240` | `.sketch-studio .clinical-panel .patient-summary dd, .sketch-studio .clinical-panel .measurement-grid strong, .sketch-studio .clinical-panel .confidence-row strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:252` | `.sketch-studio .clinical-panel .volume-result strong, .sketch-studio .clinical-panel .volume-result small` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:274` | `.sketch-studio .clinical-panel .collapse-trigger` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:289` | `.clinical-note-status` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:290` | `.clinical-note-status` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/04-theme-dark-glass.css:291` | `.clinical-note-status` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:292` | `.clinical-note-status` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:299` | `.clinical-note-status:is(.editing, .verified)` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:300` | `.clinical-note-status:is(.editing, .verified)` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:305` | `.clinical-composer .dictation-modes` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:306` | `.clinical-composer .dictation-modes` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/04-theme-dark-glass.css:312` | `.clinical-composer .dictation-modes button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:314` | `.clinical-composer .dictation-modes button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:320` | `.clinical-composer .dictation-modes button[aria-pressed="true"]` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:321` | `.clinical-composer .dictation-modes button[aria-pressed="true"]` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:324` | `.clinical-composer .dictation-modes button:focus-visible` | `outline` | `2px solid var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:343` | `.sketch-studio .composer-toolbar-minimal .composer-save-status` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:350` | `.sketch-studio .signoff-layout` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:354` | `.sketch-studio .clinical-section, .sketch-studio .signoff-side` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:355` | `.sketch-studio .clinical-section, .sketch-studio .signoff-side` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:356` | `.sketch-studio .clinical-section, .sketch-studio .signoff-side` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/04-theme-dark-glass.css:365` | `.sketch-physician .panel, .sketch-rooms .panel, .sketch-app .hod-kpis .metric-card, .sketch-app .hod-split .panel` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:366` | `.sketch-physician .panel, .sketch-rooms .panel, .sketch-app .hod-kpis .metric-card, .sketch-app .hod-split .panel` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/04-theme-dark-glass.css:368` | `.sketch-physician .panel, .sketch-rooms .panel, .sketch-app .hod-kpis .metric-card, .sketch-app .hod-split .panel` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:393` | `.sketch-live` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:394` | `.sketch-live` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:400` | `.sketch-live .room-status-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:401` | `.sketch-live .room-status-bar` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:405` | `.sketch-live .room-status-bar span, .sketch-live .room-status-bar button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:409` | `.sketch-live .room-status-bar .secondary-button` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:410` | `.sketch-live .room-status-bar .secondary-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:435` | `.sketch-live .clinical-panel` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:436` | `.sketch-live .clinical-panel` | `border-left-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:444` | `.sketch-live .clinical-panel .media-video-strip` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:446` | `.sketch-live .clinical-section` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:446` | `.sketch-live .clinical-section` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:446` | `.sketch-live .clinical-section` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/04-theme-dark-glass.css:449` | `.sketch-worklist tbody tr[tabindex]:focus-visible` | `outline` | `3px solid var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:454` | `.sketch-studio .tool-hint` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:459` | `.sketch-studio .tool-hint strong` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:469` | `.scan-empty-mask` | `background` | `var(--scan-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:470` | `.scan-empty-mask` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:479` | `.sign-checklist li` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:480` | `.sign-checklist li.done` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:481` | `.sign-mark` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:482` | `.sign-final` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:488` | `.locked-report-status` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:491` | `.locked-report-facts dt` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:541` | `.sketch-studio .studio-sign .sign-actions` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:560` | `.rail-more summary` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:562` | `.rail-more summary` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:568` | `.rail-more[open] > summary` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:568` | `.rail-more[open] > summary` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:568` | `.rail-more[open] > summary` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:578` | `.rail-more-list` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:580` | `.rail-more-list` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:582` | `.success-screen > p` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:591` | `.app-shell input::placeholder, .app-shell textarea::placeholder, .edit-tools input::placeholder` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:599` | `.scan-side` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:689` | `.sketch-physician .physician-viewer h3, .sketch-physician .result-body h3, .sketch-physician .treatment-section h3` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:692` | `.sketch-physician .clinical-banner small` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:701` | `.sketch-physician .clinical-banner strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:708` | `.sketch-physician .clinical-banner p` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:725` | `.sketch-physician .signer-row small` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:738` | `.sketch-physician .treatment-checks label, .sketch-physician .treatment-options button, .sketch-physician .ai-usefulness > span` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:744` | `.sketch-physician .signed-list button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:747` | `.sketch-physician .signed-list button > span:nth-child(3) strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:750` | `.sketch-physician .treatment-options button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:751` | `.sketch-physician .treatment-options button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:752` | `.sketch-physician .treatment-options button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:764` | `.unsaved-banner` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:765` | `.unsaved-banner` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:766` | `.unsaved-banner` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:772` | `.unsaved-banner button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:774` | `.unsaved-banner button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:775` | `.unsaved-banner button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:780` | `.sla-clock, .progress-pill.overdue` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:782` | `.sketch-studio .cta-hint, .edit-tools .cta-hint` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:784` | `.ai-caution strong, .ai-disclaimer strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:786` | `.sketch-worklist tbody tr.is-preview td` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:804` | `.station-bar .hod-time-select` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:806` | `.hod-time-select button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:807` | `.hod-time-select button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:811` | `.hod-doctor-filter` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:816` | `.health-strip small, .live-label` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:820` | `.resource-row .progress i.steady, .resource-row .progress i.high` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:822` | `.donut span, .donut-legend > div` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:823` | `.workload-list .bar i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:824` | `.sketch-app .side-nav button i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:840` | `.sketch-studio .review-nav` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:841` | `.sketch-studio .review-nav` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:846` | `.sketch-studio .review-nav button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:848` | `.sketch-studio .review-nav button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:849` | `.sketch-studio .review-nav button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:856` | `.sketch-studio .review-nav button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:857` | `.sketch-studio .review-nav button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:858` | `.sketch-studio .review-nav button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:866` | `.sketch-studio .review-scroll > .clinical-section` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:876` | `.sketch-studio .review-dock` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:877` | `.sketch-studio .review-dock` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:889` | `.sketch-studio .studio-tab-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:890` | `.sketch-studio .studio-tab-bar` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:895` | `.sketch-studio .studio-tab-bar button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:897` | `.sketch-studio .studio-tab-bar button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:898` | `.sketch-studio .studio-tab-bar button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:902` | `.sketch-studio .studio-tab-bar button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:903` | `.sketch-studio .studio-tab-bar button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:904` | `.sketch-studio .studio-tab-bar button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:923` | `.incident-list button:hover` | `border-color` | `var(--blue)` |
| `apps/web/src/styles/04-theme-dark-glass.css:924` | `.incident-list button:hover` | `color` | `var(--blue-dark)` |
| `apps/web/src/styles/04-theme-dark-glass.css:927` | `.audit-table > div[tabindex]:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:985` | `.sketch-app .hod-kpis .metric-card > div > span` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:992` | `.sketch-app.dark-glass, .sketch-app.dark-glass .app-main` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:998` | `.sketch-app.dark-glass .sidebar` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:999` | `.sketch-app.dark-glass .sidebar` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1008` | `.sketch-app.dark-glass .sidebar .brand strong, .sketch-app.dark-glass .sidebar .brand strong span` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1020` | `.sketch-app.dark-glass .side-nav button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1023` | `.sketch-app.dark-glass .side-nav button` | `border-radius` | `var(--radius-sm)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1028` | `.sketch-app.dark-glass .side-nav button:hover` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1029` | `.sketch-app.dark-glass .side-nav button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1030` | `.sketch-app.dark-glass .side-nav button:hover` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1034` | `.sketch-app.dark-glass .side-nav button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1036` | `.sketch-app.dark-glass .side-nav button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1037` | `.sketch-app.dark-glass .side-nav button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1042` | `.sketch-app.dark-glass .sketch-identity` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1043` | `.sketch-app.dark-glass .sketch-identity` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1047` | `.sketch-app.dark-glass .sketch-identity strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1051` | `.sketch-app.dark-glass .safety-note` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1055` | `.sketch-app.dark-glass .sketch-signout` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1060` | `.sketch-app.dark-glass .sketch-signout:hover` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1065` | `.sketch-app.dark-glass .topbar` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1066` | `.sketch-app.dark-glass .topbar` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1070` | `.sketch-app.dark-glass .topbar-title strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1074` | `.sketch-app.dark-glass .topbar-title span` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1079` | `.sketch-app.dark-glass .icon-button, .sketch-app.dark-glass .menu-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1080` | `.sketch-app.dark-glass .icon-button, .sketch-app.dark-glass .menu-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1081` | `.sketch-app.dark-glass .icon-button, .sketch-app.dark-glass .menu-button` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1086` | `.sketch-app.dark-glass .icon-button:hover, .sketch-app.dark-glass .menu-button:hover` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1087` | `.sketch-app.dark-glass .icon-button:hover, .sketch-app.dark-glass .menu-button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1091` | `.sketch-app.dark-glass .sketch-top h1` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1096` | `.sketch-app.dark-glass .sketch-muted, .sketch-app.dark-glass .sketch-top .sketch-muted` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1100` | `.sketch-app.dark-glass .engine-pill` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1101` | `.sketch-app.dark-glass .engine-pill` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1102` | `.sketch-app.dark-glass .engine-pill` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1106` | `.sketch-app.dark-glass .engine-pill i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1111` | `.sketch-app.dark-glass .engine-pill.paused, .sketch-app.dark-glass .engine-pill.connecting` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1112` | `.sketch-app.dark-glass .engine-pill.paused, .sketch-app.dark-glass .engine-pill.connecting` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1113` | `.sketch-app.dark-glass .engine-pill.paused, .sketch-app.dark-glass .engine-pill.connecting` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1118` | `.sketch-app.dark-glass .engine-pill.paused i, .sketch-app.dark-glass .engine-pill.connecting i` | `background` | `var(--status-warning)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1122` | `.sketch-app.dark-glass .engine-pill.offline` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1123` | `.sketch-app.dark-glass .engine-pill.offline` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1124` | `.sketch-app.dark-glass .engine-pill.offline` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1128` | `.sketch-app.dark-glass .engine-pill.offline i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1132` | `.sketch-app.dark-glass .sla-strip` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1133` | `.sketch-app.dark-glass .sla-strip` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1134` | `.sketch-app.dark-glass .sla-strip` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1138` | `.sketch-app.dark-glass .sla-strip.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1139` | `.sketch-app.dark-glass .sla-strip.warning` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1140` | `.sketch-app.dark-glass .sla-strip.warning` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1144` | `.sketch-app.dark-glass .sla-strip.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1145` | `.sketch-app.dark-glass .sla-strip.critical` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1146` | `.sketch-app.dark-glass .sla-strip.critical` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1165` | `.sketch-app.dark-glass .panel, .sketch-app.dark-glass .sketch-worklist .worklist-panel, .sketch-app.dark-glass .sketch-preview, .sketch-app.dark-glass .metric-card, .sketch-app.dark-glass .sketch-physician .panel, .sketch-app.dark-glass .sketch-rooms .panel, .sketch-app.dark-glass .hod-kpis .metric-card, .sketch-app.dark-glass .hod-split .panel, .sketch-app.dark-glass .fallback-panel, .sketch-app.dark-glass .emergency-room-panel, .sketch-app.dark-glass .health-strip, .sketch-app.dark-glass .focus-card, .sketch-app.dark-glass .account-panel, .sketch-app.dark-glass .shift-calendar, .sketch-app.dark-glass .shift-summary, .sketch-app.dark-glass .shift-card` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1166` | `.sketch-app.dark-glass .panel, .sketch-app.dark-glass .sketch-worklist .worklist-panel, .sketch-app.dark-glass .sketch-preview, .sketch-app.dark-glass .metric-card, .sketch-app.dark-glass .sketch-physician .panel, .sketch-app.dark-glass .sketch-rooms .panel, .sketch-app.dark-glass .hod-kpis .metric-card, .sketch-app.dark-glass .hod-split .panel, .sketch-app.dark-glass .fallback-panel, .sketch-app.dark-glass .emergency-room-panel, .sketch-app.dark-glass .health-strip, .sketch-app.dark-glass .focus-card, .sketch-app.dark-glass .account-panel, .sketch-app.dark-glass .shift-calendar, .sketch-app.dark-glass .shift-summary, .sketch-app.dark-glass .shift-card` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1167` | `.sketch-app.dark-glass .panel, .sketch-app.dark-glass .sketch-worklist .worklist-panel, .sketch-app.dark-glass .sketch-preview, .sketch-app.dark-glass .metric-card, .sketch-app.dark-glass .sketch-physician .panel, .sketch-app.dark-glass .sketch-rooms .panel, .sketch-app.dark-glass .hod-kpis .metric-card, .sketch-app.dark-glass .hod-split .panel, .sketch-app.dark-glass .fallback-panel, .sketch-app.dark-glass .emergency-room-panel, .sketch-app.dark-glass .health-strip, .sketch-app.dark-glass .focus-card, .sketch-app.dark-glass .account-panel, .sketch-app.dark-glass .shift-calendar, .sketch-app.dark-glass .shift-summary, .sketch-app.dark-glass .shift-card` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1174` | `.sketch-app.dark-glass .panel-head, .sketch-app.dark-glass .table-tools, .sketch-app.dark-glass .subpage-tools` | `border-bottom-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1180` | `.sketch-app.dark-glass .panel-head h2, .sketch-app.dark-glass .sketch-preview h2, .sketch-app.dark-glass .metric-card > div > strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1185` | `.sketch-app.dark-glass .metric-card > div > span, .sketch-app.dark-glass .metric-card small` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1202` | `.sketch-app.dark-glass .sketch-search, .sketch-app.dark-glass .sketch-sort select, .sketch-app.dark-glass .search-field, .sketch-app.dark-glass .hod-doctor-filter select, .sketch-app.dark-glass .fallback-assign select, .sketch-app.dark-glass .emergency-room-panel select, .sketch-app.dark-glass .create-consultation-panel select, .sketch-app.dark-glass .create-consultation-panel input:not([type="checkbox"]), .sketch-app.dark-glass .create-consultation-panel textarea, .sketch-app.dark-glass .assign-chairman-form select, .sketch-app.dark-glass .assign-chairman-form input[type="text"], .sketch-app.dark-glass .media-invite-row select, .sketch-app.dark-glass .form-label input, .sketch-app.dark-glass .form-label textarea` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1203` | `.sketch-app.dark-glass .sketch-search, .sketch-app.dark-glass .sketch-sort select, .sketch-app.dark-glass .search-field, .sketch-app.dark-glass .hod-doctor-filter select, .sketch-app.dark-glass .fallback-assign select, .sketch-app.dark-glass .emergency-room-panel select, .sketch-app.dark-glass .create-consultation-panel select, .sketch-app.dark-glass .create-consultation-panel input:not([type="checkbox"]), .sketch-app.dark-glass .create-consultation-panel textarea, .sketch-app.dark-glass .assign-chairman-form select, .sketch-app.dark-glass .assign-chairman-form input[type="text"], .sketch-app.dark-glass .media-invite-row select, .sketch-app.dark-glass .form-label input, .sketch-app.dark-glass .form-label textarea` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1204` | `.sketch-app.dark-glass .sketch-search, .sketch-app.dark-glass .sketch-sort select, .sketch-app.dark-glass .search-field, .sketch-app.dark-glass .hod-doctor-filter select, .sketch-app.dark-glass .fallback-assign select, .sketch-app.dark-glass .emergency-room-panel select, .sketch-app.dark-glass .create-consultation-panel select, .sketch-app.dark-glass .create-consultation-panel input:not([type="checkbox"]), .sketch-app.dark-glass .create-consultation-panel textarea, .sketch-app.dark-glass .assign-chairman-form select, .sketch-app.dark-glass .assign-chairman-form input[type="text"], .sketch-app.dark-glass .media-invite-row select, .sketch-app.dark-glass .form-label input, .sketch-app.dark-glass .form-label textarea` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1211` | `.sketch-app.dark-glass .sketch-search::placeholder, .sketch-app.dark-glass .search-field input::placeholder, .sketch-app.dark-glass .form-label input::placeholder, .sketch-app.dark-glass .form-label textarea::placeholder` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1219` | `.sketch-app.dark-glass .sketch-search:focus, .sketch-app.dark-glass .sketch-sort select:focus, .sketch-app.dark-glass .search-field:focus-within, .sketch-app.dark-glass .form-label input:focus, .sketch-app.dark-glass .form-label textarea:focus` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1223` | `.sketch-app.dark-glass .sketch-sort` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1233` | `.sketch-app.dark-glass .sketch-chip.all, .sketch-app.dark-glass .sketch-chip.crit, .sketch-app.dark-glass .sketch-chip.pri, .sketch-app.dark-glass .sketch-chip.routine, .sketch-app.dark-glass .filter-tabs button, .sketch-app.dark-glass .chip-group button, .sketch-app.dark-glass .session-filters button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1234` | `.sketch-app.dark-glass .sketch-chip.all, .sketch-app.dark-glass .sketch-chip.crit, .sketch-app.dark-glass .sketch-chip.pri, .sketch-app.dark-glass .sketch-chip.routine, .sketch-app.dark-glass .filter-tabs button, .sketch-app.dark-glass .chip-group button, .sketch-app.dark-glass .session-filters button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1235` | `.sketch-app.dark-glass .sketch-chip.all, .sketch-app.dark-glass .sketch-chip.crit, .sketch-app.dark-glass .sketch-chip.pri, .sketch-app.dark-glass .sketch-chip.routine, .sketch-app.dark-glass .filter-tabs button, .sketch-app.dark-glass .chip-group button, .sketch-app.dark-glass .session-filters button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1242` | `.sketch-app.dark-glass .sketch-chip.on, .sketch-app.dark-glass .filter-tabs button.active, .sketch-app.dark-glass .chip-group button.active, .sketch-app.dark-glass .session-filters button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1243` | `.sketch-app.dark-glass .sketch-chip.on, .sketch-app.dark-glass .filter-tabs button.active, .sketch-app.dark-glass .chip-group button.active, .sketch-app.dark-glass .session-filters button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1244` | `.sketch-app.dark-glass .sketch-chip.on, .sketch-app.dark-glass .filter-tabs button.active, .sketch-app.dark-glass .chip-group button.active, .sketch-app.dark-glass .session-filters button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1251` | `.sketch-app.dark-glass .worklist-table th, .sketch-app.dark-glass .data-table th, .sketch-app.dark-glass .sketch-worklist .worklist-table th` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1252` | `.sketch-app.dark-glass .worklist-table th, .sketch-app.dark-glass .data-table th, .sketch-app.dark-glass .sketch-worklist .worklist-table th` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1253` | `.sketch-app.dark-glass .worklist-table th, .sketch-app.dark-glass .data-table th, .sketch-app.dark-glass .sketch-worklist .worklist-table th` | `border-bottom-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1259` | `.sketch-app.dark-glass .worklist-table td, .sketch-app.dark-glass .data-table td, .sketch-app.dark-glass .sketch-worklist .worklist-table td` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1260` | `.sketch-app.dark-glass .worklist-table td, .sketch-app.dark-glass .data-table td, .sketch-app.dark-glass .sketch-worklist .worklist-table td` | `border-bottom-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1265` | `.sketch-app.dark-glass .sketch-worklist tbody tr:hover td, .sketch-app.dark-glass .data-table tbody tr:hover td` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1269` | `.sketch-app.dark-glass .sketch-worklist tbody tr.is-preview td` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1274` | `.sketch-app.dark-glass .sketch-worklist tbody tr.tone-critical td, .sketch-app.dark-glass .sketch-worklist tbody tr.tone-critical.is-preview td` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1281` | `.sketch-app.dark-glass .sketch-worklist small, .sketch-app.dark-glass .case-identity small, .sketch-app.dark-glass .case-identity-btn small, .sketch-app.dark-glass .cell-sub` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1287` | `.sketch-app.dark-glass .sketch-worklist .priority.critical, .sketch-app.dark-glass .priority.critical, .sketch-app.dark-glass .chip.critical` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1288` | `.sketch-app.dark-glass .sketch-worklist .priority.critical, .sketch-app.dark-glass .priority.critical, .sketch-app.dark-glass .chip.critical` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1289` | `.sketch-app.dark-glass .sketch-worklist .priority.critical, .sketch-app.dark-glass .priority.critical, .sketch-app.dark-glass .chip.critical` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1296` | `.sketch-app.dark-glass .sketch-worklist .priority.warning, .sketch-app.dark-glass .sketch-worklist .priority.normal, .sketch-app.dark-glass .priority.warning, .sketch-app.dark-glass .chip.warning` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1297` | `.sketch-app.dark-glass .sketch-worklist .priority.warning, .sketch-app.dark-glass .sketch-worklist .priority.normal, .sketch-app.dark-glass .priority.warning, .sketch-app.dark-glass .chip.warning` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1298` | `.sketch-app.dark-glass .sketch-worklist .priority.warning, .sketch-app.dark-glass .sketch-worklist .priority.normal, .sketch-app.dark-glass .priority.warning, .sketch-app.dark-glass .chip.warning` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1303` | `.sketch-app.dark-glass .workflow-chip, .sketch-app.dark-glass .chip.neutral` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1304` | `.sketch-app.dark-glass .workflow-chip, .sketch-app.dark-glass .chip.neutral` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1305` | `.sketch-app.dark-glass .workflow-chip, .sketch-app.dark-glass .chip.neutral` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1311` | `.sketch-app.dark-glass .workflow-chip.draft, .sketch-app.dark-glass .workflow-chip.received, .sketch-app.dark-glass .chip.info` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1312` | `.sketch-app.dark-glass .workflow-chip.draft, .sketch-app.dark-glass .workflow-chip.received, .sketch-app.dark-glass .chip.info` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1313` | `.sketch-app.dark-glass .workflow-chip.draft, .sketch-app.dark-glass .workflow-chip.received, .sketch-app.dark-glass .chip.info` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1319` | `.sketch-app.dark-glass .sketch-worklist .sla-hot, .sketch-app.dark-glass .sla.urgent, .sketch-app.dark-glass .dense-metric.hot` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1324` | `.sketch-app.dark-glass .sketch-worklist .sla-warn, .sketch-app.dark-glass .dense-metric.warn` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1328` | `.sketch-app.dark-glass .processing-row td` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1329` | `.sketch-app.dark-glass .processing-row td` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1333` | `.sketch-app.dark-glass .processing-spin` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1334` | `.sketch-app.dark-glass .processing-spin` | `border-top-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1338` | `.sketch-app.dark-glass .sketch-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1342` | `.sketch-app.dark-glass .sketch-bar i` | `background` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1346` | `.sketch-app.dark-glass .preview-sequences div` | `background` | `var(--scan-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1347` | `.sketch-app.dark-glass .preview-sequences div` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1348` | `.sketch-app.dark-glass .preview-sequences div` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1355` | `.sketch-app.dark-glass .preview-facts dt, .sketch-app.dark-glass .sketch-metrics span, .sketch-app.dark-glass .preview-facts span, .sketch-app.dark-glass .sketch-progress-label` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1362` | `.sketch-app.dark-glass .preview-facts dd, .sketch-app.dark-glass .sketch-metrics strong, .sketch-app.dark-glass .preview-facts strong, .sketch-app.dark-glass .sketch-k` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1366` | `.sketch-app.dark-glass .preview-action` | `border-top-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1371` | `.sketch-app.dark-glass .sketch-btn.fill-blue, .sketch-app.dark-glass .primary-button` | `background` | `var(--action-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1372` | `.sketch-app.dark-glass .sketch-btn.fill-blue, .sketch-app.dark-glass .primary-button` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1373` | `.sketch-app.dark-glass .sketch-btn.fill-blue, .sketch-app.dark-glass .primary-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1378` | `.sketch-app.dark-glass .sketch-btn.fill-blue:hover, .sketch-app.dark-glass .primary-button:hover:not(:disabled)` | `background` | `var(--action-hover)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1383` | `.sketch-app.dark-glass .sketch-btn.outline, .sketch-app.dark-glass .secondary-button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1384` | `.sketch-app.dark-glass .sketch-btn.outline, .sketch-app.dark-glass .secondary-button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1385` | `.sketch-app.dark-glass .sketch-btn.outline, .sketch-app.dark-glass .secondary-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1390` | `.sketch-app.dark-glass .sketch-btn.outline:hover, .sketch-app.dark-glass .secondary-button:hover:not(:disabled)` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1391` | `.sketch-app.dark-glass .sketch-btn.outline:hover, .sketch-app.dark-glass .secondary-button:hover:not(:disabled)` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1396` | `.sketch-app.dark-glass .sketch-btn.danger, .sketch-app.dark-glass .danger-button` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1397` | `.sketch-app.dark-glass .sketch-btn.danger, .sketch-app.dark-glass .danger-button` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1398` | `.sketch-app.dark-glass .sketch-btn.danger, .sketch-app.dark-glass .danger-button` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1405` | `.sketch-app.dark-glass .sketch-studio, .sketch-app.dark-glass .sketch-studio .viewer-layout, .sketch-app.dark-glass .sketch-studio .viewer, .sketch-app.dark-glass .sketch-live` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1417` | `.sketch-app.dark-glass .sketch-studio-bar, .sketch-app.dark-glass .sketch-live-bar, .sketch-app.dark-glass .sketch-live .room-status-bar, .sketch-app.dark-glass .viewer-toolbar, .sketch-app.dark-glass .slice-control, .sketch-app.dark-glass .edit-tools, .sketch-app.dark-glass .sketch-tools-rail, .sketch-app.dark-glass .sketch-studio .review-nav, .sketch-app.dark-glass .sketch-studio .review-dock` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1418` | `.sketch-app.dark-glass .sketch-studio-bar, .sketch-app.dark-glass .sketch-live-bar, .sketch-app.dark-glass .sketch-live .room-status-bar, .sketch-app.dark-glass .viewer-toolbar, .sketch-app.dark-glass .slice-control, .sketch-app.dark-glass .edit-tools, .sketch-app.dark-glass .sketch-tools-rail, .sketch-app.dark-glass .sketch-studio .review-nav, .sketch-app.dark-glass .sketch-studio .review-dock` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1419` | `.sketch-app.dark-glass .sketch-studio-bar, .sketch-app.dark-glass .sketch-live-bar, .sketch-app.dark-glass .sketch-live .room-status-bar, .sketch-app.dark-glass .viewer-toolbar, .sketch-app.dark-glass .slice-control, .sketch-app.dark-glass .edit-tools, .sketch-app.dark-glass .sketch-tools-rail, .sketch-app.dark-glass .sketch-studio .review-nav, .sketch-app.dark-glass .sketch-studio .review-dock` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1423` | `.sketch-app.dark-glass .sketch-studio-bar` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1428` | `.sketch-app.dark-glass .sketch-studio .clinical-panel, .sketch-app.dark-glass .sketch-live .clinical-panel` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1429` | `.sketch-app.dark-glass .sketch-studio .clinical-panel, .sketch-app.dark-glass .sketch-live .clinical-panel` | `border-left-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1435` | `.sketch-app.dark-glass .sketch-studio .review-scroll > .clinical-section, .sketch-app.dark-glass .sketch-live .clinical-section, .sketch-app.dark-glass .sketch-studio .signoff-side` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1436` | `.sketch-app.dark-glass .sketch-studio .review-scroll > .clinical-section, .sketch-app.dark-glass .sketch-live .clinical-section, .sketch-app.dark-glass .sketch-studio .signoff-side` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1450` | `.sketch-app.dark-glass .sketch-studio .clinical-panel .patient-summary dt, .sketch-app.dark-glass .sketch-studio .clinical-panel .volume-result > span, .sketch-app.dark-glass .sketch-studio .clinical-panel .measurement-grid span, .sketch-app.dark-glass .sketch-studio .clinical-panel .confidence-row > span, .sketch-app.dark-glass .sketch-studio .clinical-panel .confidence-meta, .sketch-app.dark-glass .sketch-studio .clinical-panel .quality-row > span, .sketch-app.dark-glass .sketch-studio .clinical-panel .form-label, .sketch-app.dark-glass .sketch-studio .clinical-panel .confirm-check, .sketch-app.dark-glass .sketch-studio .clinical-panel .sign-requirements, .sketch-app.dark-glass .sketch-studio .clinical-panel .composer-heading label, .sketch-app.dark-glass .sketch-studio .tool-hint` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1460` | `.sketch-app.dark-glass .sketch-studio .clinical-panel .patient-summary dd, .sketch-app.dark-glass .sketch-studio .clinical-panel .measurement-grid strong, .sketch-app.dark-glass .sketch-studio .clinical-panel .confidence-row strong, .sketch-app.dark-glass .sketch-studio .clinical-panel .volume-result strong, .sketch-app.dark-glass .sketch-studio .clinical-panel .volume-result small, .sketch-app.dark-glass .sketch-studio .clinical-panel .collapse-trigger, .sketch-app.dark-glass .sketch-studio .clinical-panel .collapse-panel` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1469` | `.sketch-app.dark-glass .sketch-tools-rail button, .sketch-app.dark-glass .sketch-studio .review-nav button, .sketch-app.dark-glass .sketch-studio .quality-row > button, .sketch-app.dark-glass .sketch-studio .utility-scale-options button, .sketch-app.dark-glass .viewport-layout-toggle button, .sketch-app.dark-glass .sequence-tabs button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1470` | `.sketch-app.dark-glass .sketch-tools-rail button, .sketch-app.dark-glass .sketch-studio .review-nav button, .sketch-app.dark-glass .sketch-studio .quality-row > button, .sketch-app.dark-glass .sketch-studio .utility-scale-options button, .sketch-app.dark-glass .viewport-layout-toggle button, .sketch-app.dark-glass .sequence-tabs button` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1471` | `.sketch-app.dark-glass .sketch-tools-rail button, .sketch-app.dark-glass .sketch-studio .review-nav button, .sketch-app.dark-glass .sketch-studio .quality-row > button, .sketch-app.dark-glass .sketch-studio .utility-scale-options button, .sketch-app.dark-glass .viewport-layout-toggle button, .sketch-app.dark-glass .sequence-tabs button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1480` | `.sketch-app.dark-glass .sketch-tools-rail button.on, .sketch-app.dark-glass .sketch-studio .review-nav button.active, .sketch-app.dark-glass .sketch-studio .quality-row > button.active, .sketch-app.dark-glass .sketch-studio .utility-scale-options button.active, .sketch-app.dark-glass .viewport-layout-toggle button.active, .sketch-app.dark-glass .sequence-tabs button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1481` | `.sketch-app.dark-glass .sketch-tools-rail button.on, .sketch-app.dark-glass .sketch-studio .review-nav button.active, .sketch-app.dark-glass .sketch-studio .quality-row > button.active, .sketch-app.dark-glass .sketch-studio .utility-scale-options button.active, .sketch-app.dark-glass .viewport-layout-toggle button.active, .sketch-app.dark-glass .sequence-tabs button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1482` | `.sketch-app.dark-glass .sketch-tools-rail button.on, .sketch-app.dark-glass .sketch-studio .review-nav button.active, .sketch-app.dark-glass .sketch-studio .quality-row > button.active, .sketch-app.dark-glass .sketch-studio .utility-scale-options button.active, .sketch-app.dark-glass .viewport-layout-toggle button.active, .sketch-app.dark-glass .sequence-tabs button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1489` | `.sketch-app.dark-glass .clinical-composer, .sketch-app.dark-glass .ai-draft-preview, .sketch-app.dark-glass .sign-summary, .sketch-app.dark-glass .confidence-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1490` | `.sketch-app.dark-glass .clinical-composer, .sketch-app.dark-glass .ai-draft-preview, .sketch-app.dark-glass .sign-summary, .sketch-app.dark-glass .confidence-bar` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1495` | `.sketch-app.dark-glass .clinical-composer > textarea, .sketch-app.dark-glass .clinical-section textarea` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1500` | `.sketch-app.dark-glass .signed-list button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1501` | `.sketch-app.dark-glass .signed-list button` | `border-bottom-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1502` | `.sketch-app.dark-glass .signed-list button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1506` | `.sketch-app.dark-glass .signed-list button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1510` | `.sketch-app.dark-glass .signed-list button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1517` | `.sketch-app.dark-glass .signed-list button small, .sketch-app.dark-glass .result-header p, .sketch-app.dark-glass .big-measurements.physician-kpis span, .sketch-app.dark-glass .signer-row small` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1521` | `.sketch-app.dark-glass .clinical-banner` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1522` | `.sketch-app.dark-glass .clinical-banner` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1526` | `.sketch-app.dark-glass .big-measurements.physician-kpis > div` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1527` | `.sketch-app.dark-glass .big-measurements.physician-kpis > div` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1531` | `.sketch-app.dark-glass .big-measurements.physician-kpis .featured strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1536` | `.sketch-app.dark-glass .treatment-options button, .sketch-app.dark-glass .ai-usefulness button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1537` | `.sketch-app.dark-glass .treatment-options button, .sketch-app.dark-glass .ai-usefulness button` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1538` | `.sketch-app.dark-glass .treatment-options button, .sketch-app.dark-glass .ai-usefulness button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1543` | `.sketch-app.dark-glass .treatment-options button.active, .sketch-app.dark-glass .ai-usefulness button.active` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1544` | `.sketch-app.dark-glass .treatment-options button.active, .sketch-app.dark-glass .ai-usefulness button.active` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1545` | `.sketch-app.dark-glass .treatment-options button.active, .sketch-app.dark-glass .ai-usefulness button.active` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1554` | `.sketch-app.dark-glass .modal, .sketch-app.dark-glass .modal-card, .sketch-app.dark-glass .session-lock-card, .sketch-app.dark-glass .notification-panel, .sketch-app.dark-glass .account-menu, .sketch-app.dark-glass .toast` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1555` | `.sketch-app.dark-glass .modal, .sketch-app.dark-glass .modal-card, .sketch-app.dark-glass .session-lock-card, .sketch-app.dark-glass .notification-panel, .sketch-app.dark-glass .account-menu, .sketch-app.dark-glass .toast` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1556` | `.sketch-app.dark-glass .modal, .sketch-app.dark-glass .modal-card, .sketch-app.dark-glass .session-lock-card, .sketch-app.dark-glass .notification-panel, .sketch-app.dark-glass .account-menu, .sketch-app.dark-glass .toast` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1563` | `.sketch-app.dark-glass .modal-wrap, .sketch-app.dark-glass .modal-backdrop, .sketch-app.dark-glass .session-lock` | `background` | `var(--scrim)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1567` | `.sketch-app.dark-glass .skeleton-block` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1584` | `.gcal-topbar` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1599` | `.gcal-title` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1626` | `.gcal-tz-badge` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1627` | `.gcal-tz-badge` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1628` | `.gcal-tz-badge` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1645` | `.gcal-rail` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1649` | `.gcal-rail` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1664` | `.gcal-mini-head` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1680` | `.gcal-mini-nav button` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1684` | `.gcal-mini-nav button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1685` | `.gcal-mini-nav button:hover` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1703` | `.gcal-mini-weekdays span` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1713` | `.gcal-mini-day` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1721` | `.gcal-mini-day:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1725` | `.gcal-mini-day.is-outside` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1730` | `.gcal-mini-day.is-today` | `border` | `1px solid var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1731` | `.gcal-mini-day.is-today` | `color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1736` | `.gcal-mini-day.is-selected` | `background` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1737` | `.gcal-mini-day.is-selected` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1751` | `.gcal-rail-section` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1761` | `.gcal-rail-section h3` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1771` | `.gcal-filter-item` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1789` | `.gcal-swatch.am` | `background` | `#61b8be` |
| `apps/web/src/styles/04-theme-dark-glass.css:1793` | `.gcal-swatch.pm` | `background` | `#7cc4f2` |
| `apps/web/src/styles/04-theme-dark-glass.css:1797` | `.gcal-swatch.oncall` | `background` | `#f5c451` |
| `apps/web/src/styles/04-theme-dark-glass.css:1804` | `.gcal-rail-summary` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1805` | `.gcal-rail-summary` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1812` | `.gcal-rail-summary span` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1817` | `.gcal-rail-summary strong` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1822` | `.gcal-rail-summary small` | `color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1829` | `.gcal-grid-area` | `background` | `var(--bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1841` | `.gcal-week-header` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1842` | `.gcal-week-header` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1850` | `.gcal-gutter-corner` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1851` | `.gcal-gutter-corner` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1857` | `.gcal-day-col-head` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1863` | `.gcal-day-col-head` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1873` | `.gcal-day-col-head span` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1887` | `.gcal-day-col-head.is-today strong` | `background` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1888` | `.gcal-day-col-head.is-today strong` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1892` | `.gcal-day-col-head.is-selected:not(.is-today) strong` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1893` | `.gcal-day-col-head.is-selected:not(.is-today) strong` | `border` | `1px solid var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1904` | `.gcal-time-gutter` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1905` | `.gcal-time-gutter` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1915` | `.gcal-hour-label` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1921` | `.gcal-day-column` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1929` | `.gcal-day-column.is-today` | `background` | `rgba(97, 184, 190, 0.03)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1934` | `.gcal-hour-cell` | `border-bottom` | `1px solid var(--line-soft)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1942` | `.gcal-now-line` | `background` | `#e25555` |
| `apps/web/src/styles/04-theme-dark-glass.css:1955` | `.gcal-now-line::before` | `background` | `#e25555` |
| `apps/web/src/styles/04-theme-dark-glass.css:1965` | `.gcal-event-block` | `border` | `1px solid rgba(97, 184, 190, 0.45)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1966` | `.gcal-event-block` | `border-left` | `3px solid #61b8be` |
| `apps/web/src/styles/04-theme-dark-glass.css:1967` | `.gcal-event-block` | `background` | `rgba(97, 184, 190, 0.16)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1968` | `.gcal-event-block` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1977` | `.gcal-event-block.pm` | `border-color` | `rgba(124, 196, 242, 0.45)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1978` | `.gcal-event-block.pm` | `border-left-color` | `#7cc4f2` |
| `apps/web/src/styles/04-theme-dark-glass.css:1979` | `.gcal-event-block.pm` | `background` | `rgba(124, 196, 242, 0.16)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1983` | `.gcal-event-block.oncall` | `border-color` | `rgba(245, 196, 81, 0.45)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1984` | `.gcal-event-block.oncall` | `border-left-color` | `#f5c451` |
| `apps/web/src/styles/04-theme-dark-glass.css:1985` | `.gcal-event-block.oncall` | `background` | `rgba(245, 196, 81, 0.14)` |
| `apps/web/src/styles/04-theme-dark-glass.css:1989` | `.gcal-event-block.is-selected` | `outline` | `2px solid var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2001` | `.gcal-event-block span` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2008` | `.gcal-event-block em` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2020` | `.gcal-month-head` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2021` | `.gcal-month-head` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2029` | `.gcal-month-head span` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2030` | `.gcal-month-head span` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2046` | `.gcal-month-cell` | `border-right` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2047` | `.gcal-month-cell` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2063` | `.gcal-month-cell.is-selected` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2077` | `.gcal-month-cell.is-today .gcal-month-date` | `background` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2078` | `.gcal-month-cell.is-today .gcal-month-date` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2091` | `.gcal-month-pill` | `border-left` | `3px solid #61b8be` |
| `apps/web/src/styles/04-theme-dark-glass.css:2092` | `.gcal-month-pill` | `background` | `rgba(97, 184, 190, 0.16)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2093` | `.gcal-month-pill` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2103` | `.gcal-month-pill.pm` | `border-left-color` | `#7cc4f2` |
| `apps/web/src/styles/04-theme-dark-glass.css:2104` | `.gcal-month-pill.pm` | `background` | `rgba(124, 196, 242, 0.16)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2108` | `.gcal-month-pill.oncall` | `border-left-color` | `#f5c451` |
| `apps/web/src/styles/04-theme-dark-glass.css:2109` | `.gcal-month-pill.oncall` | `background` | `rgba(245, 196, 81, 0.14)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2114` | `.gcal-detail-drawer` | `border-left` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2115` | `.gcal-detail-drawer` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2138` | `.gcal-detail-drawer h2` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2144` | `.gcal-drawer-time` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2148` | `.gcal-drawer-section` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2158` | `.gcal-drawer-section h3` | `color` | `var(--muted)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2167` | `.gcal-drawer-note` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2183` | `.gcal-rail` | `border-bottom` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2188` | `.gcal-detail-drawer` | `border-top` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2255` | `.sketch-app.dark-glass .panel, .sketch-app.dark-glass .sketch-worklist .worklist-panel, .sketch-app.dark-glass .sketch-preview, .sketch-app.dark-glass .metric-card, .sketch-app.dark-glass .sketch-physician .panel, .sketch-app.dark-glass .sketch-rooms .panel, .sketch-app.dark-glass .hod-kpis .metric-card, .sketch-app.dark-glass .hod-split .panel, .sketch-app.dark-glass .fallback-panel, .sketch-app.dark-glass .emergency-room-panel, .sketch-app.dark-glass .health-strip, .sketch-app.dark-glass .focus-card, .sketch-app.dark-glass .account-panel, .sketch-app.dark-glass .shift-calendar, .sketch-app.dark-glass .shift-summary, .sketch-app.dark-glass .shift-card, .sketch-app.dark-glass .sketch-studio .review-scroll > .clinical-section, .sketch-app.dark-glass .sketch-live .clinical-section, .sketch-app.dark-glass .sketch-studio .signoff-side, .sketch-app.dark-glass .clinical-banner, .sketch-app.dark-glass .big-measurements.physician-kpis > div, .sketch-app.dark-glass .modal, .sketch-app.dark-glass .modal-card, .sketch-app.dark-glass .session-lock-card, .sketch-app.dark-glass .notification-panel, .sketch-app.dark-glass .account-menu, .sketch-app.dark-glass .toast` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2259` | `.sketch-app.dark-glass .panel, .sketch-app.dark-glass .sketch-worklist .worklist-panel, .sketch-app.dark-glass .sketch-preview, .sketch-app.dark-glass .metric-card, .sketch-app.dark-glass .sketch-physician .panel, .sketch-app.dark-glass .sketch-rooms .panel, .sketch-app.dark-glass .hod-kpis .metric-card, .sketch-app.dark-glass .hod-split .panel, .sketch-app.dark-glass .fallback-panel, .sketch-app.dark-glass .emergency-room-panel, .sketch-app.dark-glass .health-strip, .sketch-app.dark-glass .focus-card, .sketch-app.dark-glass .account-panel, .sketch-app.dark-glass .shift-calendar, .sketch-app.dark-glass .shift-summary, .sketch-app.dark-glass .shift-card, .sketch-app.dark-glass .sketch-studio .review-scroll > .clinical-section, .sketch-app.dark-glass .sketch-live .clinical-section, .sketch-app.dark-glass .sketch-studio .signoff-side, .sketch-app.dark-glass .clinical-banner, .sketch-app.dark-glass .big-measurements.physician-kpis > div, .sketch-app.dark-glass .modal, .sketch-app.dark-glass .modal-card, .sketch-app.dark-glass .session-lock-card, .sketch-app.dark-glass .notification-panel, .sketch-app.dark-glass .account-menu, .sketch-app.dark-glass .toast` | `border` | `1px solid var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2260` | `.sketch-app.dark-glass .panel, .sketch-app.dark-glass .sketch-worklist .worklist-panel, .sketch-app.dark-glass .sketch-preview, .sketch-app.dark-glass .metric-card, .sketch-app.dark-glass .sketch-physician .panel, .sketch-app.dark-glass .sketch-rooms .panel, .sketch-app.dark-glass .hod-kpis .metric-card, .sketch-app.dark-glass .hod-split .panel, .sketch-app.dark-glass .fallback-panel, .sketch-app.dark-glass .emergency-room-panel, .sketch-app.dark-glass .health-strip, .sketch-app.dark-glass .focus-card, .sketch-app.dark-glass .account-panel, .sketch-app.dark-glass .shift-calendar, .sketch-app.dark-glass .shift-summary, .sketch-app.dark-glass .shift-card, .sketch-app.dark-glass .sketch-studio .review-scroll > .clinical-section, .sketch-app.dark-glass .sketch-live .clinical-section, .sketch-app.dark-glass .sketch-studio .signoff-side, .sketch-app.dark-glass .clinical-banner, .sketch-app.dark-glass .big-measurements.physician-kpis > div, .sketch-app.dark-glass .modal, .sketch-app.dark-glass .modal-card, .sketch-app.dark-glass .session-lock-card, .sketch-app.dark-glass .notification-panel, .sketch-app.dark-glass .account-menu, .sketch-app.dark-glass .toast` | `border-radius` | `var(--radius-panel)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2272` | `.sketch-app.dark-glass .panel-head, .sketch-app.dark-glass .table-tools, .sketch-app.dark-glass .subpage-tools, .sketch-app.dark-glass .worklist-table th, .sketch-app.dark-glass .data-table th, .sketch-app.dark-glass .worklist-table td, .sketch-app.dark-glass .data-table td, .sketch-app.dark-glass .signed-list button` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2277` | `.sketch-app.dark-glass .sketch-btn.fill-blue, .sketch-app.dark-glass .primary-button` | `background` | `var(--action-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2279` | `.sketch-app.dark-glass .sketch-btn.fill-blue, .sketch-app.dark-glass .primary-button` | `color` | `var(--action-ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2280` | `.sketch-app.dark-glass .sketch-btn.fill-blue, .sketch-app.dark-glass .primary-button` | `border` | `1px solid var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2286` | `.sketch-app.dark-glass .sketch-btn.fill-blue:hover, .sketch-app.dark-glass .primary-button:hover:not(:disabled)` | `background` | `var(--action-hover)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2307` | `.sketch-app.dark-glass .sketch-btn.outline, .sketch-app.dark-glass .secondary-button, .sketch-app.dark-glass .sketch-tools-rail button, .sketch-app.dark-glass .sketch-studio .review-nav button, .sketch-app.dark-glass .sketch-studio .quality-row > button, .sketch-app.dark-glass .sketch-studio .utility-scale-options button, .sketch-app.dark-glass .viewport-layout-toggle button, .sketch-app.dark-glass .sequence-tabs button, .sketch-app.dark-glass .treatment-options button, .sketch-app.dark-glass .ai-usefulness button, .sketch-app.dark-glass .sketch-chip.all, .sketch-app.dark-glass .sketch-chip.crit, .sketch-app.dark-glass .sketch-chip.pri, .sketch-app.dark-glass .sketch-chip.routine, .sketch-app.dark-glass .filter-tabs button, .sketch-app.dark-glass .chip-group button, .sketch-app.dark-glass .session-filters button` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2308` | `.sketch-app.dark-glass .sketch-btn.outline, .sketch-app.dark-glass .secondary-button, .sketch-app.dark-glass .sketch-tools-rail button, .sketch-app.dark-glass .sketch-studio .review-nav button, .sketch-app.dark-glass .sketch-studio .quality-row > button, .sketch-app.dark-glass .sketch-studio .utility-scale-options button, .sketch-app.dark-glass .viewport-layout-toggle button, .sketch-app.dark-glass .sequence-tabs button, .sketch-app.dark-glass .treatment-options button, .sketch-app.dark-glass .ai-usefulness button, .sketch-app.dark-glass .sketch-chip.all, .sketch-app.dark-glass .sketch-chip.crit, .sketch-app.dark-glass .sketch-chip.pri, .sketch-app.dark-glass .sketch-chip.routine, .sketch-app.dark-glass .filter-tabs button, .sketch-app.dark-glass .chip-group button, .sketch-app.dark-glass .session-filters button` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2309` | `.sketch-app.dark-glass .sketch-btn.outline, .sketch-app.dark-glass .secondary-button, .sketch-app.dark-glass .sketch-tools-rail button, .sketch-app.dark-glass .sketch-studio .review-nav button, .sketch-app.dark-glass .sketch-studio .quality-row > button, .sketch-app.dark-glass .sketch-studio .utility-scale-options button, .sketch-app.dark-glass .viewport-layout-toggle button, .sketch-app.dark-glass .sequence-tabs button, .sketch-app.dark-glass .treatment-options button, .sketch-app.dark-glass .ai-usefulness button, .sketch-app.dark-glass .sketch-chip.all, .sketch-app.dark-glass .sketch-chip.crit, .sketch-app.dark-glass .sketch-chip.pri, .sketch-app.dark-glass .sketch-chip.routine, .sketch-app.dark-glass .filter-tabs button, .sketch-app.dark-glass .chip-group button, .sketch-app.dark-glass .session-filters button` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2319` | `.sketch-app.dark-glass .sketch-btn.outline:hover, .sketch-app.dark-glass .secondary-button:hover:not(:disabled), .sketch-app.dark-glass .sketch-tools-rail button:hover, .sketch-app.dark-glass .sketch-studio .review-nav button:hover, .sketch-app.dark-glass .treatment-options button:hover, .sketch-app.dark-glass .ai-usefulness button:hover` | `background` | `var(--surface-raised)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2320` | `.sketch-app.dark-glass .sketch-btn.outline:hover, .sketch-app.dark-glass .secondary-button:hover:not(:disabled), .sketch-app.dark-glass .sketch-tools-rail button:hover, .sketch-app.dark-glass .sketch-studio .review-nav button:hover, .sketch-app.dark-glass .treatment-options button:hover, .sketch-app.dark-glass .ai-usefulness button:hover` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2338` | `.sketch-app.dark-glass .side-nav button.active, .sketch-app.dark-glass .sketch-chip.on, .sketch-app.dark-glass .filter-tabs button.active, .sketch-app.dark-glass .chip-group button.active, .sketch-app.dark-glass .session-filters button.active, .sketch-app.dark-glass .sketch-tools-rail button.on, .sketch-app.dark-glass .sketch-studio .review-nav button.active, .sketch-app.dark-glass .sketch-studio .quality-row > button.active, .sketch-app.dark-glass .sketch-studio .utility-scale-options button.active, .sketch-app.dark-glass .viewport-layout-toggle button.active, .sketch-app.dark-glass .sequence-tabs button.active, .sketch-app.dark-glass .treatment-options button.active, .sketch-app.dark-glass .ai-usefulness button.active, .sketch-app.dark-glass .signed-list button.active, .sketch-app.dark-glass .sketch-worklist tbody tr.is-preview td` | `background` | `var(--active-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2339` | `.sketch-app.dark-glass .side-nav button.active, .sketch-app.dark-glass .sketch-chip.on, .sketch-app.dark-glass .filter-tabs button.active, .sketch-app.dark-glass .chip-group button.active, .sketch-app.dark-glass .session-filters button.active, .sketch-app.dark-glass .sketch-tools-rail button.on, .sketch-app.dark-glass .sketch-studio .review-nav button.active, .sketch-app.dark-glass .sketch-studio .quality-row > button.active, .sketch-app.dark-glass .sketch-studio .utility-scale-options button.active, .sketch-app.dark-glass .viewport-layout-toggle button.active, .sketch-app.dark-glass .sequence-tabs button.active, .sketch-app.dark-glass .treatment-options button.active, .sketch-app.dark-glass .ai-usefulness button.active, .sketch-app.dark-glass .signed-list button.active, .sketch-app.dark-glass .sketch-worklist tbody tr.is-preview td` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2340` | `.sketch-app.dark-glass .side-nav button.active, .sketch-app.dark-glass .sketch-chip.on, .sketch-app.dark-glass .filter-tabs button.active, .sketch-app.dark-glass .chip-group button.active, .sketch-app.dark-glass .session-filters button.active, .sketch-app.dark-glass .sketch-tools-rail button.on, .sketch-app.dark-glass .sketch-studio .review-nav button.active, .sketch-app.dark-glass .sketch-studio .quality-row > button.active, .sketch-app.dark-glass .sketch-studio .utility-scale-options button.active, .sketch-app.dark-glass .viewport-layout-toggle button.active, .sketch-app.dark-glass .sequence-tabs button.active, .sketch-app.dark-glass .treatment-options button.active, .sketch-app.dark-glass .ai-usefulness button.active, .sketch-app.dark-glass .signed-list button.active, .sketch-app.dark-glass .sketch-worklist tbody tr.is-preview td` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2358` | `.sketch-app.dark-glass .sketch-search, .sketch-app.dark-glass .sketch-sort select, .sketch-app.dark-glass .search-field, .sketch-app.dark-glass .hod-doctor-filter select, .sketch-app.dark-glass .fallback-assign select, .sketch-app.dark-glass .emergency-room-panel select, .sketch-app.dark-glass .create-consultation-panel select, .sketch-app.dark-glass .create-consultation-panel input:not([type="checkbox"]), .sketch-app.dark-glass .create-consultation-panel textarea, .sketch-app.dark-glass .assign-chairman-form select, .sketch-app.dark-glass .assign-chairman-form input[type="text"], .sketch-app.dark-glass .media-invite-row select, .sketch-app.dark-glass .form-label input, .sketch-app.dark-glass .form-label textarea` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2359` | `.sketch-app.dark-glass .sketch-search, .sketch-app.dark-glass .sketch-sort select, .sketch-app.dark-glass .search-field, .sketch-app.dark-glass .hod-doctor-filter select, .sketch-app.dark-glass .fallback-assign select, .sketch-app.dark-glass .emergency-room-panel select, .sketch-app.dark-glass .create-consultation-panel select, .sketch-app.dark-glass .create-consultation-panel input:not([type="checkbox"]), .sketch-app.dark-glass .create-consultation-panel textarea, .sketch-app.dark-glass .assign-chairman-form select, .sketch-app.dark-glass .assign-chairman-form input[type="text"], .sketch-app.dark-glass .media-invite-row select, .sketch-app.dark-glass .form-label input, .sketch-app.dark-glass .form-label textarea` | `border-color` | `var(--line-strong)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2360` | `.sketch-app.dark-glass .sketch-search, .sketch-app.dark-glass .sketch-sort select, .sketch-app.dark-glass .search-field, .sketch-app.dark-glass .hod-doctor-filter select, .sketch-app.dark-glass .fallback-assign select, .sketch-app.dark-glass .emergency-room-panel select, .sketch-app.dark-glass .create-consultation-panel select, .sketch-app.dark-glass .create-consultation-panel input:not([type="checkbox"]), .sketch-app.dark-glass .create-consultation-panel textarea, .sketch-app.dark-glass .assign-chairman-form select, .sketch-app.dark-glass .assign-chairman-form input[type="text"], .sketch-app.dark-glass .media-invite-row select, .sketch-app.dark-glass .form-label input, .sketch-app.dark-glass .form-label textarea` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2369` | `.sketch-app.dark-glass .sketch-search:focus, .sketch-app.dark-glass .sketch-sort select:focus, .sketch-app.dark-glass .search-field:focus-within, .sketch-app.dark-glass .form-label input:focus, .sketch-app.dark-glass .form-label textarea:focus, .sketch-app.dark-glass :focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2371` | `.sketch-app.dark-glass .sketch-search:focus, .sketch-app.dark-glass .sketch-sort select:focus, .sketch-app.dark-glass .search-field:focus-within, .sketch-app.dark-glass .form-label input:focus, .sketch-app.dark-glass .form-label textarea:focus, .sketch-app.dark-glass :focus-visible` | `border-color` | `var(--accent)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2379` | `.sketch-app.dark-glass .clinical-composer, .sketch-app.dark-glass .ai-draft-preview, .sketch-app.dark-glass .sign-summary, .sketch-app.dark-glass .confidence-bar` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2380` | `.sketch-app.dark-glass .clinical-composer, .sketch-app.dark-glass .ai-draft-preview, .sketch-app.dark-glass .sign-summary, .sketch-app.dark-glass .confidence-bar` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2386` | `.sketch-app.dark-glass .clinical-composer > textarea, .sketch-app.dark-glass .clinical-section textarea` | `color` | `var(--ink)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2392` | `.sketch-app.dark-glass .preview-sequences div, .sketch-app.dark-glass .scan, .sketch-app.dark-glass .approved-scan` | `background` | `var(--scan-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2393` | `.sketch-app.dark-glass .preview-sequences div, .sketch-app.dark-glass .scan, .sketch-app.dark-glass .approved-scan` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2402` | `.sketch-app.dark-glass .sketch-worklist .priority.critical, .sketch-app.dark-glass .priority.critical, .sketch-app.dark-glass .chip.critical, .sketch-app.dark-glass .sla-strip.critical, .sketch-app.dark-glass .sketch-btn.danger, .sketch-app.dark-glass .danger-button` | `background` | `var(--status-critical-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2403` | `.sketch-app.dark-glass .sketch-worklist .priority.critical, .sketch-app.dark-glass .priority.critical, .sketch-app.dark-glass .chip.critical, .sketch-app.dark-glass .sla-strip.critical, .sketch-app.dark-glass .sketch-btn.danger, .sketch-app.dark-glass .danger-button` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2404` | `.sketch-app.dark-glass .sketch-worklist .priority.critical, .sketch-app.dark-glass .priority.critical, .sketch-app.dark-glass .chip.critical, .sketch-app.dark-glass .sla-strip.critical, .sketch-app.dark-glass .sketch-btn.danger, .sketch-app.dark-glass .danger-button` | `color` | `var(--status-critical)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2414` | `.sketch-app.dark-glass .sketch-worklist .priority.warning, .sketch-app.dark-glass .sketch-worklist .priority.normal, .sketch-app.dark-glass .priority.warning, .sketch-app.dark-glass .chip.warning, .sketch-app.dark-glass .sla-strip.warning, .sketch-app.dark-glass .engine-pill.paused, .sketch-app.dark-glass .engine-pill.connecting` | `background` | `var(--status-warning-bg)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2415` | `.sketch-app.dark-glass .sketch-worklist .priority.warning, .sketch-app.dark-glass .sketch-worklist .priority.normal, .sketch-app.dark-glass .priority.warning, .sketch-app.dark-glass .chip.warning, .sketch-app.dark-glass .sla-strip.warning, .sketch-app.dark-glass .engine-pill.paused, .sketch-app.dark-glass .engine-pill.connecting` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2416` | `.sketch-app.dark-glass .sketch-worklist .priority.warning, .sketch-app.dark-glass .sketch-worklist .priority.normal, .sketch-app.dark-glass .priority.warning, .sketch-app.dark-glass .chip.warning, .sketch-app.dark-glass .sla-strip.warning, .sketch-app.dark-glass .engine-pill.paused, .sketch-app.dark-glass .engine-pill.connecting` | `color` | `var(--status-warning)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2423` | `.sketch-app.dark-glass .engine-pill, .sketch-app.dark-glass .workflow-chip, .sketch-app.dark-glass .chip.neutral, .sketch-app.dark-glass .chip.info` | `background` | `var(--surface)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2424` | `.sketch-app.dark-glass .engine-pill, .sketch-app.dark-glass .workflow-chip, .sketch-app.dark-glass .chip.neutral, .sketch-app.dark-glass .chip.info` | `border-color` | `var(--line)` |
| `apps/web/src/styles/04-theme-dark-glass.css:2425` | `.sketch-app.dark-glass .engine-pill, .sketch-app.dark-glass .workflow-chip, .sketch-app.dark-glass .chip.neutral, .sketch-app.dark-glass .chip.info` | `color` | `var(--ink)` |
| `apps/web/src/styles/workspace-layout.css:122` | `.role-dashboard .dashboard-notice` | `border` | `var(--ds-border-width) solid var(--ds-divider)` |
| `apps/web/src/styles/workspace-layout.css:123` | `.role-dashboard .dashboard-notice` | `border-radius` | `var(--ds-radius-panel)` |
| `apps/web/src/styles/workspace-layout.css:124` | `.role-dashboard .dashboard-notice` | `background` | `var(--ds-surface)` |
| `apps/web/src/styles/workspace-layout.css:125` | `.role-dashboard .dashboard-notice` | `color` | `var(--ds-text)` |
| `apps/web/src/styles/workspace-layout.css:129` | `.role-dashboard .dashboard-notice[role="alert"]` | `border-color` | `var(--ds-status-critical)` |
| `apps/web/src/styles/workspace-layout.css:130` | `.role-dashboard .dashboard-notice[role="alert"]` | `background` | `var(--ds-status-critical-bg)` |
| `apps/web/src/styles/workspace-layout.css:136` | `.dashboard-notice p` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/styles/workspace-layout.css:155` | `.role-dashboard .fallback-list li` | `border-top` | `var(--ds-border-width) solid var(--ds-divider)` |
| `apps/web/src/styles/workspace-layout.css:172` | `.dashboard-attention, .dark-glass .dashboard-attention .ops-count` | `color` | `var(--ds-status-warning)` |
| `apps/web/src/styles/workspace-layout.css:181` | `.role-dashboard .health-strip .error i` | `background` | `var(--ds-status-critical)` |
| `apps/web/src/styles/workspace-layout.css:185` | `.role-dashboard .health-strip .healthy i` | `background` | `var(--ds-status-success)` |
| `apps/web/src/styles/workspace-layout.css:190` | `.dashboard-metrics` | `border-block` | `var(--ds-border-width) solid var(--ds-divider)` |
| `apps/web/src/styles/workspace-layout.css:211` | `.dashboard-metrics dt, .dark-glass.sketch-app .clinical-facts dt` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/styles/workspace-layout.css:217` | `.dark-glass.sketch-app .dashboard-metrics dd` | `color` | `var(--ds-text)` |
| `apps/web/src/styles/workspace-layout.css:228` | `.dark-glass.sketch-app .clinical-facts` | `border-top` | `var(--ds-border-width) solid var(--ds-divider)` |
| `apps/web/src/styles/workspace-layout.css:241` | `.dark-glass.sketch-app .clinical-facts dd` | `color` | `var(--ds-text)` |
| `apps/web/src/styles/workspace-layout.css:321` | `.viewer-unavailable` | `background` | `var(--ds-surface)` |
| `apps/web/src/styles/workspace-layout.css:326` | `.viewer-unavailable p` | `color` | `var(--ds-text-secondary)` |
| `apps/web/src/styles/workspace-motion.css:2` | `.sketch-app :is(button, a, input, select, textarea, summary):focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |
| `apps/web/src/styles/workspace-motion.css:9` | `.sketch-app :is(.sequence-tabs, .viewport-layout-toggle, .hod-time-select, .filter-tabs) button:hover, .sketch-app :is(.drawer-close-btn, .gcal-pill-btn, .gcal-event-pill, .study-link, .collapse-trigger):hover` | `border-color` | `var(--ds-action-bg)` |
| `apps/web/src/styles/workspace-motion.css:13` | `.sketch-app .study-link:hover` | `color` | `var(--ds-action-bg)` |
| `apps/web/src/styles/workspace-motion.css:18` | `.sketch-app :is(.sequence-tabs, .viewport-layout-toggle) button:is([aria-selected="true"], [aria-pressed="true"])` | `border-color` | `var(--ds-action-bg)` |
| `apps/web/src/styles/workspace-motion.css:26` | `.sketch-app .gcal-detail-drawer:focus-visible` | `outline` | `2px solid var(--ds-focus-ring)` |