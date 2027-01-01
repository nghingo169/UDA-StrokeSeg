import assert from "node:assert/strict";
import { createServer } from "vite";
import { launch, settle, save, out, geometry } from "./common.ts";
import { open, mount } from "./app.ts";
const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: {
    host: "127.0.0.1",
    port: 5196,
    strictPort: true,
    open: false,
    watch: null,
  },
  logLevel: "error",
});
await server.listen();
const origin = new URL(server.resolvedUrls.local[0]).origin,
  b = await launch();
try {
  const p = await mount(b, origin, "radiologist", "home", "default", false);
  for (const [width, height] of [
    [1024, 768],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    const trigger = p.getByRole("button", { name: "Open navigation" });
    await trigger.click();
    const dialog = p.locator("dialog.workspace-nav-drawer");
    await dialog.waitFor();
    const buttons = dialog.locator("button:visible");
    await buttons.last().focus();
    await p.keyboard.press("Tab");
    assert(await buttons.first().evaluate((e) => e === document.activeElement));
    await p.keyboard.press("Shift+Tab");
    assert(await buttons.last().evaluate((e) => e === document.activeElement));
    assert(
      await dialog
        .locator(".rad-user strong")
        .evaluate((el) => el.clientWidth > 60),
    );
    await p.screenshot({ path: out + "/step5/drawer-" + width + ".png" });
    await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert(await trigger.evaluate((e) => e === document.activeElement));
    for (const key of ["worklist", "schedule", "home"]) {
      await open(p, "radiologist", key);
      await p.screenshot({
        path: out + "/step5/" + key + "-" + width + ".png",
      });
      const metrics = await p.evaluate(() => [
        innerWidth,
        document.documentElement.scrollWidth,
        document.querySelectorAll("[data-more-right]").length,
      ]);
      console.log(key, metrics);
      assert.equal(metrics[0], metrics[1]);
      if (key === "schedule") {
        const scroll = p.locator(".week-scroll");
        if (await scroll.evaluate((e) => e.scrollWidth > e.clientWidth)) {
          await scroll.evaluate((e) => {
            e.scrollLeft = 0;
          });
          await settle(p);
          assert(
            await scroll.evaluate((e) => e.hasAttribute("data-more-right")),
          );
          await scroll.evaluate((e) => {
            e.scrollLeft = e.scrollWidth;
          });
          await settle(p);
          assert(
            !(await scroll.evaluate((e) => e.hasAttribute("data-more-right"))),
          );
        }
      }
    }
  }
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [1024, 768],
  ]) {
    const station = await mount(
      b,
      origin,
      "radiologist",
      "reading-station",
      "default",
      false,
    );
    await station.setViewportSize({ width, height });
    await open(station, "radiologist", "reading-station");
    const rail = await station.locator(".clinical-panel").boundingBox();
    console.log("reading", width, rail);
    assert.equal(rail.width, 400);
    await station.screenshot({
      path: out + "/step5/reading-" + width + ".png",
    });
    await station.close();
  }
} finally {
  await b.close();
  await server.close();
}
