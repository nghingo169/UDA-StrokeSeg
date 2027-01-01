import fs from "node:fs";
const read = (f) => JSON.parse(fs.readFileSync(f)),
  rows = read("artifacts/ui/check.json");
const all = [],
  current = [],
  widths = new Map(),
  summary = [],
  reach = [],
  repro = [];
const list = [
  "Shell",
  "Sidebar",
  "PageHeader",
  "DataTable",
  "TabChips",
  "Dialog",
  "SidePanel",
  "ToolRail",
  "Charts",
  "WeekGrid",
  "Shared controls",
  "Other content",
];
function component(s, r) {
  if (
    /dialog|drawer|modal|backdrop|focus-|scroll-lock|desk-footer/.test(
      s + " " + r,
    )
  )
    return "Dialog";
  if (/week-|mini-cal|gcal-|schedule-grid/.test(s)) return "WeekGrid";
  if (/rad-nav|rad-shift/.test(s)) return "Sidebar";
  if (/toolbar|tabs|chip|rad-controls/.test(s)) return "TabChips";
  if (/tool|slice-|sequence-label|viewer/.test(s)) return "ToolRail";
  if (/chart|donut|graph|spark/.test(s)) return "Charts";
  if (/table|\btd\b|\btr\b|\bth\b/.test(s)) return "DataTable";
  if (/panel|detail|side|rail|preview|desk-grid/.test(s)) return "SidePanel";
  if (/header|heading|page-head|\bh1|\bh2/.test(s)) return "PageHeader";
  if (/button|input|select|target|control/.test(s + " " + r))
    return "Shared controls";
  if (/viewport|alignment|edge|layout-shift/.test(r) || s === "#root")
    return "Shell";
  return "Other content";
}
const table = (head, body) =>
  "\n| " +
  head.join(" | ") +
  " |\n|" +
  head.map(() => "---").join("|") +
  "|\n" +
  body
    .map(
      (row) =>
        "| " +
        row.map((x) => String(x).replaceAll("|", "∣")).join(" | ") +
        " |",
    )
    .join("\n") +
  "\n";
const group = (a, k) =>
  Object.entries(Object.groupBy(a, k)).sort(
    (a, b) => b[1].length - a[1].length,
  );
const code = (s) => "`" + s + "`";
const verdict = {
  control: [
    "SPEC CONFLICT",
    "Split sidebar CTA from real height, radius or border deviations. Enforce 40/6/1 and coarse 44.",
  ],
  "panel-width": [
    "SPEC CONFLICT",
    "Stacked panels fill parent. Keep 400 in a meeting row.",
  ],
  radius: [
    "SPEC CONFLICT",
    "Clinical rail has square edges. Require 8 unless approved.",
  ],
  edge: [
    "SPEC CONFLICT",
    "Separate full-bleed workspace from missing gutters in nested cards.",
  ],
  overlap: [
    "FALSE POSITIVE",
    "Recheck visible intersections within scroll clips. Preserve any residual collisions.",
  ],
  covered: [
    "FALSE POSITIVE",
    "Compare fixed bars with visible portions of calendar cells after clipping.",
  ],
  target: ["REAL DEFECT", "Reflow tight rows before adding hit padding."],
  viewport: [
    "SPEC CONFLICT",
    "Separate scroll offsets after navigation from inaccessible overflow.",
  ],
  "text-clip": [
    "FALSE POSITIVE",
    "Check visually hidden accessible labels separately from visible truncation.",
  ],
  "grid-width": [
    "SPEC CONFLICT",
    "Distinguish intentional spans from unequal tracks.",
  ],
  "layout-shift": [
    "REAL DEFECT",
    "Reserve panel and scroll space when opening an overlay.",
  ],
  numerals: [
    "REAL DEFECT",
    "Apply numeric font features only to numeric content and verify mixed labels.",
  ],
  backdrop: [
    "FALSE POSITIVE",
    "Probe native dialog ::backdrop before attributing zero-sized parent to missing dimmer.",
  ],
  footer: [
    "REAL DEFECT",
    "Keep dialog actions inside the viewport with a scrollable body.",
  ],
  "container-clip-X": [
    "FALSE POSITIVE",
    "Recheck top-layer dialog against viewport instead of parent.",
  ],
  "container-clip-Y": [
    "FALSE POSITIVE",
    "Top-layer dialog can extend beyond ancestor without clipping.",
  ],
  "focus-return": ["REAL DEFECT", "Restore focus to the invoking control."],
  "focus-trap": ["REAL DEFECT", "Cycle Tab and Shift+Tab inside modal."],
  "scroll-lock": ["REAL DEFECT", "Lock the document during modal interaction."],
  "focus-ring": ["REAL DEFECT", "Ensure visible keyboard focus on textarea."],
};
for (const r of rows) {
  const d = read(r.report),
    p = read(r.report.replace("/ui/", "/ui/reach/"));
  for (const [a, issues] of [
    [all, d.originalIssues],
    [current, d.issues],
  ])
    for (const i of issues)
      if (i.severity === "ERROR")
        a.push({
          ...i,
          shot: r.shot,
          route: r.route,
          v: r.viewport,
          g: component(i.selector, i.rule),
        });
  for (const [s, rect, rad] of p.panels) {
    const name = s.split(" > ").at(-1).split(":")[0];
    if (
      !/^(aside\.(?!rad-nav)|#.*detail|div\.(desk-panel|cx-minutes-panel|cx-preview)|section.gcal-panel|dialog\.)/.test(
        name,
      )
    )
      continue;
    let k = r.route + "|" + name;
    if (!widths.has(k)) widths.set(k, {});
    (widths.get(k)[r.viewport] ??= new Set()).add(rect[2] + " / " + rad);
  }
  for (const x of p.clipped)
    if (x.bad.length && !x.region.includes(".sr-only:"))
      reach.push({
        severity: "ERROR",
        rule: "unreachable-y",
        shot: r.shot,
        ...x,
      });
  if (p.full)
    repro.push([
      p.full,
      p.bottom || "—",
      p.doc.join("/"),
      p.end?.windowY ?? 0,
      p.end?.results.map(([s, t, y]) => s + " " + y + "/" + t).join(", ") ||
        "—",
    ]);
}
if (all.length !== 12175 || current.length !== 4362)
  throw Error("Reconcile the input cohort before publishing");
const rules = group(all, (i) => i.rule);
let details =
  "# Original error ledger\n\nExact selector strings include nth-child and ordered pairs. Values are original audit arrays. Units are CSS pixels, square pixels for intersections, unitless channels for sRGB, and flags for keyboard checks. Each row links to a capture by repository path. Verdict is the primary triage hypothesis for a rule, never a waiver.\n";
for (const [rule, items] of rules) {
  const selectors = group(items, (i) => i.selector),
    n = current.filter((i) => i.rule === rule).length;
  const [status, note] =
    verdict[rule] ??
    (rule.startsWith("token")
      ? [
          "FALSE POSITIVE",
          "Declared selection mixes omitted in v1. Eight backdrop fills remain real token findings.",
        ]
      : rule.startsWith("alignment")
        ? [
            "REAL DEFECT",
            "Align shared shell edges and validate at each breakpoint.",
          ]
        : [
            "SPEC CONFLICT",
            "Separate multi-track grid wraps from actual spacing drift before changing gaps.",
          ]);
  summary.push([
    rule,
    items.length,
    n,
    items.length - n,
    selectors.length,
    status,
    note,
  ]);
  details +=
    "\n## " +
    rule +
    "\n\n" +
    status +
    " · " +
    note +
    "\n" +
    table(
      ["Selector or pair", "Occurrences", "Value", "Component", "Example"],
      selectors
        .slice(0, 10)
        .map(([s, a]) => [
          code(s),
          a.length,
          code(JSON.stringify(a[0].numbers)),
          a[0].g,
          a[0].shot,
        ]),
    );
}
const counts = (a, b) =>
  list.map((g) => [
    g,
    ...[a, b].map((x) => x.filter((i) => i.g === g).length),
    group(
      a.filter((i) => i.g === g),
      (i) => i.rule,
    )
      .map(([k, x]) => k + " ×" + x.length)
      .join(", "),
  ]);
const responsive = (i) => ["390x844", "1024x768"].includes(i.v);
const policy = (i) =>
  responsive(i) &&
  ((/rad-nav/.test(i.selector) && i.rule === "viewport") ||
    (/week-|table-scroll/.test(i.selector) &&
      ["viewport", "covered", "overlap", "container-clip-X"].includes(i.rule)));
const mobile = current.filter(policy);
const lead =
  "# PR1 · blocked · original-rule triage\n\nWorking total 12,175. Current 4,362. All 7,813 differences remain unresolved. Both columns use 812 identical route/state/viewport keys. Neither baseline nor rules changed. The earlier 75,071 inventory below is historical. Comparable baseline 74,903.\n\n[Rule decisions and probes](ui-rule-evidence.md) · [20 sample actions and review evidence](ui-triage-evidence.md) · [Structural triage](ui-parity-triage.md) · [Top ten exact selectors per rule and route ownership](ui-error-ledger.md) · [Panel inventory](ui-panel-widths.md)\n\n## Shared component queues\n\nFirst matching component by selector, with calendar pairs assigned to WeekGrid and modal descendants to Dialog. Zero means no direct attribution by selector. PR1 owns shared changes. Route-specific residuals stay blocked for PR2 approval.\n" +
  table(
    ["Owner", "Original", "Current", "Original rule occurrences"],
    counts(all, current),
  ) +
  "\n## Rules\n" +
  table(
    [
      "Rule",
      "Original",
      "Current",
      "Unresolved delta",
      "Distinct selectors",
      "Verdict",
      "Action",
    ],
    summary,
  ) +
  "\n## Responsive policy\n\nAt ≤1024 use a compact menu bar with focus-trapped drawer, Escape and focus return. Never wrap navigation. Tables and WeekGrid scroll locally with visible edge hints. No horizontal document scrolling. Support the entire workspace from 1024 and keep Home, lists, schedule and consultations reachable at 390.\n\n" +
  mobile.length +
  " current occurrences are a screening pool, not a predicted reduction. This counts viewport flags on navigation and viewport, covered, overlap or horizontal containment flags on week/table scroll selectors at these widths. Some are already scrollable and some involve a second component. Confirmed cleared now 0. A causal after-count requires an approved implementation.\n" +
  table(
    [
      "Width",
      "Current errors",
      "Policy candidates",
      "Viewport and overflow owners",
    ],
    ["390x844", "1024x768"].map((v) => [
      v,
      current.filter((i) => i.v === v).length,
      mobile.filter((i) => i.v === v).length,
      group(
        current.filter(
          (i) => i.v === v && /viewport|clip|covered|overflow/.test(i.rule),
        ),
        (i) => i.g,
      )
        .map(([k, x]) => k + " ×" + x.length)
        .join(", "),
    ]),
  );
details +=
  "\n## Remaining by route and owner\n" +
  table(
    ["Route", "Component", "Original", "Current", "PR", "Current rules"],
    group(all, (i) => i.route + "|" + i.g).map(([k, a]) => {
      const c = current.filter((i) => i.route + "|" + i.g === k);
      return [
        ...k.split("|"),
        a.length,
        c.length,
        a[0].g === "Other content" ? "PR2 pending" : "PR1",
        group(c, (i) => i.rule)
          .map(([k, x]) => k + " ×" + x.length)
          .join(", "),
      ];
    }),
  );
const signature = (i) =>
  i.selector
    .replaceAll(/:nth-child\(\d+\)/g, "")
    .split(" > ")
    .slice(-2)
    .join(" > ") +
  "|" +
  i.numbers;
const totals = new Map(
  group(
    current.filter((i) => i.rule === "control"),
    signature,
  ).map(([k, a]) => [k, a.length]),
);
details +=
  "\n## Control measurements\n\nHeight, radius and border in px. Includes all deviating component signatures.\n" +
  table(
    ["Component suffix", "Measured", "Original", "Current"],
    group(
      all.filter((i) => i.rule === "control"),
      (i) =>
        i.selector
          .replaceAll(/:nth-child\(\d+\)/g, "")
          .split(" > ")
          .slice(-2)
          .join(" > ") +
        "|" +
        i.numbers,
    ).map(([k, a]) => [...k.split("|"), a.length, totals.get(k) ?? 0]),
  );
const write = (p, v) => fs.writeFileSync(p, v);
const old = fs
  .readFileSync("docs/ui-fix-plan.md", "utf8")
  .split("# UI repair plan")
  .at(-1);
write(
  "docs/ui-fix-plan.md",
  lead + "\n## Historical inventory\n\n# UI repair plan" + old,
);
write("docs/ui-error-ledger.md", details);
write(
  "docs/ui-panel-widths.md",
  "# Measured panels · width / radius in CSS pixels\n\nUnion over all states. Includes adjacent calendar rails, previews and modal drawers separately for comparison. Blank indicates no visible match. The meeting rail uses the clinical-panel class inside consultation-layout. Reading station uses the same class in viewer-layout.\n" +
    table(
      ["Route", "Element", "1440", "1280", "1024", "390"],
      [...widths]
        .sort()
        .map(([k, v]) => [
          ...k.split("|"),
          ...["1440x900", "1280x720", "1024x768", "390x844"].map((x) =>
            [...(v[x] || [])].join(", "),
          ),
        ]),
    ),
);
write("artifacts/ui/reach/unreachable.json", JSON.stringify(reach));
write(
  "artifacts/ui/reach/captures.md",
  table(
    [
      "Full",
      "Bottom",
      "Document w/viewport w/document h/viewport h",
      "Window end",
      "Inner end/target",
    ],
    repro,
  ),
);
console.log(
  "Policy",
  mobile.length,
  "unreachable",
  reach.length,
  "captures",
  repro.length,
);
if (reach.length) process.exitCode = 1;
