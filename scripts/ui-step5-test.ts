import assert from "node:assert/strict";
import { args } from "./common.ts";
import { measure } from "./measure.ts";
import { createServer } from "vite";
import { launch, settle, save, out, geometry } from "./common.ts";
import { open, mount } from "./app.ts";
const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: {
    host: "127.0.0.1",
    port: 5197,
    strictPort: true,
    open: false,
    watch: null,
  },
  logLevel: "error",
});
await server.listen();
const origin = new URL(server.resolvedUrls.local[0]).origin,
  b = await launch();
const label = process.argv[2] || "spacing";
const cases =
  label === "viewer"
    ? [
        "hod-room",
        "hod-decision",
        "hod-opinions",
        "hod-people",
        "physician-room",
        "radiologist-reports",
        "physician-result",
        "radiologist-sign-off",
      ]
    : label === "scroll"
      ? ["radiologist-sign-off"]
      : label === "states"
        ? [
            "it-models-error",
            "radiologist-worklist-error",
            "physician-consultation-error",
            "hod-consultation-error",
            "radiologist-decision",
          ]
        : [
            "physician-notifications",
            "radiologist-sign-off",
            "hod-consultation-error",
            "it-enable",
            "radiologist-home",
            "radiologist-schedule",
            "radiologist-decision",
          ];
const rows = [];
async function worker() {
  while (cases.length) {
    const route = cases.shift(),
      [role, ...parts] = route.split("-"),
      state = parts.at(-1) === "error" ? parts.pop() : "default",
      key = parts.join("-");
    for (const [width, height] of [
      [1440, 900],
      [1280, 720],
      [1024, 768],
      [390, 844],
    ]) {
      const p = await mount(b, origin, role, key, state, width === 390);
      try {
        await p.setViewportSize({ width, height });
        await open(p, role, key, state);
        await p.mouse.move(0, 0);
        await settle(p);
        const data = await p.evaluate(measure, args),
          issues = data.issues.filter((x) => x.severity === "ERROR");
        const shot =
          out + "/step5/" + label + "/" + route + "-" + width + ".png";
        if (key === "sign-off" && (label === "viewer" || label === "scroll")) {
          assert(
            await p
              .locator(".rad-sign-modal .rad-note-gap")
              .evaluate((e) => e.scrollWidth <= e.clientWidth),
          );
          const dialog = p.locator("dialog[open],[role=dialog]").last();
          const last = dialog.locator("button").last();
          await last.scrollIntoViewIfNeeded();
          await settle(p);
          const reachable = await last.evaluate((e) => {
            const r = e.getBoundingClientRect();
            let a = e.parentElement;
            while (a) {
              const s = getComputedStyle(a),
                b = a.getBoundingClientRect();
              if (
                s.overflowY !== "visible" &&
                (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5)
              )
                return false;
              a = a.parentElement;
            }
            return r.top >= 0 && r.bottom <= innerHeight;
          });
          assert(
            reachable,
            "Last sign-off action cannot be brought into view at " + width,
          );
        }
        await p.screenshot({ path: shot });
        const findings = issues.filter((x) =>
          [
            "hit-overlap",
            "overlap",
            "target",
            "document-overflow",
            "unreachable-y",
          ].includes(x.rule),
        );
        rows.push({ route, width, shot, findings, errors: issues.length });
        console.log(
          route,
          width,
          issues.length,
          ...["target", "hit-overlap", "overlap"].map(
            (k) => findings.filter((x) => x.rule === k).length,
          ),
        );
        if (
          findings.some(
            (x) =>
              x.rule === "hit-overlap" ||
              x.rule === "document-overflow" ||
              (x.rule === "overlap" &&
                /password-toggle|cx-panel-alerts|scan-side/.test(x.selector)),
          )
        )
          process.exitCode = 1;
        if (label === "states" && key === "decision")
          assert.equal(
            (await p.locator(".cs-viewport canvas").count()) >= 3,
            true,
          );
        if (label === "states" && state === "error") {
          const action = p.locator(".workspace-error button");
          assert.equal(await action.count(), 1);
          assert(await action.isVisible());
          const request = p.waitForRequest(
            (req) =>
              req.url().includes("/api/v1/") && !req.url().includes("/auth/"),
          );
          await action.click();
          await request;
        }
      } finally {
        await p.close();
      }
    }
  }
}
try {
  await Promise.all([worker(), worker(), worker()]);
} finally {
  save(out + "/step5/" + label + ".json", rows);
  await b.close();
  await server.close();
}
