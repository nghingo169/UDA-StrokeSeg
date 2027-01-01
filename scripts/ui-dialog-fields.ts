// Independent interaction check. Does not read or write the ratchet or review log.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { launch, settle } from "./common.ts";
import { mount, open } from "./app.ts";

const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: { host: "127.0.0.1", port: 5198, strictPort: false, open: false, watch: null },
  logLevel: "error",
});
const cases = [
  ["external", [["Full name", "text"], ["Organization", "text"]]],
  ["finalize", [["Current password", "password"]]],
] as const;

try {
  await server.listen();
  const origin = new URL(server.resolvedUrls!.local[0]).origin;
  const browser = await launch();
  try {
    for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [390, 844]]) {
      const touch = width === 390;
      for (const [key, fields] of cases) {
        const page = await mount(browser, origin, "hod", key, "default", touch);
        try {
          await page.setViewportSize({ width, height });
          await settle(page);
          await open(page, "hod", key);
          await settle(page);
          for (const [name, type] of fields) {
            const field = page.getByRole("dialog").getByLabel(name, { exact: true });
            await field.scrollIntoViewIfNeeded();
            const rect = await field.boundingBox();
            const id = `hod-${key} ${width}x${height} ${name}`;
            assert(rect && rect.width >= 44, id);
            assert.equal(await field.getAttribute("type"), type, id);
            assert.equal(rect.height, touch ? 44 : 40, id);
            const top = rect.y + (rect.height - 44) / 2;
            for (const y of [top + 0.5, top + 43.5]) {
              for (const x of [rect.x + 1, rect.x + rect.width / 2, rect.x + rect.width - 1]) {
                await field.evaluate((input) => input.blur());
                assert.equal(await field.evaluate((input) => input === document.activeElement), false, id);
                if (touch) await page.touchscreen.tap(x, y);
                else await page.mouse.click(x, y);
                assert(await field.evaluate((input) => input === document.activeElement),
                  `${id} missed at ${x}, ${y}`);
              }
            }
            console.log("PASS", id);
          }
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
