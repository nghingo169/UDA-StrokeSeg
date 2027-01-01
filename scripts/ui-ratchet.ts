import fs from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { out, read, save } from "./common.ts";
import {
  states,
  menus,
  removedKeys,
  warningReasons,
} from "../ui-audit.config.ts";
import { run } from "./app.ts";
import { baselinePath as path, desktop, scopedBaseline, viewports } from "./ui-scope.ts";
export function snapshot(rows) {
  const routes = {};
  for (const {
    route,
    viewport,
    state,
    errors: error,
    warnings: warn,
    counts,
  } of rows) {
    const k = [route, viewport, state].join("|");
    if (routes[k]) throw Error("Duplicate " + k);
    if (counts["ERROR capture"]) throw Error("Incomplete capture " + k);
    const byRule = {};
    for (const [name, n] of Object.entries(counts)) {
      const key = name.replace(/^(ERROR|WARN) /, "");
      byRule[key] = (byRule[key] || 0) + n;
    }
    routes[k] = { error, warn, byRule };
  }
  for (const [role, names] of Object.entries(menus))
    for (const name of names.split(" "))
      for (const v of viewports)
        for (const s of states) {
          const key = role + "-" + name + "|" + v.join("x") + "|" + s;
          if (!routes[key] && !removedKeys[key]?.trim())
            throw Error("Missing configured capture " + key);
        }
  return {
    generatedAt: new Date().toISOString(),
    commit: execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim(),
    totals: rows.reduce(
      (a, r) => ({ error: a.error + r.errors, warn: a.warn + r.warnings }),
      { error: 0, warn: 0 },
    ),
    routes: Object.fromEntries(Object.entries(routes).sort()),
  };
}
export function evaluateRatchet(before, after, update = false) {
  const failures = [],
    delta = {},
    added = [];
  for (const [key, old] of Object.entries(before.routes)) {
    const cur = after.routes[key];
    if (!cur) {
      if (!removedKeys[key]?.trim()) failures.push("Missing " + key);
      continue;
    }
    const name = key.split("|")[0];
    delta[name] = (delta[name] || 0) + cur.error - old.error;
    if (cur.error > old.error)
      failures.push(key + " errors " + old.error + " -> " + cur.error);
    if (
      cur.warn > old.warn &&
      (update || (cur.warn - old.warn > 2 && !warningReasons[key]?.trim()))
    )
      failures.push(key + " warnings " + old.warn + " -> " + cur.warn);
  }
  for (const key of Object.keys(after.routes))
    if (!before.routes[key]) added.push(key);
  if (after.totals.error > before.totals.error)
    failures.push("Total errors increased");
  if (update && after.totals.warn > before.totals.warn)
    failures.push("Total warnings increased");
  return { before: before.totals, after: after.totals, delta, added, failures };
}
export function ratchet(rows, update = false) {
  if (desktop && update) throw Error("Desktop runs cannot update the baseline");
  const current = snapshot(rows);
  if (!fs.existsSync(path)) throw Error("Missing committed baseline");
  const previous = scopedBaseline(read(path)),
    result = evaluateRatchet(previous, current, update);
  // Keep ratchet.json for the independent pass when both processes run.
  const combined = (desktop || process.env.UI_PR_PARALLEL === "1") && process.argv[1]?.endsWith("ui-check.ts");
  save(out + (combined ? "/check-ratchet.json" : "/ratchet.json"), result);
  console.log("Ratchet", result.before, "->", result.after);
  console.table(result.delta);
  if (result.failures.length) {
    console.error(
      result.failures.length,
      "regressions",
      result.failures.slice(0, 10),
    );
    process.exitCode = 1;
  } else if (update) {
    save(path, JSON.stringify(current, null, 2) + "\n");
    console.log("Baseline updated", path, "SHA-256",
      createHash("sha256").update(fs.readFileSync(path)).digest("hex"));
  } else {
    console.log("Comparison only. Baseline unchanged.");
  }
  return result;
}
if (process.argv[1]?.endsWith("ui-ratchet.ts")) {
  const update = process.argv.includes("--update");
  if (desktop && update) throw Error("Desktop runs cannot update the baseline");
  ratchet(await run("ratchet"), update);
}
