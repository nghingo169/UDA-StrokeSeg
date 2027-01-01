import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { states } from "../ui-audit.config.ts";
import { viewports } from "./ui-scope.ts";
import { out, read, save } from "./common.ts";

// Use the exact screenshots and measured boxes reviewed for ui:check.
// A box proves layout presence only. Clipping and hit areas stay in the audit.
export function checkPrimitives(manifest) {
  const results = [];
  for (const [width, height] of viewports) {
    const viewport = width + "x" + height;
    for (const state of states) {
      const base = out + "/hod-cases/" + viewport + "-" + state;
      const errors: string[] = [];
      const result = { viewport, state, path: base + ".png", errors };
      results.push(result);
      try {
        const captures = manifest.filter(m => m.route === "hod-cases" &&
          m.viewport === viewport && m.state === state);
        const [capture] = captures;
        if (captures.length !== 1 || capture.path !== result.path)
          throw Error("Expected one matching capture");
        const png = readFileSync(result.path);
        if (createHash("sha256").update(png).digest("hex") !== capture.hash ||
            png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height)
          throw Error("PNG hash or dimensions differ from capture");
        const { rects } = read(base + ".json");
        const boxes = rects.filter(([, , , w, h]) => w > 0 && h > 0)
          .map(([selector]) => selector.replace(/:nth-child\(\d+\)/g, ""));
        const count = pattern => boxes.filter(s => pattern.test(s)).length;
        const expect = (name, pattern, expected = 1) => {
          const actual = count(pattern);
          if (actual !== expected) errors.push(name + ": expected " + expected + ", got " + actual);
        };
        const rows = count(/tbody > tr$/);
        Object.assign(result, { rows, hash: capture.hash, round: capture.round });
        expect("navigation", width > 1024 ? /aside\.rad-nav$/ : /workspace-topbar > button$/);
        expect("main", /^#main-content$/);
        if (state === "loading") expect("loading", /hd-layout > p$/);
        else if (state === "error") expect("retry", /workspace-error > button$/);
        else {
          expect("page heading", /rad-page-head .* > h1$/);
          expect("filter buttons", /hd-tools .* > button$/, 4);
          expect("search", /hd-tools > label\.hd-case-search > input$/);
          expect("table", /hd-center .* > table$/);
          if (state === "empty") expect("empty message", /hd-center > section\.rad-card > p$/);
        }
        const populated = !["empty", "loading", "error"].includes(state);
        const minimum = state === "many" ? 2 : Number(populated);
        const maximum = !populated || state === "one" ? minimum : Infinity;
        if (rows < minimum || rows > maximum)
          errors.push("Unexpected row count for " + state + ": " + rows);
        expect("case details", /^#case-detail$/, Number(populated));
        expect("row status", /tbody .* > span\.hd-badge$/, rows);
        expect("detail status", /^#case-detail > span\.hd-badge$/, Number(populated));
      } catch (error) {
        errors.push(String(error));
      }
    }
  }
  save(out + "/primitives.json", results);
  const failures = results.filter(r => r.errors.length);
  console.log("HoD primitive captures", results.length, "failed", failures.length);
  for (const { path, errors } of failures) console.error(path, errors);
  if (failures.length) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("ui-primitives.ts"))
  checkPrimitives(read(out + "/manifest.json"));
