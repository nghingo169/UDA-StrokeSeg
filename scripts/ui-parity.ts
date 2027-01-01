import { createRequire } from "node:module";
import { read, save, out, map } from "./common.ts";
import { run } from "./app.ts";
import { limits } from "../ui-audit.config.ts";
const { PNG } = createRequire(
  new URL("./ui-tools/package.json", import.meta.url),
)("pngjs");
import fs from "node:fs";
export function pixels(a, b, path) {
  const [x, y] = [a, b].map((p) => PNG.sync.read(fs.readFileSync(p)));
  const pair = new PNG({ width: 2880, height: 900 }),
    diff = new PNG({ width: 1440, height: 900 });
  for (const [i, img] of [x, y].entries())
    PNG.bitblt(img, pair, 0, 0, 1440, 900, 1440 * i, 0);
  for (let i = 0; i < x.data.length; i++)
    diff.data[i] = i % 4 === 3 ? 255 : Math.abs(x.data[i] - y.data[i]);
  save(path + "-pair.png", PNG.sync.write(pair));
  save(path + "-diff.png", PNG.sync.write(diff));
}
export function deltas(a, b) {
  const changes = [];
  for (const k of ["sidebar", "content", "panel", "detail"]) {
    const x = a.result[k],
      y = b.result[k];
    if (!x && !y) continue;
    if (!x || !y) {
      changes.push({ k, missing: x ? "app" : "board", severity: "ERROR" });
      continue;
    }
    const field = k === "content" ? "padding" : "width";
    const expected =
      k === "sidebar" ? limits.sidebar : k === "content" ? x.padding : x.box[2];
    const actual = field === "padding" ? y.padding : y.box[2];
    const delta = actual - expected;
    changes.push({
      k,
      field,
      expected,
      actual,
      delta,
      severity: Math.abs(delta) > limits.rect ? "ERROR" : "PASS",
    });
  }
  for (const field of ["columns", "tabs", "buttons", "order"]) {
    const x = a.structure?.[field],
      y = b.structure?.[field];
    if (!x || !y) {
      changes.push({ field, severity: "ERROR", missing: "structure metadata" });
      continue;
    }
    const norm = (v) => (field === "order" ? v : [...new Set(v)].sort());
    if (JSON.stringify(norm(x)) !== JSON.stringify(norm(y)))
      changes.push({ field, expected: x, actual: y, severity: "ERROR" });
  }
  return changes;
}
export function compare(rows) {
  const boards = read(out + "/sanity.json"),
    report = [];
  for (const [route, entry] of Object.entries(map.routes)) {
    const [id, state = "default"] = route.split(":");
    const app = rows.find(
      (x) => x.route === id && x.state === state && x.viewport === "1440x900",
    );
    if (process.env.UI_ROUTE && process.env.UI_ROUTE !== id) continue;
    const board = boards.find((x) => x.route === route);
    if (!board?.shot || !app?.shot) {
      report.push({
        route,
        status: !board
          ? "missing board"
          : !board.shot
            ? "missing board capture"
            : "missing capture",
        severity: "ERROR",
      });
      continue;
    }
    const a = read(board.report).parity,
      b = read(app.report).parity;
    const changes = deltas(a, b);
    pixels(board.shot, app.shot, out + "/" + id + "/" + state);
    report.push({
      route,
      changes,
      removed: a.copy.filter((s) => !b.copy.includes(s)),
      added: b.copy.filter((s) => !a.copy.includes(s)),
      severity: changes.some((c) => c.severity === "ERROR") ? "ERROR" : "PASS",
    });
  }
  save(out + "/parity.json", report);
  if (report.some((x) => x.severity === "ERROR")) process.exitCode = 1;
  return report;
}
if (import.meta.main || process.argv[1]?.endsWith("ui-parity.ts")) {
  await import("./ui-sanity.ts");
  compare(await run("parity"));
}
