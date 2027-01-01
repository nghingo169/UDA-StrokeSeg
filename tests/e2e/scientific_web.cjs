// Launch through scientific_web.py so the brush check only runs on the local clone.
const { chromium, expect } = require("@playwright/test");
const assert = require("node:assert/strict");
const { BASE, UDA_TARGET_STUDY, UDA_E2E_PASSWORD } = process.env;
const mode = process.argv[2];
let step = "start";

const response = (page, path, method = "GET") => page.waitForResponse(r =>
  new URL(r.url()).pathname === "/api/v1/" + path && r.request().method() === method);

async function login(page) {
  step = "sign-in";
  if (mode === "read" && BASE === "https://uda-strokeseg.vercel.app") {
    const { guard, bucketBase, options } = require("./cloud_web.cjs");
    const { resumeWorkspace, accounts } = require("./retained_web.cjs");
    const env = require("node:util").parseEnv(require("node:fs").readFileSync("apps/server/.env", "utf8"));
    const account = accounts.find(([role]) => role === "radiologist");
    assert.ok(env.UDA_E2E_PASSWORD);
    const config = { ...options([BASE]), bucket: bucketBase({...env, ...process.env}) };
    page.on("requestfailed", r => {
      const url = new URL(r.url());
      console.log("Failed resource", r.resourceType(), url.origin === BASE ? "app" :
        url.href.startsWith(config.bucket) ? "storage" : "external", r.failure()?.errorText);
    });
    await guard(page, config, account[1], env.UDA_E2E_PASSWORD, {});
    return resumeWorkspace(page, account, BASE, "Browser-test-123!", 60);
  }
  const it = mode === "queue";
  await page.goto(BASE + "/#sign-in");
  await page.locator("#login-username").fill(it ? "alex.nguyen" : "lena.morgan");
  await page.locator("#login-password").fill(UDA_E2E_PASSWORD);
  const [auth, home] = await Promise.all([
    response(page, "auth/login", "POST"),
    response(page, it ? "admin/overview" : "studies"),
    page.locator("form:has(#login-password) [type=submit]").click(),
  ]);
  assert.equal(auth.status(), 200);
  assert.equal((await auth.json()).role, it ? "it" : "radiologist");
  assert.equal(home.status(), 200);
  await page.locator('button[aria-current="page"]').first().waitFor();
  return home.json();
}

async function confirmQueue(page, button, target) {
  step = "queue confirmation";
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Queue inference" });
  await expect(dialog).toContainText(target);
  const [result] = await Promise.all([
    response(page, "studies/" + encodeURIComponent(target) + "/inference", "POST"),
    dialog.getByRole("button", { name: "Queue inference" }).click(),
  ]);
  assert.equal(result.status(), 202);
  assert.ok(result.request().postDataJSON().model_version_id);
  const task = await result.json();
  assert.equal(task.status, "QUEUED");
  assert.ok(task.task_id);
  console.log("IT POST 202 QUEUED", task.task_id);
  return result.request().postDataJSON().model_version_id;
}

async function queue(page) {
  step = "IT selection";
  assert.ok(UDA_TARGET_STUDY);
  await page.locator("nav button").filter({ hasText: "Model versions" }).first().click();
  const section = page.getByRole("region", { name: "Study inference" });
  const select = section.getByLabel("Study for inference");
  await select.selectOption({ value: UDA_TARGET_STUDY });
  await expect(select).toHaveValue(UDA_TARGET_STUDY);
  const button = section.getByRole("button", { name: "Queue inference" });
  const status = section.getByRole("status");
  if (/\bQUEUED\b/.test(await status.innerText())) {
    await expect(button).toBeDisabled();
    console.log("Existing QUEUED task confirmed, no duplicate POST");
    return;
  }
  await confirmQueue(page, button, UDA_TARGET_STUDY);
  step = "queue refresh";
  await select.selectOption({ value: UDA_TARGET_STUDY });
  await expect(status).toHaveText(/QUEUED|RUNNING/, { timeout: 30000 });
  await expect(button).toBeDisabled();
  if (process.env.UDA_WAIT_WORKER === "1") {
    step = "worker completion in IT";
    await expect(status).toContainText("COMPLETED", { timeout: 180000 });
    await expect(button).toBeEnabled();
    console.log("IT observed COMPLETED without reloading");
  }
}

function cohort(records) {
  step = "scientific cohort";
  assert.equal(records.length, 60);
  assert.equal(new Set(records.map(s => s.id)).size, 60);
  for (const s of records) {
    assert.equal(s.inference_status, "COMPLETED");
    assert.match(s.inference_checkpoint, /^[a-f0-9]{64}$/i);
    if (s.inference_mode === "comparison") {
      const metrics = s.inference_comparison;
      assert.ok(Number.isFinite(metrics.volume_ml) && metrics.volume_ml >= 0);
      assert.ok(Number.isInteger(metrics.clusters) && metrics.clusters >= 0);
    } else {
      assert.equal(s.inference_mode, "primary");
      assert.ok(!s.inference_comparison && s.measurement_available);
    }
  }
  assert.equal(records.filter(s => s.inference_mode === "primary").length, 43);
  assert.equal(records.filter(s => s.inference_mode === "comparison").length, 17);
  console.log("60 completed, 43 primary + 17 comparison, checkpoints and measurements verified");
}

async function pixels(page) {
  step = "MRI pixels";
  await page.locator(".cs-viewport canvas, .cs-viewer-status[role=alert]").first().waitFor();
  assert.equal(await page.locator(".cs-viewer-status[role=alert]").count(), 0);
  await page.locator(".cs-viewport canvas").first().waitFor();
  await page.locator(".cs-viewer-status").first().waitFor({ state: "hidden" });
  await page.waitForFunction(() => {
    const canvas = document.querySelector(".cs-viewport canvas");
    if (!canvas?.width || !canvas.height) return false;
    const probe = document.createElement("canvas");
    probe.width = probe.height = 96;
    const ctx = probe.getContext("2d");
    ctx.drawImage(canvas, 0, 0, 96, 96);
    const data = ctx.getImageData(0, 0, 96, 96).data;
    const tones = new Set();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] === data[i + 1] && data[i] === data[i + 2]) tones.add(data[i]);
    }
    return tones.size > 20;
  });
}

async function station(page, study) {
  await pixels(page);
  step = "lesion volume and diagnostic note";
  const note = page.getByRole("region", { name: "Diagnostic note" });
  const badge = note.getByRole("status").filter({ hasText: "Inference · COMPLETED" });
  await expect(badge.getByTitle(study.inference_checkpoint, { exact: true }))
    .toContainText(study.inference_checkpoint.slice(0, 12));
  await expect(page.locator(".station-metrics .clinical-volume"))
    .toHaveText(study.volume.toFixed(2) + " mL");
  const lines = note.locator(".note-layout");
  await expect(lines.locator('[data-field="Diffusion"][data-recorded="true"]').first()).toContainText("Structure, DWI/ADC");
  await expect(lines.locator("h3")).toHaveText(["1. Detection", "2. Description", "3. Diagnosis", "4. Decision"]);
  return lines.innerText();
}

async function brush(page, study) {
  step = "clone brush";
  await page.getByRole("button", { name: "Brush", exact: true }).click();
  const viewport = page.locator('.cs-viewport[aria-label^="DWI"]').first();
  const box = await viewport.boundingBox();
  const x = box.x + box.width * 0.45, y = box.y + box.height * 0.5;
  const path = "masks/" + encodeURIComponent(study.id) + "/revisions";
  const [save] = await Promise.all([response(page, path, "POST"), (async () => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 28, y + 12, { steps: 12 });
    await page.mouse.up();
  })()]);
  assert.equal(save.status(), 200);
  const revision = await save.json();
  assert.equal(revision.tool, "Brush");
  assert.equal(revision.mask_type, "HUMAN_REVISION");
  assert.equal(revision.parent_mask_id, study.mask_id);
  assert.ok(revision.volume_ml > study.volume);
  step = "clone revision reload";
  const [loaded] = await Promise.all([response(page, path + "/latest"), page.reload()]);
  const reloaded = (await loaded.json()).revision;
  assert.equal(reloaded.mask_id, revision.mask_id);
  assert.ok(reloaded.gzip_base64 === save.request().postDataJSON().gzip_base64);
  await station(page, { ...study, volume: revision.volume_ml });
  console.log("Clone brush revision and saved voxels restored");
}

async function review(page, records) {
  if (mode === "read") cohort(records);
  step = "primary study";
  const study = records.find(s => (!UDA_TARGET_STUDY || s.id === UDA_TARGET_STUDY) &&
      s.inference_mode === "primary" && s.inference_status === "COMPLETED" &&
      !s.report_version && s.volume > 0 && s.mask_type === "AI_DRAFT");
  assert.ok(study && !study.report_version && study.inference_mode === "primary");
  await page.goto(BASE + "/?study=" + encodeURIComponent(study.id));
  const original = await station(page, study);
  if (mode === "brush") return brush(page, study);
  await page.reload();
  assert.ok(original === await station(page, study), "Findings changed after reload");
  console.log("MRI pixels, volume, checkpoint and findings restored");
  step = "signed study";
  const signed = records.find(s => s.report_version && s.has_signed_mask && s.inference_mode === "comparison");
  assert.ok(signed);
  await page.goto(BASE + "/?study=" + encodeURIComponent(signed.id));
  const result = page.locator(".result-detail");
  await expect(result).toContainText(signed.id, { timeout: 30000 });
  await result.getByText("Recommendation", { exact: true }).waitFor();
  await expect(result.locator("dd")).toHaveCount(7);
  await pixels(page);
  console.log("Signed comparison case, seven findings and MRI pixels confirmed");
}

module.exports = { pixels, confirmQueue };
if (require.main === module) (async () => {
  assert.ok(["queue", "read", "brush"].includes(mode));
  assert.ok(new URL(BASE).hostname === "127.0.0.1" ||
    (mode === "read" && BASE === "https://uda-strokeseg.vercel.app"));
  if (mode === "brush") assert.equal(process.env.UDA_BRUSH_CLONE, BASE);
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN ||
    "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.name));
    page.on("response", r => {
      if (r.status() >= 400 && r.url().startsWith(BASE + "/api/")) errors.push(r.status());
    });
    try {
      const records = await login(page);
      if (mode === "queue") await queue(page);
      else await review(page, records);
      assert.deepEqual(errors, []);
    } catch (error) {
      console.error(mode, step, error.name, "line", error.stack?.match(/scientific_web\.cjs:(\d+)/)?.[1], errors);
      await page.screenshot({ path: ".cache/scientific-" + mode + "-failure.png",
        style: "* { color: transparent !important; text-shadow:none !important; -webkit-text-fill-color:transparent !important }",
        mask: [page.locator("input, textarea, canvas, img, video")] }).catch(() => {});
      process.exitCode = 1;
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(step, e.name); process.exitCode = 1; });
