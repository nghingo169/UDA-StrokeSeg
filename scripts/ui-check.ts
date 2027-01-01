import { run } from "./app.ts";
import { compare } from "./ui-parity.ts";
import { lint } from "./ui-lint.ts";
import { ratchet, snapshot, evaluateRatchet } from "./ui-ratchet.ts";
import { sheets, reviewStatus } from "./ui-review.ts";
import { checkPrimitives } from "./ui-primitives.ts";
import { loginRegression } from "./ui-login.ts";
import { out, save, read } from "./common.ts";
import { baselinePath, scopedBaseline } from "./ui-scope.ts";
await import("./ui-sanity.ts");
const rows = await run("check");
const captures = await sheets(rows);
checkPrimitives(captures);
const coverage = reviewStatus(captures);
const comparisons = compare(rows);
const violations = await lint();
await loginRegression();
const summary = {
  errors: rows.reduce((a, r) => a + r.errors, 0),
  warnings: rows.reduce((a, r) => a + r.warnings, 0),
  parity: comparisons.filter((r) => r.severity === "ERROR").length,
  lint: violations.length,
  unreviewed: Object.values(coverage).reduce((a, r) => a + r.unreviewed, 0),
};
save(out + "/summary.json", summary);
console.log(summary);
if (summary.unreviewed) process.exitCode = 1;
ratchet(rows);
const originalRows = rows.map(row => {
  const issues = read(row.report).originalIssues;
  if (!issues) throw Error("Missing original audit for " + row.report);
  const counts = {};
  for (const issue of issues) {
    const key = issue.severity + " " + issue.rule;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  const errors = issues.filter(i => i.severity === "ERROR").length;
  return { ...row, counts, errors, warnings: issues.length - errors };
});
const comparison = evaluateRatchet(scopedBaseline(read(baselinePath)), snapshot(originalRows));
save(out + "/original-rules.json", originalRows);
save(out + "/original-ratchet.json", comparison);
console.log("Original rules", comparison.after, "regressions", comparison.failures.length);
if (comparison.after.error || comparison.failures.length) process.exitCode = 1;
