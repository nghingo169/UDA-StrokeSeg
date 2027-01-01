# Frontend Standards (`apps/web` — UDA-StrokeSeg)

All tasks executed inside `apps/web` inherit root rules and enforce these frontend-specific standards automatically.

## 1. Active Skills & Output Mode
- **Visual & Interaction Craft:** Apply `taste-skill` and `impeccable` (`animate`, `delight`, `adapt`) to eliminate generic dashboard templates and calibrate visual density to clinical workflows.
- **Motion Engine (`gsap`):** Follow `gsap` (`SKILL.md`). Register GSAP plugins (`ScrollTrigger`, `Flip`) once at module level; scope React animations inside `gsap.context()` and `gsap.matchMedia()` within `useLayoutEffect` (or `useEffect` when DOM refs are mounted), returning `() => ctx.revert()` on unmount.
- **Communication (`caveman`):** Keep reasoning summaries, implementation notes, and final verification tables compact and direct; omit greetings and filler.

## 2. Design Tokens (`apps/web/.impeccable/design-tokens.md`)
- **Surfaces & Borders** Use the Login palette. Canvas `#0E0F11`, page and panels `#161719`, raised cards `#202124`, 1px divider `#3A3B3E`, control edge `#777A81`. Keep glass, blur and spotlight effects inside the public landing hero.
- **Actions and status** Use Login blue `#7CC4F2` for primary actions and focus, hover `#A5D8F8`, ink `#10151A`. Amber `#F5C451` is for warnings only. Reserve clinical teal for MRI masks and imaging overlays.
- **Scope** Consume `--ds-*` directly from `apps/web/src/styles/design-tokens.css`. Scope selectors to the owning feature. Preserve Be Vietnam Pro 400/500/600, existing sizes, line heights and responsive type rules.
- **Typography:** `Be Vietnam Pro` (`400`, `500`, `600`) for UI prose and headings; `Be Vietnam Pro` (`tabular-nums`) for case IDs, slice indices, lesion volumes (`mL`), `DSC`, and `HD95` metrics.

## 3. View-Specific Motion & Clinical Safeguards
- **Landing (Merged Login) & Story Walkthrough:** Allow expressive depth (`ScrollTrigger`, staged hero reveals, `quickTo` pointer responses). Immediately pause/suppress ambient motion when the login form has `:focus-within` or while typing credentials.
- **Clinical Workspaces (`Worklist`, `Reading Station`, `Physician`, `HoD/IT`, `Schedule`):** Keep transitions crisp (`0.18s`–`0.30s`, `power2.out` / `power3.out`), non-blocking, and free of continuous looping motion during MRI slice scrolling, lesion mask editing, or report sign-off.
- **Accessibility & State Resilience:** Wrap animations in `gsap.matchMedia()` for `(prefers-reduced-motion: reduce)`. Animate GPU-composited properties (`transform`, `opacity`) or `Flip` layout transitions only—never leave elements stuck at `opacity: 0` across route changes or loading, empty, and error states.
- **Clinical Domain Integrity:** Preserve mask/sign-off locking contracts and exact imaging/metric terminology (`UDA-StrokeSeg`, `ISLES-2022`, `DWI`, `ADC`, `FLAIR`, `DSC`, `HD95`).

## 4. Verification Pipeline (`apps/web`)
Before completing any frontend edit, run these commands inside `apps/web` (use `;` instead of `&&` in older Windows PowerShell):
1. `npm run typecheck`
2. `npm run build`
3. If `lint` or frontend test scripts exist in `apps/web/package.json`, run them and report pass/fail status alongside the summary of modified files.
