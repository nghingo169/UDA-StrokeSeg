// Node 22.16+ and Chrome. Supply only an app origin you control.
// node tests/e2e/cloud_web.cjs https://<app>.vercel.app [--queue <study-id>]
// --queue creates one real inference task. Set VITE_WS_BASE_URL to the Railway API origin.
// For a protected Vercel preview, supply UDA_PREVIEW_BYPASS in the process environment.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { parseEnv } = require("node:util");
const { chromium, expect } = require("@playwright/test");
const { accounts, resumeWorkspace } = require("./retained_web.cjs");
const { pixels, confirmQueue } = require("./scientific_web.cjs");

const placeholder = "Browser-test-123!";
let step = "expected trusted https://<app>.vercel.app [--queue <study-id>]";
function options(args, ws) {
  const [base, flag, target] = args;
  assert.match(base, /^https:\/\/[a-z0-9][a-z0-9-]*\.vercel\.app\/?$/);
  assert.ok(args.length === 1 || (args.length === 3 && flag === "--queue" &&
    /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(target)));
  if (target || ws) {
    step = "expected VITE_WS_BASE_URL for the Railway API";
    assert.match(ws, /^(https|wss):\/\/[a-z0-9][a-z0-9-]*\.up\.railway\.app\/?$/);
  }
  return { base: new URL(base).origin, target,
    socket: ws && ws.replace(/^https:/, "wss:").replace(/\/$/, "") + "/api/v1/studies/inference/ws" };
}

function bucketBase(env) {
  const raw = env.UDA_ISLES_BASE_URL ?? env.ISLES_BASE_URL ?? env.VITE_ISLES_BASE_URL;
  if (!raw) return;
  assert.match(raw, /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/isles-2022\/?$/);
  return raw.replace(/\/$/, "") + "/";
}

function untouched(study) {
  return study?.inference_status === "COMPLETED" && study.inference_mode === "primary" &&
    study.mask_type === "AI_DRAFT" && study.mask_approval_status === "DRAFT" && !!study.mask_id &&
    study.case_state === "AwaitingReview" && ["Critical", "Priority", "Routine", "AwaitingReview"].includes(study.status) &&
    !study.signed && !study.report_version && !study.has_signed_mask &&
    !study.clinical_note && !study.clinical_note_draft && !study.consultation_addenda?.length &&
    ["dwi", "adc", "flair"].every(key => !!study.series_urls?.[key]);
}

async function guard(page, config, username, password, state) {
  const { base, socket, target, bucket, bypass } = config;
  await page.context().routeWebSocket("**/*", ws => {
    if (ws.url() !== socket) return ws.close();
    const server = ws.connectToServer();
    server.onMessage(message => {
      if (String(message).includes("InferenceCompleted")) state.completedEvent = true;
      ws.send(message);
    });
  });
  await page.context().route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const action = method + " " + url.pathname;
    try {
      if (url.origin !== base) {
        if (method !== "GET" || !bucket || !url.href.startsWith(bucket)) return route.abort();
        const key = url.href.slice(bucket.length);
        const prediction = /^predictions\/[a-f0-9]{16}\/(?:[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\/){2}mask\.nii\.gz$/;
        if (!prediction.test(key) &&
            !/^(?:derivatives\/)?(sub-strokecase\d{4})\/ses-0001\/(?:dwi\/|anat\/)?\1_ses-0001_(?:dwi|adc|FLAIR|msk)\.nii\.gz$/.test(key))
          return route.abort();
        const headers = await request.allHeaders();
        if (Object.keys(headers).some(h => /^(authorization|cookie|proxy-authorization|x-vercel-protection-bypass|x-workspace-session|apikey)$/i.test(h)))
          return route.abort();
        const response = await route.fetch({ maxRedirects: 0, headers: { origin: base, referer: base + "/" } });
        assert.equal(response.status(), 200);
        return await route.fulfill({ response });
      }
      const pinned = { maxRedirects: 0 };
      if (bypass) {
        pinned.headers = { ...request.headers(), "x-vercel-protection-bypass": bypass };
        delete pinned.headers["content-length"];
      }
      if (method === "GET" || method === "HEAD") {
        if (!bypass) return route.continue();
        const response = await route.fetch(pinned);
        assert.ok(response.status() < 300 || response.status() >= 400);
        return await route.fulfill({ response });
      }
      if (action === "POST /api/v1/auth/login" && !state.login && !url.search) {
        const body = request.postDataJSON();
        assert.ok(body.username === username && body.password === placeholder);
        state.login = true;
        // The page only receives a placeholder. Never forward credentials on a redirect.
        const response = await route.fetch({ ...pinned, postData: { ...body, password } });
        assert.equal(response.status(), 200);
        return await route.fulfill({ response });
      }
      if (["PUT /api/v1/auth/location", "POST /api/v1/auth/resume", "POST /api/v1/auth/logout"].includes(action) ||
          (state.armed && action === "POST /api/v1/studies/" + target + "/inference" &&
           !url.search && request.postDataJSON().model_version_id === state.armed)) {
        if (action.endsWith("/inference")) state.armed = null;
        const response = await route.fetch(pinned);
        assert.ok(response.status() < 300);
        return await route.fulfill({ response });
      }
    } catch (error) { console.error("Request check",method,url.pathname,error.name); }
    console.error("Blocked request",method,url.pathname);
    state.failed = true;
    return route.abort();
  });
}

async function signedRead(page, base, records) {
  step = "signed case, versioned overlay and MRI";
  const signed = records.find(s => s.report_version && s.has_signed_mask);
  assert.ok(signed);
  const id = encodeURIComponent(signed.id);
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === "/api/v1/series/" + id + "/signed-mask"),
    page.goto(base + "/?study=" + id),
  ]);
  const { mask } = await response.json();
  assert.ok(mask?.report_version === signed.report_version && mask.gzip_base64);
  const result = page.locator(".result-detail");
  await expect(result).toContainText(signed.id, { timeout: 30000 });
  await result.getByText("Recommendation", { exact: true }).waitFor();
  await expect(result.locator("dd")).toHaveCount(7);
  await pixels(page);
  await result.getByRole("button", { name: "Back to worklist" }).click();
  await page.locator("nav button").first().waitFor();
  console.log("Signed report, versioned mask, seven findings and MRI pixels verified");
}

async function inference(page, target, overview, state) {
  step = "worker heartbeat and active checkpoint";
  assert.equal(overview.stats.service, "Running");
  const models = overview.versions.filter(m => /^(ACTIVE|DEPLOYED)$/i.test(m.status));
  assert.equal(models.length, 1);
  assert.match(models[0].checksum, /^[a-f0-9]{64}$/i);
  step = "explicit unreviewed AI draft";
  const [listing] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === "/api/v1/studies"),
    page.locator("nav button").filter({ hasText: "Model versions" }).first().click(),
  ]);
  const before = (await listing.json()).find(s => s.id === target);
  assert.ok(untouched(before) && !state.failed);
  const section = page.getByRole("region", { name: "Study inference" });
  const select = section.getByLabel("Study for inference");
  await select.selectOption({ value: target });
  await expect(select).toHaveValue(target);
  step = "IT queue";
  state.armed = models[0].id;
  const [version, response] = await Promise.all([
    confirmQueue(page, section.getByRole("button", { name: "Queue inference" }), target)
      .then(id => { step = "worker completion within 10 minutes"; return id; }),
    page.waitForResponse(async r => {
      if (new URL(r.url()).pathname !== "/api/v1/studies" || !r.ok()) return false;
      const study = (await r.json()).find(s => s.id === target);
      return study && (["ERROR", "FAILED"].includes(study.inference_status) ||
        (study.inference_status === "COMPLETED" && study.mask_id !== before.mask_id));
    }, { timeout: 600000 }),
  ]);
  step = "worker output";
  const after = (await response.json()).find(s => s.id === target);
  assert.ok(untouched(after) && after.measurement_available && Number.isFinite(after.volume) && after.volume >= 0);
  assert.equal(after.inference_version_id, version);
  assert.equal(after.inference_checkpoint, models[0].checksum);
  await select.selectOption({ value: target });
  await expect(section.getByRole("status")).toContainText("COMPLETED");
  console.log("New worker mask and checkpoint verified", state.completedEvent ? "WebSocket event observed" : "HTTP refresh observed");
}

async function main() {
  const config = options(process.argv.slice(2), process.env.VITE_WS_BASE_URL);
  step = "UDA_E2E_PASSWORD in apps/server/.env";
  const env = parseEnv(readFileSync(resolve(__dirname, "../../apps/server/.env"), "utf8"));
  const password = env.UDA_E2E_PASSWORD;
  assert.ok(password);
  step = "public ISLES bucket";
  config.bucket = bucketBase({ ...env, ...process.env });
  config.bypass = process.env.UDA_PREVIEW_BYPASS;
  step = "Chrome launch";
  const browser = await chromium.launch({ channel: "chrome", executablePath: process.env.CHROME_BIN });
  try {
    for (const account of accounts) {
      const [role, username] = account;
      if (process.env.UDA_CHECK_ROLE && role !== process.env.UDA_CHECK_ROLE) continue;
      step = role + " login and workspace restore";
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
      page.setDefaultTimeout(90000);
      const state = {};
      page.on("pageerror", e => { console.error("Page error",e.name,e.stack?.match(/assets\/[\w.-]+:\d+:\d+/)?.[0]); state.failed = true; });
      page.on("response", r => {
        if (r.url().startsWith(config.base + "/api/") && r.status() >= 400) {
          console.error("HTTP error",new URL(r.url()).pathname,r.status());
          state.failed = true;
        }
      });
      await guard(page, config, username, password, state);
      try {
        const data = await resumeWorkspace(page, account, config.base, placeholder);
        if (role === "radiologist") await signedRead(page, config.base, data);
        if (role === "it" && config.target) await inference(page, config.target, data, state);
        step = role + " browser and request checks";
        assert.ok(state.login && !state.failed);
      } finally {
        const logout = page.getByRole("button", { name: /sign out|log out/i }).first();
        if (await logout.isVisible()) {
          const [out] = await Promise.all([
            page.waitForResponse(r => r.url() === config.base + "/api/v1/auth/logout"), logout.click(),
          ]);
          if (out.status() !== 204) step = role + " logout " + out.status();
          assert.equal(out.status(), 204);
        }
        await page.close();
      }
    }
  } finally { await browser.close(); }
}

module.exports = { options, untouched, guard, bucketBase };
if (require.main === module) main().catch(error => {
  console.error("Cloud check failed", step, error.name);
  process.exitCode = 1;
});
