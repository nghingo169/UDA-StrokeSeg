const { test } = require("node:test");
const assert = require("node:assert/strict");
const { options, untouched, guard, bucketBase } = require("./cloud_web.cjs");

const app = "https://test-preview-abc.vercel.app";
const api = "https://test-api.up.railway.app";
test("preview credentials stay on the pinned app and MRI reads use only the configured public bucket", async () => {
  let handle;
  const context = { routeWebSocket() {}, route(_, fn) { handle = fn; } };
  const bucket = bucketBase({ VITE_ISLES_BASE_URL: "https://project.supabase.co/storage/v1/object/public/isles-2022" });
  const mri = bucket + "sub-strokecase0001/ses-0001/dwi/sub-strokecase0001_ses-0001_dwi.nii.gz";
  const config = { ...options([app]), bucket, bypass: "preview-secret" };
  await guard({ context: () => context }, config, "user", "dummy", {});
  async function attempt(url, headers = {}, method = "GET") {
    let sent;
    await handle({
      request: () => ({ url: () => url, method: () => method, allHeaders: async () => headers, headers: () => headers,
        postDataJSON: () => ({ username: "user", password: "Browser-test-123!" }) }),
      fetch: async opts => { sent = opts; return { status: () => 200 }; },
      abort() {}, fulfill() {},
    });
    return sent;
  }
  const bypass = { "x-vercel-protection-bypass": "preview-secret" };
  const uuid = "00000000-0000-4000-8000-000000000001/";
  const mask = bucket + "predictions/0123456789abcdef/" + uuid + uuid + "mask.nii.gz";
  assert.deepEqual(await attempt(mask), await attempt(mri));
  assert.equal(await attempt(mask + "?x=1"), undefined);
  assert.equal(await attempt(mask, bypass), undefined);
  assert.equal(await attempt(mask.replace("mask.nii.gz", "other.nii.gz")), undefined);
  assert.deepEqual(await attempt(app + "/assets/app.js"), { headers: bypass, maxRedirects: 0 });
  assert.deepEqual(await attempt(app + "/api/v1/auth/login", { "x-workspace-client": "browser" }, "POST"), {
    headers: { ...bypass, "x-workspace-client": "browser" }, maxRedirects: 0,
    postData: { username: "user", password: "dummy" },
  });
  assert.deepEqual(await attempt(mri), { headers: { origin: app, referer: app + "/" }, maxRedirects: 0 });
  for (const invalid of [mri + "?token=x", mri.replace("project.", "other."), mri.replace("isles-2022", "other"), bucket + "notes"]) {
    assert.equal(await attempt(invalid), undefined);
  }
  for (const headers of [bypass, { authorization: "Bearer x" }, { cookie: "test" }]) {
    assert.equal(await attempt(mri, headers), undefined);
  }
  assert.equal(await attempt(mri, {}, "POST"), undefined);
});
test("cloud targets require explicit origins and queue opt-in", () => {
  assert.equal(options([app]).target, undefined);
  for (const bad of ["http://test.vercel.app", app + ".invalid", app + "/other", app + "@evil.vercel.app"]) {
    assert.throws(() => options([bad]));
  }
  assert.throws(() => options([app, "--queue", "x"]));
  assert.throws(() => options([app, "--queue", "../x"], api));
  assert.throws(() => options([app, "--brush", "x"], api));
  assert.equal(options([app, "--queue", "x"], api).target, "x");
});

test("only a completed, unreviewed primary draft is eligible", () => {
  const record = { inference_status: "COMPLETED", inference_mode: "primary", mask_type: "AI_DRAFT",
    mask_approval_status: "DRAFT", mask_id: "1", status: "Routine", case_state: "AwaitingReview",
    series_urls: { dwi: "1", adc: "2", flair: "3" } };
  assert.ok(untouched(record));
  for (const patch of [{ signed: true }, { report_version: 1 }, { clinical_note_draft: {} },
    { mask_type: "HUMAN_REVISION" }, { mask_approval_status: "APPROVED" }, { inference_status: "RUNNING" },
    { inference_mode: "comparison" }, { case_state: "SignedOff" }, { series_urls: {} }]) {
    assert.ok(!untouched({ ...record, ...patch }));
  }
});

test("only the pinned login gets credentials and inference permission expires after one request", async () => {
  let handle;
  const context = { routeWebSocket() {}, route(_, fn) { handle = fn; } };
  const state = {};
  await guard({ context: () => context }, options([app, "--queue", "test"], api), "user", "dummy", state);
  async function attempt(path, body, method = "POST") {
    let sent;
    await handle({
      request: () => ({ url: () => path, method: () => method, postDataJSON: () => body }),
      fetch: async opts => { sent = opts; return { status: () => 200 }; },
      abort() {}, fulfill() {},
    });
    return sent;
  }
  const login = "/api/v1/auth/login";
  const body = { username: "user", password: "Browser-test-123!" };
  assert.equal(await attempt(api + login, body), undefined);
  assert.deepEqual(await attempt(app + login, body), { maxRedirects: 0, postData: { ...body, password: "dummy" } });
  assert.equal(await attempt(app + login, body), undefined);
  const queue = app + "/api/v1/studies/test/inference";
  const model = { model_version_id: "version" };
  assert.equal(await attempt(queue, model), undefined);
  state.armed = "version";
  assert.equal(await attempt(app + "/api/v1/masks/test/revisions", {}), undefined);
  assert.equal(await attempt(app + "/api/v1/consultation/drafts/private", {}, "PUT"), undefined);
  assert.equal(await attempt(queue.replace("test/inference", "other/inference"), model), undefined);
  assert.deepEqual(await attempt(queue, model), { maxRedirects: 0 });
  assert.equal(await attempt(queue, model), undefined);
});
