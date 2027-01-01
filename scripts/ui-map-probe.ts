import { measure } from "./measure.ts";
import { createServer } from "vite";
import { launch, settle, save, out, geometry, map, args } from "./common.ts";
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
  const jobs = Object.keys(map.routes),
    rows = {};
  async function run() {
    while (jobs.length) {
      const route = jobs.shift(),
        [id, state = "default"] = route.split(":"),
        [role, ...parts] = id.split("-"),
        key = parts.join("-");
      const p = await mount(b, origin, role, key, state, false);
      try {
        await open(p, role, key);
        await settle(p);
        rows[route] = await geometry(p, 1);
        if (route === "radiologist-home") {
          await p.evaluate(() => {
            for (const [id, background] of Object.entries({
              declared: "var(--ds-selection-fill)",
              arbitrary: "color-mix(in srgb, red 17%, blue)",
              literal: "rgb(1,2,3)",
              copy: "color-mix(in srgb, var(--ds-action-bg) 20%, var(--ds-canvas))",
            })) {
              const el = document.createElement("button");
              el.id = id;
              el.style.backgroundColor = background;
              el.textContent = id;
              document.body.prepend(el);
            }
          });
          for (const originalRules of [true, false]) {
            const d = await p.evaluate(measure, { ...args, originalRules });
            console.log(
              originalRules,
              d.issues
                .filter(
                  (x) =>
                    x.rule === "token-backgroundColor" &&
                    /^#(declared|arbitrary|literal|copy)$/.test(x.selector),
                )
                .map((x) => x.selector),
            );
          }
        }
      } finally {
        await p.close();
      }
    }
  }
  await Promise.all([run(), run(), run()]);
  save(out + "/reach/app-map.json", rows);
} finally {
  await b.close();
  await server.close();
}
