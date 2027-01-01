import { read, launch, map, out, save, settle, geometry } from "./common.ts";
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
    {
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
      const info = await f.evaluate(() =>
        Object.fromEntries(
          [
            ".tb",
            ".tb .chip",
            ".ut a",
            ".main .grid > .card:last-child",
            ".rp",
            ".detail",
            ".app > div > aside",
            ".tabs",
            ".filters",
            ".toolbar",
            "main,.main,.app > div:nth-child(2)",
          ].map((s) => [
            s,
            Array.from(document.querySelectorAll(s))
              .slice(0, 3)
              .map((e) => [
                e.tagName + "." + e.className,
                e.innerText.slice(0, 44),
                Array.from(e.children)
                  .slice(0, 6)
                  .map((c) => c.className),
              ]),
          ]),
        ),
      );
      const candidates = await f.evaluate(() =>
        Array.from(document.querySelectorAll("main *, .main *"))
          .filter((e) => {
            let r = e.getBoundingClientRect();
            return (
              r.x >= 850 && r.width >= 290 && r.height > 100 && r.right >= 1370
            );
          })
          .slice(0, 6)
          .map((e) => [
            e.parentElement.className,
            e.parentElement.getAttribute("style"),
            e.className,
            e.getAttribute("style"),
            e.innerText.slice(0, 25),
            e.getBoundingClientRect().width,
          ]),
      );
      rows.push({ route, candidates, info, parity: await geometry(f, 0) });
    }
  }
  save(out + "/reach/boards.json", rows);
} finally {
  await b.close();
}
