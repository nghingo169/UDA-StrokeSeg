import { createServer } from "vite";
import { launch, settle, save, out, geometry } from "./common.ts";
import { open, mount } from "./app.ts";
const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: {
    host: "127.0.0.1",
    port: 5192,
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
  for (const key of [
    "decision",
    "reading-station",
    "sign-off",
    "room",
    "opinions",
    "people",
    "consultation",
  ]) {
    const p = await mount(b, origin, "radiologist", key, "default", false);
    const calls = [],
      errors = [];
    p.on("response", (r) => {
      const url = new URL(r.url());
      if (url.pathname.startsWith("/api/"))
        calls.push([url.pathname, r.status()]);
    });
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 180)));
    if (key === "decision")
      await p.setViewportSize({ width: 1280, height: 720 });
    await open(p, "radiologist", key);
    await settle(p);
    if (key === "decision") {
      await p.waitForTimeout(8000);
      console.log(
        calls,
        errors,
        await p.evaluate(() =>
          document.body.innerText
            .split("\n")
            .filter((t) =>
              /MRI|DWI|FLAIR|ADC|error|failed|series|missing/i.test(t),
            ),
        ),
      );
      await p.screenshot({ path: out + "/reach/mri-wait.png" });
      await p.setViewportSize({ width: 1440, height: 900 });
      await settle(p);
    }
    const data = await p.evaluate(() => {
      const box = (e) => {
        const r = e.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height];
      };
      return [
        "aside.clinical-panel",
        ".sketch-studio-bar",
        "[role=toolbar],.toolbar",
        "[data-ui-region=toolbar]",
        "[data-ui-region=panel]",
      ].map((s) => [s, Array.from(document.querySelectorAll(s)).map(box)]);
    });
    console.log(key, JSON.stringify(data));
    save(out + "/reach/check-" + key + ".json", {
      data,
      parity: await geometry(p, 1),
    });
    await p.close();
  }
} finally {
  await b.close();
  await server.close();
}
