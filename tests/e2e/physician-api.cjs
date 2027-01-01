// Run from apps/web against a disposable seeded FastAPI database on loopback only.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

async function run() {
  if (process.env.UDA_ISOLATED_PHYSICIAN_TEST !== "1")
    throw Error("Requires a disposable test database");
  const api = process.env.UDA_API_PROXY || "http://127.0.0.1:18087";
  assert.equal(new URL(api).hostname, "127.0.0.1");
  process.env.VITE_API_BASE_URL = "/";
  process.env.UDA_API_PROXY = api;
  const { createServer } = await import("vite");
  const server = await createServer({
    server: { host: "127.0.0.1", port: 5289, strictPort: false, open: false },
  });
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const errors = [];
    async function login(name) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      page.setDefaultTimeout(15000);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (r.url().includes("/messages")) console.log(r.request().method(), r.status());
      });
      await page.route("**/*", (r) =>
        r.request().url().startsWith(origin) ||
        r
          .request()
          .url()
          .startsWith(api + "/")
          ? r.continue()
          : r.abort(),
      );
      await page.goto(origin + "#sign-in");
      await page.fill("#login-username", name);
      await page.fill("#login-password", "Pass@123");
      await page.locator("#login-credentials button[type=submit]").click();
      await page.locator(".rad-nav").waitFor();
      return page;
    }
    const doctor = await login("maya.harris");
    await doctor.locator(".rad-nav nav button").nth(2).click();
    await doctor
      .locator("tr")
      .filter({ hasText: "AIS-240913-063" })
      .getByText("Open result")
      .click();
    const comment = "Private review " + Date.now();
    await doctor.getByLabel("Private comment").fill(comment);
    await doctor.getByText("Send private comment", { exact: true }).click();
    await doctor.getByText(comment, { exact: true }).waitFor();
    const reader = await login("lena.morgan");
    await reader.locator(".rad-nav nav button").nth(2).click();
    await reader.getByText("AIS-240913-063", { exact: true }).first().click();
    await reader.getByText(comment, { exact: true }).waitFor();
    await reader
      .locator(".report-thread textarea")
      .first()
      .fill("Reply " + comment);
    await reader.getByText("Send reply", { exact: true }).first().click();
    await reader.getByText("Reply " + comment, { exact: true }).waitFor();
    await doctor.getByText("Refresh messages").click();
    await doctor.getByText("Reply " + comment, { exact: true }).waitFor();
    await doctor.getByText("Start consultation", { exact: true }).first().click();
    await doctor.getByText("Clinical-imaging mismatch", { exact: true }).click();
    const created = doctor.waitForResponse(
      (r) => r.url().endsWith("/api/v1/consultation") && r.request().method() === "POST",
    );
    await doctor.getByText("Send request", { exact: true }).click();
    const res = await created;
    assert(res.ok(), await res.text());
    await doctor
      .locator(".ph-side h2")
      .filter({ hasText: (await res.json()).id })
      .waitFor();
    assert.deepEqual(errors, []);
    console.log("Verified sign-in, private comment, signer reply and consultation");
  } finally {
    await browser.close();
    await server.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
