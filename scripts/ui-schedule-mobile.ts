import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createServer } from "vite";
import { launch, out, settle } from "./common.ts";
import { mount, open } from "./app.ts";

const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: { host: "127.0.0.1", port: 5198, strictPort: false, open: false, watch: null },
  logLevel: "error",
});
await server.listen();
try {
  const browser = await launch();
  try {
    const origin = new URL(server.resolvedUrls.local[0]).origin;
    const page = await mount(browser, origin, "radiologist", "schedule", "many", false);
    const dir = out + "/checks/schedule-mobile";
    await mkdir(dir, { recursive: true });
    const shot = (name) => page.screenshot({ path: dir + "/" + name + ".png", animations: "disabled" });
    const session = await page.context().newCDPSession(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    await open(page, "radiologist", "schedule");
    await settle(page);
    assert(await page.evaluate(() => innerWidth === 390 && innerHeight === 844 && matchMedia("(pointer: coarse)").matches));
    const grid = page.locator(".gcal-main-grid .week-scroll");
    const entries = grid.locator(".week-entry");
    await entries.nth(17).waitFor({ state: "attached", timeout: 10000 });
    await page.evaluate(async () => { await document.fonts.ready; });
    const rows = await entries.evaluateAll((buttons) => buttons.map((button) => {
      const r = button.getBoundingClientRect();
      const day = button.closest(".week-day");
      return {
        id: button.querySelector("strong").textContent.trim(),
        time: button.querySelector("span").textContent.trim(),
        day: Array.from(day.parentElement.querySelectorAll(".week-day")).indexOf(day),
        x: r.x, y: r.y, width: r.width, height: r.height,
      };
    }));
    console.table(rows);
    assert.equal(rows.length, 18);
    assert.equal(new Set(rows.map((row) => row.id)).size, 18);
    for (const [i, row] of rows.entries()) {
      assert.equal(row.day, 5, row.id + " must be on Saturday");
      assert.match(row.time, /^14:30/);
      assert.equal(row.y, rows[0].y, row.id);
      assert(row.width >= 44 && row.height >= 44, row.id + " target below 44px");
      for (const other of rows.slice(0, i)) {
        assert(row.x >= other.x + other.width || other.x >= row.x + row.width,
          row.id + " overlaps " + other.id);
      }
    }

    async function checkJoin(panel, name) {
      const join = panel.getByRole("button", { name: "Join consultation", exact: true });
      await join.waitFor({ state: "visible", timeout: 5000 });
      await join.scrollIntoViewIfNeeded();
      const colors = await join.evaluate((button) => {
        const { color, backgroundColor } = getComputedStyle(button);
        function luminance(rgb) {
          const [r, g, b] = rgb.match(/[\d.]+/g).map(Number).map((value) => {
            const c = value / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        }
        return { color, backgroundColor, contrast: (luminance(backgroundColor) + 0.05) / (luminance(color) + 0.05) };
      });
      console.log(name, colors);
      await shot(name);
      assert(colors.contrast >= 4.5, name + " contrast below 4.5:1");
    }

    await checkJoin(page.locator(".gcal-summary"), "summary");
    const drawer = page.locator(".gcal-detail-drawer");
    for (const [i, row] of rows.entries()) {
      const entry = entries.nth(i);
      await entry.evaluate((button) => button.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
      await page.evaluate(() => new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const point = await entry.evaluate((button) => {
        const r = button.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        return { x, y, hit: button.contains(document.elementFromPoint(x, y)) };
      });
      assert(point.hit, row.id + " is obscured or outside the scroll area");
      if ([0, 8, 17].includes(i)) await shot("lane-" + (i + 1));
      const touchPoints = [{ x: point.x, y: point.y }];
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await drawer.waitFor({ state: "visible", timeout: 5000 });
      const label = drawer.getByText("Consultation ID · " + row.id, { exact: true });
      assert(await label.isVisible(), row.id + " missing in visible drawer details");
      if ([0, 8, 17].includes(i)) {
        await checkJoin(drawer, i === 0 ? "drawer" : "drawer-" + (i + 1));
      }
      await drawer.getByRole("button", { name: "Close event details" }).click();
      await drawer.waitFor({ state: "hidden", timeout: 5000 });
      console.log("PASS", row.id);
    }
    console.log("PASS 390x844 Saturday 14:30 · 18/18 distinct touch targets", dir);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
