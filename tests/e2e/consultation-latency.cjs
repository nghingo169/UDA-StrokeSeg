const assert = require("node:assert/strict");

const {
  UDA_API_BASE: api,
  UDA_DEMO_PASSWORD: password,
  UDA_E2E_WEB_ORIGIN: web,
  CHROME_BIN: chromePath,
} = process.env;
assert.equal(process.env.UDA_ISOLATED_TEST_DB, "1");
assert(api && password && web && chromePath);

const actors = [
  { role: "Radiologist", username: "lena.morgan", status: 200, portal: ".radiologist-portal", ready: ".radiologist-portal main.rad-main" },
  { role: "Physician", username: "maya.harris", status: 200, portal: ".ph", ready: ".ph main#main-content" },
  { role: "HoD", username: "thomas.nguyen", status: 200, portal: ".hd", ready: ".hd main.rad-main" },
  { role: "IT", username: "alex.nguyen", status: 403, portal: ".it-portal", ready: ".it-portal main" },
];

async function run() {
  const { chromium } = require("playwright");
  const browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const failures = [];
  try {
    for (const actor of actors) {
      const login = await fetch(`${api}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: actor.username, password }),
      });
      assert.equal(login.status, 200, `${actor.role} login`);
      const { access_token: token } = await login.json();
      const samples = [];
      let rows = 0;
      for (let index = 0; index < 12; index++) {
        const start = performance.now();
        const response = await fetch(`${api}/consultation?summary=true`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await response.arrayBuffer();
        samples.push(performance.now() - start);
        assert.equal(response.status, actor.status, `${actor.role} consultation access`);
        if (response.ok) rows = JSON.parse(Buffer.from(body).toString("utf8")).length;
      }
      samples.sort((left, right) => left - right);
      const p95 = samples[Math.ceil(samples.length * 0.95) - 1];
      console.log(JSON.stringify({
        role: actor.role,
        status: actor.status,
        rows,
        p50_ms: Math.round(samples[Math.floor(samples.length * 0.5)]),
        p95_ms: Math.round(p95),
        max_ms: Math.round(samples[samples.length - 1]),
      }));
      if (p95 >= 1000) failures.push(`${actor.role} consultation API p95 exceeded 1 second`);

      const page = await browser.newPage();
      await page.emulateMedia({ reducedMotion: "reduce" });
      let portalStart = null;
      const portalRequests = [];
      const requestStarts = new Map();
      page.on("request", request => {
        if (portalStart !== null) requestStarts.set(request, performance.now());
      });
      page.on("requestfinished", async request => {
        const start = requestStarts.get(request);
        if (start === undefined) return;
        requestStarts.delete(request);
        const response = await request.response();
        portalRequests.push({
          path: new URL(request.url()).pathname,
          type: request.resourceType(),
          status: response?.status(),
          ms: Math.round(performance.now() - start),
        });
      });
      await page.goto(`${web}/login`, { waitUntil: "domcontentloaded" });
      await page.locator("#login-username").fill(actor.username);
      await page.locator("#login-password").fill(password);
      await page.evaluate(selector => {
        const state = { start: performance.now(), attachedMs: null, visibleMs: null, longTasks: [] };
        (window).__portalTiming = state;
        const check = () => {
          const element = document.querySelector(selector);
          if (!element) return false;
          const now = performance.now() - state.start;
          state.attachedMs ??= Math.round(now);
          const style = getComputedStyle(element);
          if (state.visibleMs === null && style.display !== "none" && style.visibility !== "hidden" &&
              element.getBoundingClientRect().height > 0) state.visibleMs = Math.round(now);
          return state.visibleMs !== null;
        };
        const observer = new MutationObserver(() => {
          if (check()) observer.disconnect();
        });
        observer.observe(document.body, {
          attributes: true, childList: true, subtree: true,
        });
        const poll = () => {
          if (!check()) requestAnimationFrame(poll);
          else observer.disconnect();
        };
        requestAnimationFrame(poll);
        new PerformanceObserver(entries => {
          state.longTasks.push(...entries.getEntries()
            .filter(entry => entry.startTime >= state.start)
            .map(entry => Math.round(entry.duration)));
        }).observe({ type: "longtask", buffered: true });
      }, actor.portal);
      portalStart = performance.now();
      await page.locator("#login-credentials").evaluate((form) => form.requestSubmit());
      await page.locator(actor.portal).waitFor();
      const shellReadyMs = await page.evaluate(() => (window).__portalTiming.visibleMs);
      await page.locator(actor.ready).waitFor();
      const workspaceReadyMs = await page.evaluate(() =>
        Math.round(performance.now() - (window).__portalTiming.start));
      const portalTiming = await page.evaluate(() => ({
        attachedMs: (window).__portalTiming.attachedMs,
        visibleMs: (window).__portalTiming.visibleMs,
        shellReadyMs: (window).__portalTiming.visibleMs,
        workspaceReadyMs: Math.round(performance.now() - (window).__portalTiming.start),
        longTasks: (window).__portalTiming.longTasks,
        resources: performance.getEntriesByType("resource")
          .filter(entry => entry.startTime >= (window).__portalTiming.start)
          .filter(entry => /\/api\/v1\/|\/assets\//.test(new URL(entry.name).pathname))
          .map(entry => ({
            path: new URL(entry.name).pathname,
            startMs: Math.round(entry.startTime - (window).__portalTiming.start),
            durationMs: Math.round(entry.duration),
          })),
      }));
      const portalReadyMs = shellReadyMs;
      console.log(JSON.stringify({ role: actor.role, portalTiming }));
      if (shellReadyMs === null || shellReadyMs >= 1000) {
        failures.push(`${actor.role} loading shell exceeded 1 second`);
      }
      const ui = {
        role: actor.role,
        portalReadyMs,
        workspaceReadyMs,
        portalTiming,
        portalRequests: portalRequests.filter(request =>
          request.path.includes("/api/v1/") ||
          (request.path.startsWith("/assets/") && ["script", "stylesheet"].includes(request.type))),
      };
      if (actor.role === "Radiologist") {
        const start = performance.now();
        await page.waitForFunction(() => {
          const card = [...document.querySelectorAll(".rad-home-grid .rad-card")]
            .find((element) => element.querySelector("h2")?.textContent === "Consultations");
          return card && !card.textContent?.includes("Loading consultations…");
        });
        ui.homeConsultationReadyMs = Math.round(performance.now() - start);
        if (ui.homeConsultationReadyMs >= 1000) {
          failures.push("Radiologist Home consultations exceeded 1 second");
        }
      }
      if (actor.status === 200) {
        const start = performance.now();
        await page.locator(".rad-nav nav button").filter({ hasText: "Consultation" }).click();
        await page.locator('.desk-list[aria-busy="false"]').waitFor();
        ui.consultationReadyMs = Math.round(performance.now() - start);
        if (ui.consultationReadyMs >= 1000) {
          failures.push(`${actor.role} consultation UI exceeded 1 second`);
        }
      }
      console.log(JSON.stringify({ ui }));
      await page.close();
    }
    assert.deepEqual(failures, [], failures.join("; "));
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
