import { save, read, out } from "./common.ts";
export function baseline(rows, parity, legacy) {
  const groups = {};
  for (const r of rows) {
    const g = (groups[r.route] ??= {
      errors: 0,
      warnings: 0,
      counts: {},
      shots: [],
      failed: 0,
    });
    g.errors += r.errors;
    g.warnings += r.warnings;
    if (r.shot) g.shots.push(r);
    if (r.counts["ERROR capture"]) g.failed++;
    for (const [key, n] of Object.entries(r.counts))
      g.counts[key] = (g.counts[key] || 0) + n;
  }
  const ordered = Object.entries(groups).sort(
    (a, b) => b[1].errors - a[1].errors,
  );
  const failed = rows.filter((r) => r.counts["ERROR capture"]);
  const summary = Object.entries(
    legacy.reduce((a, v) => {
      a[v[2]] = (a[v[2]] || 0) + 1;
      return a;
    }, {}),
  );
  const top = ordered.filter(([, g]) => g.shots.length).slice(0, 10);
  const lines = [
    "# Current workspace baseline",
    "",
    "Playwright Chromium, fixed 26 December 2026 service fixtures. Counts are occurrences across captures, including repeated shared elements. Loading and error are service conditions. A screen may handle them identically. Empty means the fixture’s empty dataset. One and many modify identifiable collections only.",
    "",
    rows.length +
      " attempts, " +
      failed.length +
      " capture failures, " +
      rows.reduce((n, r) => n + r.errors, 0) +
      " errors (includes failed captures), " +
      rows.reduce((n, r) => n + r.warnings, 0) +
      " warnings.",
    "",
    "## Highest error counts",
    "",
    "Ranked by total errors. Each link opens the highest-count successful capture for that screen.",
    "",
    ...top.map(([k, g], i) => {
      const a = g.shots.sort((a, b) => b.errors - a.errors)[0];
      return (
        i +
        1 +
        ". [" +
        k +
        " • " +
        a.viewport +
        " • " +
        a.state +
        "](../" +
        a.shot +
        ") — " +
        g.errors
      );
    }),
    "",
    "## Route and rule counts",
    "",
    "| Route | Errors | Warnings | Failed captures | Severity and rule |",
    "|---|---:|---:|---:|---|",
    ...ordered.map(
      ([k, g]) =>
        "| " +
        k +
        " | " +
        g.errors +
        " | " +
        g.warnings +
        " | " +
        g.failed +
        " | " +
        Object.entries(g.counts)
          .map(([k, v]) => k + " × " + v)
          .join(", ") +
        " |",
    ),
    "",
    "## Capture failures",
    "",
    ...failed.map(
      (r) =>
        "- " +
        [r.route, r.viewport, r.state, read(r.report).issues[0].selector].join(
          " ",
        ),
    ),
    "",
    "## Sketch deviations",
    "",
    "Only clean boards qualify. Excluded references have no measured app delta. See [parity JSON](../artifacts/ui/parity.json).",
    "",
    ...parity.map(
      (r) =>
        "- " +
        r.route +
        " — " +
        (r.status ||
          JSON.stringify(r.changes.filter((c) => c.severity !== "PASS"))),
    ),
    "",
    "## Legacy findings",
    "",
    ...summary.map(([k, v]) => "- " + k + " × " + v),
    "",
    "[Source locations](../artifacts/ui/lint.json). Examples include literal #f5c451 in features/physician/physician.css and local --surface aliases in features/admin/admin.css, features/consultation/meeting.css and consultation-desk.css. Admin, governance and physician each define Schedule.tsx around WeekGrid and their own Badge variants. Review these wrappers for duplication while preserving role-specific behavior. These are review candidates, not proven dead code.",
    "",
    "## Proposed order",
    "",
    "1. Resolve capture failures and board conflicts. Confirm the token contract and panel dimensions.",
    "2. Address shared typography, color, controls, focus, AppShell and modal behavior. Remeasure.",
    "3. Work through the ranked screens above, prioritizing blocked actions and clipping over visual drift.",
  ];
  save("docs/ui-baseline.md", lines.join("\n"));
}
