# Clinical UI discovery

Repository skill names and applicable commands or references

| Installed name | Purpose |
|---|---|
| impeccable | Load product and design context and operate within the existing system. |
| audit | Check technical quality, accessibility and responsive behavior. |
| critique | Review hierarchy and usability on a rendered screen. |
| polish | Refine alignment and spacing within the scale. |
| extract | Identify reusable primitives and tokens for review. |
| harden | Check state handling and difficult content. |
| adapt | Review different viewport layouts. |
| typeset | Check reading measure and numeric hierarchy. |
| layout | Check grouping and rhythm. |
| animate | Check motion and reduced motion. |
| delight | Consider useful feedback only. |
| design-taste-frontend (taste-skill) | Reject generic composition and filler. |
| system.md | Keep one system of type and controls. |
| layout-v4.md | Check alignment against the approved composition. |
| copy-tells.md | Detect filler copy. |
| icons.md | Keep one icon family. |
| motion.md | Review animation restraint. |
| gsap (user installation) | Scope React timelines and cleanup. |
| caveman (user installation) | Keep reports short. |

Ran impeccable.cmd context from apps/web. Read PRODUCT.md, DESIGN.md and .impeccable/design-tokens.md together. Taste has no existing-project context importer. Its start.mjs deals new palettes and font pairings, excluded here. No dedicated taste settings found. Root .impeccable/config.json selects a build path only. No separate a11y or ban-list command was found in the repo.

Use a dark low-glare clinical desk, action blue #7CC4F2, 1px hairlines and restrained feedback. No workspace gradients, glow, glass, decorative blur or shadows. Glass is limited to the public landing hero. Login defines the shared colors. Use amber only for warnings.

App.tsx selects role portals. Their AppShell nav and local state drive screens, so use rendered buttons instead of guessed URLs or the older workspace.ts list. Reuse WorkspacePrimitives, src/styles/design-tokens.css, tests/e2e/sketch-service.cjs and the isolated portal mount pattern from sketch-roles.cjs. Keep live Playwright tests behind their disposable database guard. No Storybook config found. Playwright Chromium launched with Chrome 159. No *.dc.html found in readable project paths.

## Review log

Accepted impeccable audit and adapt guidance to check rendered geometry, interaction states and keyboard behavior. Accepted design-taste-frontend system guidance to reuse a single scale. Read gsap and caveman guidance for motion limits and concise reporting. No design changes were authorized.

rejected: design-taste-frontend generate fresh palettes and type pairings because the workspace has fixed tokens and one family.

rejected: design-taste-frontend stage hero entrances in clinical workspaces because reading and annotation must remain immediate.
