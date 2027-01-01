import { spawn } from "node:child_process";
import { availableParallelism, freemem } from "node:os";
import { existsSync, readFileSync, statSync } from "node:fs";

const desktop = process.env.npm_lifecycle_event === "ui:pr:desktop";
if (desktop !== process.argv.includes("--desktop"))
  throw Error("Use npm run ui:pr:desktop for desktop checks, npm run ui:pr for all viewports.");
const out = desktop ? "artifacts/ui-desktop" : "artifacts/ui";
const started = Date.now();
const results = [];
const seconds = start => ((Date.now() - start) / 1000).toFixed(1);
const npm = process.env.npm_execpath;
if (!npm) throw Error("Run npm run ui:pr from the repository root");
const filters = ["UI_ROUTE", "UI_STATE", "UI_WIDTH", ...(desktop ? ["UI_BOARD"] : [])].filter(k => process.env[k]);
if (filters.length) throw Error("PR run requires clearing " + filters.join(", "));

async function run(script, parallel = false) {
  const start = Date.now();
  const args = [npm, "run", script];
  if (desktop && ["ui:check", "ui:ratchet", "ui:review-status"].includes(script))
    args.push("--", "--desktop");
  const child = spawn(process.execPath, args, {
    stdio: "inherit",
    env: { ...process.env, UI_PR_PARALLEL: parallel ? "1" : "0" },
  });
  const code = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (status, signal) => {
      if (signal) reject(Error(script + " interrupted by " + signal));
      else resolve(status);
    });
  });
  results.push({ script, code, seconds: seconds(start) });
  if (code !== 0) process.exitCode = 1;
  return code === 0;
}

function currentRound() {
  const file = out + "/manifest.json";
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8"))[0]?.round : null;
}

async function main() {
  if (desktop) console.log("Desktop only · 1440x900, 1280x720, 1024x768 · " + out);
  if (!(await run("ui:preflight"))) return;
  const ready = await Promise.all(["typecheck", "build", "ui:test"].map(s => run(s)));
  if (!ready.every(Boolean) || !(await run("ui:roles"))) return;

  // Parallel passes each use two pages and their own browser and Vite cache.
  const parallel = process.env.UI_PR_SERIAL !== "1" &&
    availableParallelism() >= 8 && freemem() >= 6 * 1024 ** 3;
  console.log("Independent captures", parallel ? "parallel" : "sequential");
  const before = currentRound();
  if (parallel) {
    await Promise.all([run("ui:check", true), run("ui:ratchet", true)]);
  } else {
    await run("ui:check");
    await run("ui:ratchet");
  }
  // A failed gate can still produce fresh captures. Never report a stale round.
  const after = currentRound();
  if (!after || after === before) throw Error("No new capture manifest for review");
  await run("ui:review-status");
  const rows = JSON.parse(readFileSync(out + "/check.json", "utf8"));
  if (desktop) {
    const summary = {};
    for (const [name, file] of [
      ["Current rules", "check-ratchet.json"],
      ["Original rules", "original-ratchet.json"],
      ["Independent ratchet", "ratchet.json"],
    ]) {
      const path = out + "/" + file;
      if (!existsSync(path) || statSync(path).mtimeMs < started)
        throw Error("Missing fresh desktop result " + path);
      const { after, failures } = JSON.parse(readFileSync(path, "utf8"));
      summary[name] = { errors: after.error, warnings: after.warn, regressions: failures.length };
      if (after.error || failures.length) process.exitCode = 1;
    }
    console.log("Desktop only · " + rows.length + " cases · mobile not evaluated");
    console.table(summary);
  }
  const rooms = rows.filter(row =>
    /^(physician|hod|radiologist)-(room|people|invite|end|opinions|decision|external|secretary|finalize)$/.test(row.route));
  console.log("Meeting audit", {
    reports: rooms.length,
    captured: rooms.filter(row => row.shot).length,
    errors: rooms.reduce((sum, row) => sum + row.errors, 0),
    warnings: rooms.reduce((sum, row) => sum + row.warnings, 0),
    invertedY: rooms.reduce((sum, row) => sum + (row.counts["WARN inverted-Y"] ?? 0), 0),
  });
  const reports = rows.filter(row => row.route === "radiologist-reports");
  console.log("PR10 radiologist-reports", {
    reports: reports.length,
    captured: reports.filter(row => row.shot).length,
    errors: reports.reduce((sum, row) => sum + row.errors, 0),
    warnings: reports.reduce((sum, row) => sum + row.warnings, 0),
    control: reports.reduce((sum, row) => sum + (row.counts["ERROR control"] ?? 0), 0),
    target: reports.reduce((sum, row) => sum + (row.counts["ERROR target"] ?? 0), 0),
  });

  const flowRoutes = new Set([
    "physician-emergency-chair", "physician-invitation", "physician-notifications",
    "hod-consultation", "hod-assign-chair", "hod-awaiting", "hod-minutes", "hod-details", "hod-join",
    "radiologist-consultation", "radiologist-request", "radiologist-duplicate",
    "radiologist-in-person", "radiologist-sent",
    ...rooms.map(row => row.route),
  ]);
  for (const [name, group] of [
    ["PR11 physician-consultation", rows.filter(row => row.route === "physician-consultation")],
    ["PR12 consultation flow", rows.filter(row => flowRoutes.has(row.route))],
  ]) {
    console.log(name, {
      routes: new Set(group.map(row => row.route)).size,
      reports: group.length,
      captured: group.filter(row => row.shot).length,
      errors: group.reduce((sum, row) => sum + row.errors, 0),
      warnings: group.reduce((sum, row) => sum + row.warnings, 0),
    });
  }
}

try {
  await main();
} finally {
  console.table(results);
  console.log(desktop ? "Desktop verification elapsed" : "PR verification elapsed", seconds(started), "s");
}
