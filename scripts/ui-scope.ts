import { viewports as configured } from "../ui-audit.config.ts";

// The opt-in desktop run has its own outputs. Never persist a partial baseline.
export const desktop = process.argv.includes("--desktop");
export const out = desktop ? "artifacts/ui-desktop" : "artifacts/ui";
export const baselinePath = "artifacts/ui/baseline.json";
export const viewports = desktop ? configured.filter(([width]) => width >= 1024) : configured;
const sizes = new Set(viewports.map(v => v.join("x")));

export function scopedBaseline(baseline) {
  if (!desktop) return baseline;
  const routes = Object.fromEntries(Object.entries(baseline.routes)
    .filter(([key]) => sizes.has(key.split("|")[1])));
  const totals = { error: 0, warn: 0 };
  for (const { error, warn } of Object.values(routes)) {
    totals.error += error;
    totals.warn += warn;
  }
  if (!Object.keys(routes).length) throw Error("No desktop keys in baseline");
  return { ...baseline, routes, totals };
}
