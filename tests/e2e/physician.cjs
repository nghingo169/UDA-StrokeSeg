// Run from apps/web with Playwright and Chrome. All API calls use synthetic data.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function test() {
  const { createServer } = await import("vite");
  const server = await createServer({ server: { host: "127.0.0.1", port: 5273, strictPort: false, open: false } });
  await server.listen();
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const profile = { id: "1", username: "fixture", display_name: "Dr. Owen Hale", initials: "OH" };
    const signed = [79, 126, 152].map((n) => ({
      id: "AIS-2022-" + String(n).padStart(4, "0"),
      patient: "BN-" + n,
      age: 53,
      sex: "Female",
      nihss: 17,
      status: "Critical",
      signer: "Dr. Lena Morgan",
      signed: new Date().toISOString(),
    }));
    const pdf=process.env.TEST_SIGNED_PDF;
    if(pdf) Object.assign(signed[0],{id:"SYN36-025",report_version:2});
    const rooms = [
      {
        id: "CON-0913-018",
        study_id: signed[0].id,
        status: "LIVE",
        viewport: { slice: 0, zoom: 1, pan_x: 0, pan_y: 0 },
        agreements: {},
        trigger_reason: "Acute complex MCA stroke",
        scheduled_at: new Date().toISOString(),
        members: [{ ...profile, user_id: "1", role_in_session: "Member", presence: "IN_ROOM" }],
      },
    ];
    let recorded;
    let retryPdf=false;
    let consultationRequests = 0;
    const apiRequests = new Map();
    await page.route("**/api/v1/**", (r) => {
      const path = new URL(r.request().url()).pathname.split("/api/v1/")[1];
      apiRequests.set(path, (apiRequests.get(path) || 0) + 1);
      if (path === "consultation") consultationRequests++;
      if(path.endsWith("/messages"))return r.fulfill({json:[]});
      if(retryPdf&&path==="reports/SYN36-025/pdf?report_version=2")
        return r.fulfill({path:pdf,contentType:"application/pdf"});
      if (path === "auth/me") return r.fulfill({ json: { ...profile, role: "physician" } });
      if (path === "consultation/" + rooms[0].id) return r.fulfill({ json: rooms[0] });
      if (path.endsWith("/join")) return r.fulfill({ json: { session: rooms[0], livekit: null } });
      if (path.endsWith("/treatment")) recorded = r.request().postDataJSON();
      return r.fulfill({
        json:
          path === "auth/login"
            ? { access_token: "fixture" }
            : path === "consultation"
              ? rooms
              : path.endsWith("signed")
                ? signed
                : path.startsWith("studies")
                  ? [{ id: "AIS-2022-0179", status: "Critical" }]
                  : {},
      });
    });
    await page.route("**/src/main.tsx*", async (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body:
          (await (await r.fetch()).text()).split("const url = new URL")[0] +
          `
 import {loginApi} from "/src/services/workspaceApi.ts";
 import {PhysicianView} from "/src/features/physician/PhysicianView.tsx";
 await loginApi("fixture","fixture","physician");
 ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(PhysicianView,{profile:${JSON.stringify(profile)},notify:console.log,onUnsavedChange:()=>{},onLogout:()=>{}}));`,
      }),
    );
    await page.goto(server.resolvedUrls.local[0]);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const i of [0, 1, 3, 4, 2, 5]) {
        const consultationBefore = consultationRequests;
        const studiesBefore = apiRequests.get("studies") || 0;
        const signedBefore = apiRequests.get("studies/signed") || 0;
        const consultationResponse = i === 3
          ? page.waitForResponse((response) => new URL(response.url()).pathname.endsWith("/consultation"))
          : null;
        if (i < 5) {
          if (width === 390) {
            await page.getByRole("button", { name: "Open navigation" }).click();
            await page.locator(".workspace-nav-drawer .rad-nav nav button").nth(i).click();
          } else {
            await page.locator(".rad-nav nav button").nth(i).click();
          }
        } else if (pdf) await page.locator("tr").filter({ hasText: "SYN36-025" }).getByText("Open result", { exact: true }).click();
        else await page.getByText("Open result", { exact: true }).first().click();
        await page.locator("main h1").waitFor();
        if (consultationResponse) await consultationResponse;
        if (i === 1 || i === 2) {
          assert.equal(consultationRequests, consultationBefore);
        }
        if (i === 3) {
          assert.equal(consultationRequests, consultationBefore + 1);
          assert.equal(apiRequests.get("studies") || 0, studiesBefore);
          assert.equal(apiRequests.get("studies/signed") || 0, signedBefore);
          await page.getByRole("button", { name: "Request consultation" }).click();
          const dialog = page.getByRole("dialog");
          const studyOptions = await dialog.locator("select").first().locator("option").evaluateAll(
            (options) => options.map((option) => option.value),
          );
          assert(studyOptions.includes(signed[0].id));
          await page.keyboard.press("Escape");
          await dialog.waitFor({ state: "detached" });
        }
        if (i === 4) assert.equal(consultationRequests, consultationBefore);
        console.log(width, await page.locator("main h1").innerText());
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (process.env.PH_SHOTS)
          await page.screenshot({ path: process.env.PH_SHOTS + "/ph-" + width + "-" + i + ".png" });
      }
    }
    await page.getByRole("button",{name:"Export signed PDF"}).click();
    await page.getByText("Signed PDF unavailable.",{exact:false}).waitFor();
    if(pdf){
      retryPdf=true;
      const pending=page.waitForEvent("download");
      await page.getByRole("alert").filter({hasText:"Signed PDF unavailable"}).getByRole("button",{name:"Retry"}).click();
      const download=await pending;
      assert.equal(download.suggestedFilename(),"SYN36-025.pdf");
      const fs=require("node:fs");
      assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(pdf));
      console.log("Version 2 PDF download verified");
    }
    await page.getByLabel("Treatment plan", { exact: true }).fill("Fixture plan");
    await page.getByText("Record plan", { exact: true }).click();
    await page.getByText(/^Saved /).waitFor();
    assert.equal(recorded.treatment, "Fixture plan");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator(".rad-nav nav button").nth(3).click();
    await page.getByText("Join meeting", { exact: true }).click();
    await page.locator(".cx-check").getByText("Join meeting", { exact: true }).click();
    await page.locator(".virtual-review-room .meeting-meta").waitFor();
    assert.equal(await page.locator(".rad-nav").count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await server.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exit(1);
});

