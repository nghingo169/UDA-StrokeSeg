import assert from "node:assert/strict";
import { evaluateRatchet } from "./ui-ratchet.ts";
const row = (a = 0, b = 2, w = 0) => ({
  totals: { error: a + b, warn: w },
  routes: { first: { error: a, warn: w }, second: { error: b, warn: 0 } },
});
const failed = (a, b, update = false) =>
  evaluateRatchet(a, b, update).failures.length > 0;
assert(failed(row(), row(1, 0)));
assert(failed(row(), row(0, 3)));
assert(failed(row(), row(0, 2, 3)));
assert(!failed(row(), row(0, 2, 2)));
assert(failed(row(), row(0, 2, 1), true));
assert(!failed(row(), row(0, 1), true));
const missing = row();
delete missing.routes.first;
assert(failed(row(), missing));
assert.deepEqual(evaluateRatchet(missing, row()).added, ["first"]);
assert(failed(missing, row(0, 2, 1), true));
console.log("Ratchet tests passed");
