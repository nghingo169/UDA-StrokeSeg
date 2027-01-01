import {
  read,
  launch,
  map,
  out,
  save,
  inspect,
  settle,
  record,
  geometry,
  failed,
} from "./common.ts";
import { pathToFileURL } from "node:url";
import { protectMocks } from "./ui-network.ts";
const b = await launch(),
  rows = [];
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  await p.route(/^https?:/, (r) => r.abort());
  await protectMocks(p);
  await p.clock.setFixedTime(new Date("2026-12-26T07:36Z"));
  await p.goto(pathToFileURL(map.file).href, { timeout: 90000 });
  await p.locator("iframe").last().waitFor({ state: "attached" });
  const frames = await p.locator("iframe").elementHandles();
  if (frames.length !== Object.keys(map.routes).length)
    throw Error("Board manifest changed: " + frames.length);
  for (const [route, { frame: i }] of Object.entries(map.routes)) {
    if (process.env.UI_BOARD && route !== process.env.UI_BOARD) {
      const old = read(out + "/sanity.json").find((r) => r.route === route);
      if (!old) throw Error("Missing board");
      rows.push(old);
      continue;
    }
    const file =
      out + "/boards/" + route.replace(":", "-") + "/1440x900-default.png";
    let shot = null,
      data;
    try {
      const handle = frames[i],
        f = await handle.contentFrame();
      await handle.evaluate((e) => {
        document
          .querySelectorAll("iframe")
          .forEach((a) => (a.style.visibility = "hidden"));
        Object.assign(e.style, {
          visibility: "visible",
          position: "fixed",
          inset: "0",
          zIndex: "10000",
          border: "0",
          transform: "none",
          width: "1440px",
          height: "900px",
        });
        document.body.style.overflow = "hidden";
      });
      await f.locator("#dc-root > *").first().waitFor({ timeout: 5000 });
      await settle(f);
      const bounds = await handle.boundingBox();
      if (
        bounds.x ||
        bounds.y ||
        bounds.width !== 1440 ||
        bounds.height !== 900
      )
        throw Error(JSON.stringify(bounds));
      await p.screenshot({ path: file, animations: "disabled" });
      shot = file;
      const parity = await geometry(f, 0);
      if (map.routes[route].overlay)
        await f
          .locator(map.routes[route].overlay)
          .evaluate((e) => e.setAttribute("data-ui-overlay", ""));
      await handle.focus();
      data = await inspect(p, f);
      data.parity = parity;
    } catch (e) {
      console.error(route, String(e).slice(0, 160));
      data = failed(e);
    }
    const row = record(
      route,
      "1440x900",
      "default",
      data,
      shot,
      out + "/boards",
    );
    rows.push(row);
    console.log(route, row.errors);
  }
} finally {
  await b.close();
}
save(out + "/sanity.json", rows);
const bad = rows.filter((x) => x.errors);
if(process.argv[1]?.endsWith("ui-sanity.ts"))save(
  "docs/sketch-sanity.md",
  [
    "# Sketch sanity",
    "",
    map.file +
      " • 1440×900 • " +
      rows.length +
      " frames • " +
      bad.length +
      " failed • " +
      (rows.length - bad.length) +
      " clean. Static boards cannot demonstrate interactive focus or dismissal.",
    "",
    "| Board | Errors | Warnings | Findings |",
    "|---|---:|---:|---|",
    ...rows.map(
      (x) =>
        "| [" +
        x.route +
        "](../" +
        x.shot +
        ") | " +
        x.errors +
        " | " +
        x.warnings +
        " | " +
        Object.entries(x.counts)
          .map(([k, v]) => k + " × " + v)
          .join(", ") +
        " |",
    ),
    "",
    "## Open questions",
    "",
    "Which boards should be corrected and reapproved? For each listed board, use only structure and copy until fixed.",
    "",
    ...bad.map((x) => "- " + x.route),
  ].join("\n"),
);
if (rows.some(r=>!r.shot||r.counts['ERROR capture'])) process.exitCode = 1;
