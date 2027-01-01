// Browser regression for BR-07 and UC-43. API fixtures isolate client behavior.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
async function run() {
  const { createServer } = await import("vite");
  const server = await createServer({ root: path.resolve("apps/web"), server: { host: "127.0.0.1", port: 5219, open: false } });
  await server.listen();
  let browser;
  try {
    browser = await chromium.launch({ channel: "chrome" });
    const page = await browser.newPage();
    page.setDefaultTimeout(12000);
    const errors = [], calls = [];
    page.on("pageerror", e => errors.push(e.message));
    const room = { id: "R1", study_id: "ORDER", members: [], status: "ASSIGNED", invitation_status: "pending", trigger_reason: "" };
    await page.route("**/api/v1/**", route => {
      const req = route.request(), key = req.url().split("/api/v1/")[1].split("?")[0];
      calls.push(key);
      if (key === "consultation/R1/invitation-response") {
        assert.equal(req.postDataJSON().decision, "decline");
        room.invitation_status = "declined";
        return route.fulfill({ json: room });
      }
      const data = { "auth/login": { access_token: "fixture" }, studies: [{ id: "ORDER", status: "Routine", originals_available: true }],
        "studies/signed": [], consultation: [room], "series/ORDER": {series: []} };
      return route.fulfill({ json: data[key] || [] });
    });
    await page.route("**/src/main.tsx*", async route => route.fulfill({
      contentType: "text/javascript",
      body: (await (await route.fetch()).text()).split("const url = new URL")[0] + `
        import { PhysicianView } from "/src/features/physician/PhysicianView.tsx";
        import { loginApi } from "/src/services/workspaceApi.ts";
        await loginApi("fixture", "fixture", "physician");
        ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(PhysicianView, {
          profile: { id: "1", username: "test", display_name: "Test Physician" }, notify: () => {}, onUnsavedChange: () => {}
        }));
      `
    }));
    await page.goto(server.resolvedUrls.local[0]);
    const button = name => page.getByRole("button", { name }).first();
    await button(/Patient worklist/i).click();
    await button("View original MRI").click();
    await page.getByText(/Missing MRI series/i).first().waitFor();
    assert(calls.includes("series/ORDER"));
    assert(!calls.some(key => key.includes("mask") || key.includes("draft")));
    await button(/^Consultation/i).click();
    await button("Accept invitation").waitFor();
    await button("Decline").click();
    await page.getByText("Invitation declined").first().waitFor();
    assert(calls.includes("consultation/R1/invitation-response"));
    assert.deepEqual(errors, []);
    console.log("Original-series request and invitation response passed");
  } finally {
    await browser?.close();
    await server.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
