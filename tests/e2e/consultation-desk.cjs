// Run against local Vite with Playwright and Chrome. All clinical API calls are intercepted.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = process.env.UDA_E2E_WEB_ORIGIN || "http://127.0.0.1:5173";
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin));
const chair = {
  user_id: "1",
  display_name: "Dr. Lena Morgan",
  initials: "LM",
  role_in_session: "Chair",
};
const rows = ["PENDING_ASSIGNMENT", "LIVE", "FINALIZED"].map((status, i) => ({
  status,
  id: "CON-0913-01" + i,
  study_id: "AIS-2022-012" + i,
  requested_by_id: "1",
  members: i ? [chair] : [{ ...chair, role_in_session: "Requester" }],
  agreements: {},
  viewport: { slice: 0, zoom: 1, pan_x: 0, pan_y: 0 },
  trigger_reason: [
    "Priority. Borderline thrombectomy window",
    "Clinical-imaging mismatch",
    "Routine. Follow-up review",
  ][i],
  started_at: i ? "2026-12-15T09:10:00" : null,
  created_at: "2026-12-15T08:40:00",
}));
async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let mode = "loading",
    release,
    consultationListRequests = 0;
  const gate = new Promise((resolve) => (release = resolve));
  const real=process.env.ISLES_TEST==="1";
  const stress=process.env.LONG_REPORT==="1";
  if(stress)await page.route("**/src/App.tsx*",async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text())+"\nexport { AppToast as TestNotice };\n"});
  });
  const series=Object.fromEntries(["dwi","adc","flair"].map(m=>[m,origin+"/fixture/"+m+".nii.gz"]));
  if(real)for(const [m,url] of Object.entries(series)){
    const name=m==="flair"?"FLAIR":m;
    const path=require("node:path").resolve(__dirname,"../../src/data/ISLES-2022/sub-strokecase0001/ses-0001",m==="flair"?"anat":"dwi","sub-strokecase0001_ses-0001_"+name+".nii.gz");
    await page.route(url,r=>r.fulfill({path,contentType:"application/octet-stream"}));
  }
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname.split("/api/v1/")[1];
    const send = (json, status = 200) => route.fulfill({ json, status });
    if(real&&path.startsWith("series/"))return send({series:Object.entries(series).map(([modality,file_url])=>({modality,file_url}))});
    if (mode === "joined" && path === "consultation/" + rows[1].id + "/join")
      return send({ session: rows[1], livekit: null });
    if (mode === "joined" && path === "consultation/" + rows[1].id) return send(rows[1]);
    if (path === "auth/me")
      return send({ id: "1", username: "LM", display_name: chair.display_name, employee_id: "1" });
    if (path === "auth/login") return send({ access_token: "fixture" });
    if (path.startsWith("studies"))
      return send(
        path.endsWith("signed")
          ? []
          : rows.map((s) => ({
              id: s.study_id,
              series_urls:real?series:undefined,
              status: "Critical",
              patient: "BN-0126",
              volume: 22,
              territory: "MCA",
            })),
      );
    if (path === "consultation" && req.method() === "GET") {
      consultationListRequests++;
      if (mode === "loading") await gate;
      return mode === "error" ? send({}, 500) : send(mode === "empty" ? [] : rows);
    }
    if(path==="consultation"&&req.method()==="POST"&&mode==="duplicate")return send({detail:"A consultation is already open for this study."},409);
    if (path === "consultation" && mode === "create")
      return send({ ...rows[0], ...req.postDataJSON(), id: "new-room" });
    return send({}, 500);
  });
  await page.route("**/src/main.tsx*", async (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body:
        (await (await route.fetch()).text()).split("const url = new URL")[0] +
        `


 import "/src/styles/design-tokens.css";
 import "/src/index.css";
 import "/src/App.tsx";
 window.drawNotice=Notice=>{const el=document.body.appendChild(document.createElement('div'));ReactDOM.createRoot(el).render(React.createElement(Notice,{toast:{message:'No lesion outline is available to jump to.'}}))};
 import {loginApi} from "/src/services/workspaceApi.ts";
 import {RadiologistPortal} from "/src/features/radiologist/RadiologistPortal.tsx";
 await loginApi("fixture","fixture","radiologist");
 ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(RadiologistPortal,{profile:{id:"1",display_name:"Dr. Lena Morgan",initials:"LM"},notify:message=>document.title=message,onUnsavedChange:()=>{}}));
`,
    }),
  );
  await page.goto(origin);
  if(stress)await page.evaluate(async()=>{
    const {TestNotice}=await import("/src/App.tsx");
    window.testNotice=()=>window.drawNotice(TestNotice);
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function compare(key){
    const original=page.viewportSize();
    for(const width of [1280,1440,1920,390]){
      await page.setViewportSize({width,height:900});
      await page.evaluate(()=>document.fonts.ready);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth ?
        [...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,10).map(e=>[e.className,e.getBoundingClientRect().right]):null);
      assert.equal(overflow,null,key+" overflow at "+width+" "+JSON.stringify(overflow));
      if(process.env.DESK_CAPTURE)await page.screenshot({path:process.env.DESK_CAPTURE+"/radiologist-"+width+"-"+key+".png"});
    }
    await page.setViewportSize(original);
  }
  if(process.env.STATION_TEST){
    await page.locator(".rad-nav nav button").filter({hasText:"Worklist"}).click();
  await page.locator(".rad-study-select").first().click();
  await page.getByRole("button", { name: "Start reviewing", exact: true }).click();
    if(real){
      await page.locator(".cs-viewport canvas").first().waitFor({timeout:45000}).catch(e=>{console.log(errors,(page.url()));throw e});
      await page.getByLabel("MRI slice").press("Home");
      for(let i=0;i<36;i++)await page.getByLabel("MRI slice").press("ArrowRight");
      for(const width of stress?[1024,853]:[1280,1440,1920]){
        await page.setViewportSize({width,height:stress?width===853?480:576:900});
        await page.waitForFunction(()=>{
          const panels=[...document.querySelectorAll(".cs-viewport canvas")].filter(c=>c.clientWidth>0);
          return panels.length>=3 && panels.every(c=>{
            const copy=document.createElement("canvas");copy.width=64;copy.height=64;
            const ctx=copy.getContext("2d");ctx.drawImage(c,0,0,64,64);
            return new Set(ctx.getImageData(0,0,64,64).data.filter((_,i)=>i%4===0)).size>10 && Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<0.03;
          });
        },null,{timeout:15000}).catch(async e=>{
          console.log(await page.locator(".cs-viewport canvas").evaluateAll(nodes=>nodes.map(c=>[c.width,c.height,c.clientWidth,c.clientHeight])),errors);
          await page.screenshot({path:".cache/isles-debug.png"});throw e;
        });
        console.log(width,await page.locator(".cs-viewport canvas").evaluateAll(nodes=>nodes.map(c=>[c.width,c.height,c.clientWidth,c.clientHeight])));
        await page.screenshot({path:".cache/isles-"+width+".png"});
        await page.getByLabel("Narrow diagnostic note").click();
        await page.getByLabel("Expand diagnostic note").click();
        await page.locator(".station-fullscreen-button").click();
        await page.locator(".station-fullscreen").waitFor();
        if(stress){
          await page.getByLabel("Expand diagnostic note").click();
          await page.getByRole("button",{name:/Sign report/}).first().click();
          const modal=page.locator(".rad-sign-modal");
          await modal.waitFor();
          await page.evaluate(()=>window.testNotice());
          await page.locator(".toast").first().waitFor();
          const report=modal.locator("pre");
          // Exercise text wrapping only. Do not alter or submit the diagnostic draft.
          await report.evaluate(e=>e.textContent=(e.textContent+"\n"+"STU".repeat(38)+"\n").repeat(12));
          console.log("Report",width,await report.evaluate(e=>[e.textContent.length,e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight]));
          assert(await report.evaluate(e=>e.textContent.length>3000&&e.scrollWidth<=e.clientWidth+1));
          for(const el of [modal.locator(".modal-close"),modal.locator(".rad-sign-actions button").last()]){
            await el.scrollIntoViewIfNeeded();
            assert(await el.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
          }
          await page.getByLabel("Close sign-off").click();
          await modal.waitFor({state:"hidden"});
        }
        await page.waitForFunction(()=>[...document.querySelectorAll(".cs-viewport canvas")].filter(c=>c.clientWidth>0&&Math.abs(c.width-c.clientWidth)<=1&&Math.abs(c.height-c.clientHeight)<=1).length===3);
        await page.locator(".station-fullscreen-button").click();
        await page.locator(".station-fullscreen").waitFor({state:"hidden"});
        assert.equal(await page.getByLabel("MRI slice").inputValue(),"36");
      }
    }else await page.locator(".viewer-unavailable").waitFor();
    await compare("reading");
    await page.getByRole("button",{name:/Sign report/}).first().click();
    await page.locator(".rad-sign-modal").waitFor();await compare("sign");
    await page.keyboard.press("Escape");assert.deepEqual(errors,[]);console.log("Station passed");return;
  }
  await button("Consultation").click();
  await page.locator(".desk-placeholder").first().waitFor();
  assert.equal(await page.locator(".desk-placeholder").count(), 4);
  assert.equal(consultationListRequests, 1, "load the consultation list only when its page opens");
  mode = "error";
  release();

  await button("Retry").waitFor();
  mode = "empty";
  await button("Retry").click();
  await page.getByText("No consultations yet").waitFor();
  await compare("empty");
  mode = "list";
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await button("Join meeting").waitFor();
  await page.locator(".desk-panel").getByText("Emergency", { exact: true }).waitFor();
  const table = page.locator(".clinical-table");
  assert.deepEqual(await table.locator(".desk-chip").allTextContents(), [
    "Live",
    "Waiting for chair",
    "Finalized",
  ]);
  await table.locator("tbody tr").nth(1).click();
  await page.locator(".desk-panel").getByText("Urgent", { exact: true }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  const capture = async (name) => {
    if (process.env.DESK_CAPTURE)
      await page.screenshot({ path: process.env.DESK_CAPTURE + "/" + name + ".png" });
  };
  const routine = table.locator("tbody tr").filter({ hasText: "Finalized" });
  for (const state of ["rest", "hover", "selected"]) {
    if (state === "hover") await routine.hover();
    if (state === "selected") await routine.click();
    for (const chip of await routine.locator(".desk-chip").all()) {
      assert(
        await chip.evaluate((badge) => {
          const style = getComputedStyle(badge);
          return (
            style.backgroundColor !== getComputedStyle(badge.closest("tr")).backgroundColor &&
            style.borderTopWidth === "1px" &&
            badge.offsetHeight === 24
          );
        }),
        state,
      );
    }
    if (process.env.DESK_CAPTURE)
      await routine.screenshot({ path: process.env.DESK_CAPTURE + "/badge-" + state + ".png" });
  }
  await table.locator("tbody tr").first().click();
  await page.mouse.move(0, 0);
  for (const width of [1440, 1100, 760, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(250);
    assert((await page.locator(".consult-desk h1").boundingBox()).y < 300);
    await capture(width);
    assert(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll(".desk-row,.desk-panel")].every(
            (el) => el.scrollWidth <= el.clientWidth + 1,
          ),
      ),
      String(width),
    );
    await button("Request consultation").click();
    await page.waitForTimeout(200);
    await capture("drawer" + width);
    assert(await page.locator("dialog").evaluate((el) => el.scrollWidth <= el.clientWidth));
    await page.keyboard.press("Shift+Tab");
    assert(await button("Cancel").evaluate((el) => el === document.activeElement));
    await page.keyboard.press("Escape");
    assert(await button("Request consultation").evaluate((el) => el === document.activeElement));
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".desk-tools button").filter({ hasText: "Live" }).click();
  assert.equal(await table.locator("tbody tr").count(), 1);
  await page.getByRole("searchbox").fill("missing");
  await button("Show all").click();
  await table.locator("tbody tr").last().click();
  await button("View minutes").waitFor();
  await button("Request consultation").click();
  const dialog = page.getByRole("dialog");
  assert(await button("Send request").isDisabled());
  await dialog.locator("select").first().selectOption(rows[0].study_id);
  await dialog.locator("summary").first().click();
  await dialog.getByText("Clinical-imaging mismatch", { exact: true }).click();
  await dialog.locator('[name="issues"]').fill("Review this study");
  await dialog.locator('[name="schedule"]').fill("2026-12-26T14:30");
  await dialog.locator('[name="venue"]').fill("Remote");
  await button("Emergency").click();
  assert.equal(await dialog.locator('[name="chair"]').count(), 0);
  await button("Send request").click();
  await dialog.getByRole("alert").first().waitFor();
  assert.equal(await dialog.locator('[name="issues"]').inputValue(), "Review this study");
  assert.equal(await button("Emergency").getAttribute("aria-pressed"), "true");
  mode="duplicate";
  await button("Send request").click();
  await dialog.getByText(
    `An active consultation is already open for ${rows[0].study_id}. You are not a member, so you cannot open it.`,
    { exact: true },
  ).waitFor();
  assert.equal(await dialog.getByText(rows[0].id,{exact:true}).count(),0);
  await compare("duplicate");
  await dialog.getByRole("button", { name: "Close", exact: true }).last().click();
  await button("Request consultation").click();
  await dialog.locator("select").first().selectOption(rows[0].study_id);
  await dialog.locator("summary").first().click();
  await dialog.getByText("Clinical-imaging mismatch", { exact: true }).click();
  await dialog.locator('[name="issues"]').fill("Review this study");
  await dialog.locator('[name="schedule"]').fill("2026-12-26T14:30");
  await dialog.locator('[name="venue"]').fill("Remote");
  await button("Emergency").click();
  mode = "create";
  await button("Send request").click();
  await page.getByText(/Consultation requested/).waitFor();
  await compare("requested");
  assert.match(await table.locator("button[aria-pressed=true]").innerText(), new RegExp(rows[0].study_id));
  await table.locator("tbody tr").filter({ hasText: rows[1].id }).click();
  await button("Join meeting").click();
  await page.getByText("Could not load this consultation.").waitFor();
  mode = "joined";
  await button("Retry").click();
  await page.locator(".cx-check").waitFor();
  await button("Join meeting").click();
  await page.locator(".virtual-review-room").waitFor();
  assert.deepEqual(errors, []);
  console.log("Consultation desk passed");
}
chromium
  .launch({ channel: "chrome" })
  .then(async (browser) => {
    try {
      await run(browser);
    } finally {
      await browser.close();
    }
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
