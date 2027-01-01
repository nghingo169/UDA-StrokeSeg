import { createServer } from "vite";
import { protectMocks } from "./ui-network.ts";
import { launch, out, settle } from "./common.ts";
import { createRequire } from "node:module";
import fs from "node:fs";
import { viewports } from "./ui-scope.ts";
const { PNG } = createRequire(
  new URL("./ui-tools/package.json", import.meta.url),
)("pngjs");
export async function loginRegression() {
  const server = await createServer({
    configFile: "apps/web/vite.config.ts",
    server: {
      host: "127.0.0.1",
      port: 5196,
      strictPort: false,
      open: false,
      watch: null,
    },
    logLevel: "error",
  });
  await server.listen();
  const b = await launch();
  try {
    const origin = new URL(server.resolvedUrls.local[0]).origin;
    const [initialWidth, initialHeight] = viewports[0];
    const p = await b.newPage({
      reducedMotion: "reduce",
      viewport: { width: initialWidth, height: initialHeight },
    });
    await p.route("**/*", (r) => {
      const u = new URL(r.request().url());
      return u.pathname.startsWith("/api/")
        ? r.fulfill({ json: {} })
        : u.origin === origin
          ? r.continue()
          : r.abort();
    });
    await protectMocks(p);
    await p.goto(origin + "/#sign-in", {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await p.locator(".login-card").waitFor({ timeout: 30000 });
    for (const [width, height] of viewports) {
      const current = p.viewportSize();
      if (current?.width !== width || current.height !== height)
        await p.setViewportSize({ width, height });
      await p.mouse.move(0, 0);
      await p.evaluate(async () => {
        await document.fonts.ready;
        document.activeElement.blur();
      });
      await p.waitForTimeout(450);
      await p.locator(".login-card .landing-primary").first().hover();
      await p.waitForTimeout(300);
      await settle(p);
      const actual = PNG.sync.read(
        await p
          .locator(".login-card")
          .screenshot({
            path: out + "/login/" + width + ".png",
            animations: "disabled",
          }),
      );
      const expected = PNG.sync.read(
        fs.readFileSync("tests/ui/login/" + width + ".png"),
      );
      const equal =
        actual.width === expected.width &&
        actual.height === expected.height &&
        actual.data.equals(expected.data);
      console.log(
        "Login",
        width,
        height,
        equal ? "pixel-identical" : "changed",
      );
      if (!equal) {
        process.exitCode = 1;
        // Preserve the failing frame before a standalone run overwrites it.
        const prefix = out + "/login/" + width + "-" + Date.now();
        fs.copyFileSync(out + "/login/" + width + ".png", prefix + "-failed.png");
        await settle(p);
        const later = PNG.sync.read(
          await p.locator(".login-card").screenshot({
            path: prefix + "-later.png",
            animations: "disabled",
          }),
        );
        console.log("Login diagnostic", prefix, {
          sameAsFirst:
            later.width === actual.width &&
            later.height === actual.height &&
            later.data.equals(actual.data),
          sameAsExpected:
            later.width === expected.width &&
            later.height === expected.height &&
            later.data.equals(expected.data),
        });
      }
    }
  } finally {
    await b.close();
    await server.close();
  }
}
if (process.argv[1]?.endsWith("ui-login.ts")) await loginRegression();
