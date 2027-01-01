import assert from "node:assert/strict";
import { viewports as configured, menus } from "../ui-audit.config.ts";
import { desktop, out, scopedBaseline, baselinePath, viewports } from "./ui-scope.ts";
import { read } from "./common.ts";
import { snapshot, evaluateRatchet, ratchet } from "./ui-ratchet.ts";

const original = read(baselinePath);
const baseline = scopedBaseline(original);
const widths = viewports.map(v => v.join("x"));
assert.equal(out, desktop ? "artifacts/ui-desktop" : "artifacts/ui");
assert.deepEqual(widths, desktop ? ["1440x900", "1280x720", "1024x768"] : configured.map(v => v.join("x")));
assert(configured.some(([width]) => width === 390));
assert.deepEqual(original, read(baselinePath));
const entries = Object.entries(baseline.routes);
const rows = entries.map(([key, value]) => {
  const [route, viewport, state] = key.split("|");
  assert(widths.includes(viewport));
  return { route, viewport, state, errors: value.error, warnings: value.warn, counts: {} };
});
assert.equal(rows.length, Object.keys(original.routes).filter(key =>
  !desktop || !key.includes("|390x844|")).length);
const current = snapshot(rows);
assert.deepEqual(current.totals, baseline.totals);
assert.deepEqual(evaluateRatchet(baseline, current).failures, []);
const increased = snapshot(rows.map((row, index) =>
  index === 0 ? { ...row, errors: row.errors + 1 } : row));
assert(evaluateRatchet(baseline, increased).failures.some(s => s.startsWith(entries[0][0])));
assert.throws(() => snapshot([...rows, rows[0]]), /Duplicate/);
assert.throws(() => snapshot(rows.filter(r =>
  r.route !== "physician-" + menus.physician.split(" ")[0])), /Missing configured capture/);
if (desktop) {
  assert.throws(() => ratchet(rows, true), /cannot update/);
  assert.throws(() => snapshot(rows.filter(r => r.viewport !== "1024x768")), /Missing configured/);
} else {
  assert.equal(original, baseline);
  assert.throws(() => snapshot(rows.filter(r => r.viewport !== "390x844")), /Missing configured/);
}
console.log("PASS", out, widths, rows.length, baseline.totals);

