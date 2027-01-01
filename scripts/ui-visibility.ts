import { launch, read, save, out, settle, args } from "./common.ts";
import { open, mount } from "./app.ts";
import { measure } from "./measure.ts";
import { createServer } from "vite";
function classify(issues) {
  const rect = (e) => e.getBoundingClientRect();
  const clip = (e) => {
    let r = rect(e),
      x = Math.max(0, r.left),
      y = Math.max(0, r.top),
      endX = Math.min(innerWidth, r.right),
      endY = Math.min(innerHeight, r.bottom);
    for (let a = e.parentElement; a; a = a.parentElement) {
      const s = getComputedStyle(a),
        b = rect(a);
      if (s.overflowX !== "visible") {
        x = Math.max(x, b.left + a.clientLeft);
        endX = Math.min(endX, b.left + a.clientLeft + a.clientWidth);
      }
      if (s.overflowY !== "visible") {
        y = Math.max(y, b.top + a.clientTop);
        endY = Math.min(endY, b.top + a.clientTop + a.clientHeight);
      }
    }
    return [x, y, endX, endY];
  };
  return issues.map(({ selector, numbers }) => {
    const [a, b] = selector.split(" / ").map((s) => document.querySelector(s));
    if (!a || !b) return { selector, numbers, kind: "missing" };
    const x = clip(a),
      y = clip(b);
    const area =
      Math.max(0, Math.min(x[2], y[2]) - Math.max(x[0], y[0])) *
      Math.max(0, Math.min(x[3], y[3]) - Math.max(x[1], y[1]));
    return {
      selector,
      numbers,
      x,
      y,
      area,
      kind:
        a.contains(b) || b.contains(a)
          ? "nested"
          : area
            ? "candidate"
            : "outside visible bounds",
    };
  });
}
// Select from the same audit we replay, including pairs clipped in the current audit.
const pairs = (issues) =>
  issues.filter((i) => i.rule === "overlap" && i.severity === "ERROR");
const rows = read(out + "/check.json").flatMap((r) => {
  const { originalIssues } = read(r.report);
  if (!Array.isArray(originalIssues)) throw Error("Missing original audit for " + r.report);
  const issues = pairs(originalIssues);
  return issues.length ? [{ ...r, issues }] : [];
});
const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: {
    host: "127.0.0.1",
    port: 5193,
    strictPort: true,
    open: false,
    watch: null,
  },
  logLevel: "error",
});
await server.listen();
const origin = new URL(server.resolvedUrls.local[0]).origin,
  b = await launch(),
  result = {};
async function worker() {
  while (rows.length) {
    const r = rows.shift(),
      [role, ...parts] = r.route.split("-"),
      key = parts.join("-"),
      [width, height] = r.viewport.split("x").map(Number);
    const p = await mount(b, origin, role, key, r.state, width === 390);
    try {
      await p.setViewportSize({ width, height });
      await open(p, role, key, r.state);
      await settle(p);
      const now = await p.evaluate(measure, { ...args, originalRules: true });
      const issues = r.issues, fresh = pairs(now.issues);
      const unmatchedIssues = [];
      const matched = issues.filter((i) => {
        let n = fresh.findIndex(
          (j) =>
            j.selector === i.selector &&
            Math.abs(j.numbers[0] - i.numbers[0]) < 0.1,
        );
        if (n < 0) {
          unmatchedIssues.push(i);
          return false;
        }
        fresh.splice(n, 1);
        return true;
      });
      result[r.shot] = {
        route: r.route,
        viewport: r.viewport,
        state: r.state,
        original: issues.length,
        unmatched: unmatchedIssues.length,
        unmatchedIssues,
        measured: await p.evaluate(classify, matched),
      };
    } finally {
      await p.close();
    }
  }
}
try {
  await Promise.all([worker(), worker(), worker()]);
  save(out + "/reach/visibility.json", result);
  const counts = new Map();
  for (const shot of Object.keys(result)) {
    const row = result[shot];
    if (!row.route.endsWith("-schedule")) continue;
    for (const issue of [...row.measured, ...row.unmatchedIssues]) {
      const group = issue.selector.includes("aside.rad-nav") ? "sidebar" : "other";
      const key = [row.route, group, issue.kind ?? "unmatched"].join(" / ");
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  console.table(Object.fromEntries(counts));
} finally {
  await b.close();
  await server.close();
}
