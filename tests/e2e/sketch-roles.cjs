// Start Vite on 127.0.0.1:5187. Only the local app and intercepted API are used.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { actors, mockWorkspace } = require("./sketch-service.cjs");
const origin = process.env.UDA_E2E_WEB_ORIGIN || "http://127.0.0.1:5187";
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin));
const portals = {
  it: "admin/AdminPortal",
  radiologist: "radiologist/RadiologistPortal",
  physician: "physician/PhysicianView",
  hod: "governance/HodPortal",
};
const zoom = Number(process.env.CLINICAL_ZOOM || 1);
async function render(browser, role, state, media) {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",deviceScaleFactor:zoom,
  });
  p.setDefaultTimeout(media?20000:9000);
  if(media)await p.addInitScript(()=>{
    window.peers=[];
    window.RTCPeerConnection=class extends RTCPeerConnection{
      constructor(...args){super(...args);window.peers.push(this)}
    }
  });
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const profile = {
    ...actors[role],
    id: actors[role].user_id,
    employee_id: actors[role].user_id,
    role,
  };
  const service = mockWorkspace(
    state === "empty",
    state.startsWith("session:") ? state.slice(8) : "LIVE",
    role,
  );
  await p.clock.setFixedTime(new Date("2026-12-26T14:36"));
  await p.routeWebSocket("**/api/v1/consultation/**", (socket) => socket.onMessage(() => {}));
  await p.route("**/api/v1/**", async (r) => {
    const path = r.request().url().split("/api/v1/")[1].split("?")[0];
    if (path === "auth/login") return r.fulfill({ json: { access_token: "fixture" } });
    if (path === "auth/me") return r.fulfill({ json: profile });
    if (path === "auth/location") return r.fulfill({ json: {} });
    if (state === "loading") await gate;
    if (state === "loading") return r.fulfill({ status: 503, json: { detail: "Unavailable" } });
    if (state === "error") return r.fulfill({ status: 503, json: { detail: "Unavailable" } });
    if (state === "session:INVITATION" && path === "consultation")
      return r.fulfill({
        json: [
          {
            ...mockWorkspace(false).read("consultation")[0],
            invitation_status: "pending",
            inviter: actors.hod.display_name,
          },
        ],
      });
    if (state === "session:INVITATION" && path.endsWith("/invitation-response"))
      return r.fulfill({ json: mockWorkspace(false).read(path) });
    const result=service.read(path);
    if(media&&path.endsWith("/join"))return r.fulfill({json:{...result,livekit:media.auth}});
    return r.fulfill({ json: result });
  });
  await p.route("**/src/main.tsx*", async (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body:
        (await (await r.fetch()).text()).split("const url = new URL")[0] +
        `import "/src/App.tsx";
 import {loginApi} from "/src/services/workspaceApi.ts";
 import {${portals[role].split("/")[1]} as Portal} from "/src/features/${portals[role]}.tsx";
 await loginApi("fixture","fixture","${role}");
 const profile=${JSON.stringify(profile)};
 ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(Portal,{profile,name:profile.display_name,initials:profile.initials,notify:()=>{},onUnsavedChange:()=>{}}));`,
    }),
  );
  try {
    await p.goto(origin, { waitUntil: "domcontentloaded", timeout: 45000 });
    const nav = p.locator(".rad-nav nav button");
    await nav.first().waitFor({ timeout: 30000 });
    if (state.startsWith("session:")) {
      const status = state.slice(8),
        chair = role === "hod";
      const button = (name) => p.getByRole("button", { name, exact: true });
      const snap = async (name) => {
        for (const width of [1440,1280,1920,390,320,768]) {
          await p.setViewportSize({ width, height: 900 });
          await p.evaluate(() => document.fonts.ready);
          if (process.env.SPATIAL && chair && ["Chat","Decision","finalize"].includes(name)) {
            await require("./clinical-spatial.cjs")(p,name,width);
          }
          if (name === "Decision" && width === 1440 && chair) {
            const visible = await p.evaluate(() => {
              const panel = document.querySelector(".consult-rail-scroll");
              const submit = panel.querySelector(".cx-panel-fields > button");
              return submit && submit.getBoundingClientRect().bottom <= panel.getBoundingClientRect().bottom;
            });
            assert(visible, "Chair conclusion action should fit the desktop panel");
          }
          if (["Chat","Opinions","Decision","People"].includes(name)) {
            assert(await p.locator(".consult-rail-scroll").evaluate(el=>el.clientHeight >= 320), "Readable side panel at " + width);
            assert(await p.locator(".cx-image-area").evaluate(el=>el.clientHeight > 100), "Visible viewer at " + width);
          }
          if (process.env.SKETCH_SHOTS && [1440,390].includes(width))
            await p.screenshot({
              path: process.env.SKETCH_SHOTS + "/" + role + "-" + width + "-" + name + ".png",
            });
          assert(
            await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
            role + " " + name + " " + width + " overflow",
          );
        }
        await p.setViewportSize({ width: 1440, height: 900 });
      };
      await nav.filter({ hasText: "Consultation" }).click();
      if (status === "INVITATION") {
        await p.locator(".desk-tabs button").filter({ hasText: "Invitations" }).click();
        const invite = p.locator(".desk-row").filter({ hasText: "CON-1226-001" });
        await invite.waitFor();
        await snap("invitations");
        await invite.click();
        await button("Accept invitation").waitFor();
        assert(
          !/Nguyễn Văn An|STU-2026-0042|Dr. Tran Minh Khoa/.test(
            await p.locator(".consult-desk").innerText(),
          ),
        );
        await snap("invitation");
        await button("Accept invitation").click();
        await button("Accept invitation").waitFor({ state: "hidden" });
        assert.equal(await p.locator(".virtual-review-room,.cx-check").count(), 0);
        assert.deepEqual(errors, []);
        console.log(role, status, "passed");
        return;
      }
      const panel = p.locator(".desk-panel").filter({ hasText: "CON-1226-001" });
      await panel.waitFor();
      if (status === "ASSIGNED") {
        assert.equal(await button("Start meeting").count(), Number(chair));
        await snap("assigned");
      } else if (status === "PENDING_ASSIGNMENT") {
        assert(!(await panel.innerText()).includes(actors.hod.display_name));
        if (chair) {
          await button("Assign chair & participants").click();
          await p.getByRole("dialog").waitFor();
          await snap("assign");
        }
      } else if (status === "FINALIZED") {
        await button("View minutes").click();
        await p.locator(".cx-summary").waitFor();
        await snap("minutes");
        assert.equal(await button("Finalize consensus").count(), 0);
        assert.equal(await p.locator(".cx-summary textarea").count(), 0);
      } else if (status === "AWAITING_CONCLUSION") {
        await button(chair ? "Finalize consensus" : "View details").click();
        await p.locator(".cx-summary").waitFor();
        assert.equal(await button("Finalize consensus").count(), Number(chair));
        await snap("awaiting");
      } else {
        await button("Join meeting").click();
        await p.locator(".cx-check").waitFor();
        await snap("join");
        await button("Join meeting").click();
        await p.locator(".virtual-review-room").waitFor();
        if(media) {
          await p.locator(".media-video-strip").getByText("Start camera",{exact:true}).waitFor();
          return await media.connected(p);
        }
        assert.equal(await button("End meeting").count(), Number(chair));
        if (chair) {
          await button("End meeting").click();
          await snap("end");
          await p.keyboard.press("Escape");
          await p.locator(".cx-end").waitFor();
          await p.getByRole("tab", { name: "Decision" }).click();
          await p
            .getByLabel("Consultation conclusion", { exact: true })
            .fill(mockWorkspace(false, "FINALIZED").read("consultation")[0].conclusion);
          await button("Finalize consensus").first().click();
          await snap("finalize");
          await p.keyboard.press("Escape");
        }
        for (const tab of ["Chat", "Opinions", "Decision", "People"]) {
          await p.getByRole("tab", { name: tab }).click();
          await snap(tab);
          if (tab === "Opinions")
            assert.equal(
              await p.getByText("Record opinion on behalf of", { exact: false }).count(),
              Number(role !== "radiologist"),
            );
          if (tab === "Decision") {
            await button("Partially agree").click();
            assert(await button("Submit assessment").isDisabled());
            await button("Agree").click();
            assert(await button("Submit assessment").isEnabled());
          }
          if (tab === "People") {
            for (const name of [
              "Invite clinician",
              "Add external participant",
              "Assign as secretary",
            ]) {
              assert.equal(await button(name).count(), Number(chair));
              if (chair) {
                await button(name).click();
                await p.getByRole("dialog").waitFor();
                await snap(name);
                await p.keyboard.press("Escape");
              }
            }
          }
        }
      }
      assert.deepEqual(errors, []);
      console.log(role, status, "passed");
      return;
    }
    const count = await nav.count();
    assert.equal(count, role === "it" || role === "hod" ? 7 : 5);
    for (const width of zoom>1?[1280,1440,1920]:state === "populated" ? [1280,1440,1920,390] : [1440]) {
      await p.setViewportSize({ width:Math.floor(width/zoom),height:zoom>1?Math.floor(720/zoom):900 });
      for (let i = 0; i < count; i++) {
        const button = nav.nth(i);
        await button.click();
        const label = await button.innerText();
        await p.locator(".rad-nav nav [aria-current=page]").waitFor();
        if (state === "populated" || state === "empty")
          await p.locator("main h1,main h2,main [role=alert]").first().waitFor();
        await p.evaluate(() => document.fonts.ready);
        if (state === "populated") {
          const capture = async key => {
            if (process.env.SKETCH_SHOTS) await p.screenshot({path:process.env.SKETCH_SHOTS+"/"+role+"-"+width+"-"+key+".png"});
          };
          if(role==="it"&&(i===3||i===4)){
            const action=p.getByRole("button",{name:i===3?"Enable":"Request recovery",exact:true});
            await action.click();await p.getByRole("dialog").waitFor();await capture(i===3?"enable":"restore");await p.keyboard.press("Escape");
            assert.equal(await p.locator('[aria-label="Study inference"]').count(),0);
          }
          if(role==="physician"&&i===1){
            await p.getByRole("button",{name:"View status"}).first().click();
            await p.getByText("Result not available yet").waitFor();await capture("status");await p.getByRole("button",{name:"Back to patient worklist"}).click();
          }
          if (label.includes("Consultation")) {
            await p.locator(".consult-desk").getByText(/CON-1226-001/).first().waitFor();
            const request = p
              .getByRole("button", { name: "Request consultation", exact: true })
              .first();
            await request.click();
            const dialog = p.getByRole("dialog");
            await dialog.locator("select").first().selectOption({ index: 1 });
            await capture("request");
            await dialog.getByLabel("Meeting method").selectOption({label:"In person"});
            await dialog.getByLabel("Location").waitFor();
            assert(await dialog.evaluate(el=>{
              const fields=el.querySelector(".cx-panel-fields");
              const bounds=[...fields.children].map(e=>e.getBoundingClientRect());
              return bounds.every((a,i)=>bounds.slice(i+1).every(b=>
                Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=1 ||
                Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1
              )) && el.scrollWidth<=el.clientWidth+1;
            }),role+" request fields overlap at "+width);
            await capture("in-person");
            assert.equal(
              await dialog.getByText(/Take chair/).count(),
              role === "physician" ? 1 : 0,
            );
            await p.keyboard.press("Escape");
            await dialog.waitFor({ state: "hidden" });
          }
          if (label.includes("My schedule")) await p.locator(".week-table").waitFor();
          if(role==="radiologist"&&label.includes("My schedule")&&zoom>1){
            await p.getByRole("button",{name:"Month",exact:true}).click();
            await p.locator(".gcal-month-body").waitFor();
            assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
            const filter=p.getByRole("button",{name:/Critical consultations/});
            await filter.click();
            await filter.click();
            await p.getByRole("button",{name:"Week",exact:true}).click();
          }
          if (role === "it")
            assert.equal(await p.getByText(/Request consultation|Sign report/).count(), 0);
          if (role === "radiologist" && label.includes("Worklist"))
            await p.getByText("Time-critical queue", { exact: false }).first().waitFor();
          if(process.env.PAGE_AUDIT) {
            if(zoom>1)await p.evaluate(()=>{
              const identity=document.querySelector(".rad-user strong");
              if(identity)identity.textContent="Nguyễn Văn Minh Anh "+"Montgomery".repeat(6);
              for(const e of document.querySelectorAll("main td,main strong,.rad-user strong,main dd")){
                if(!e.childElementCount&&/Nguyễn Văn An|BN-0126|Dr\./.test(e.innerText))e.textContent="Dr. Nguyễn Thị Minh Anh "+ "Montgomery".repeat(6);
              }
            });
            const metrics=await p.evaluate(()=>{
              const nodes=[...document.querySelectorAll("main :is(h1,h2,button,label,input,select,textarea),.rad-nav button")].filter(e=>e.clientWidth&&e.clientHeight);
              const clipped=nodes.filter(e=>e.scrollWidth>e.clientWidth+1&&!e.matches("input,select,textarea"));
              const wrongFont=nodes.filter(e=>!getComputedStyle(e).fontFamily.startsWith('"Be Vietnam Pro"'));
              const coords=nodes.filter(e=>e.matches("h1,button")).map(e=>[e.className,Math.round(e.getBoundingClientRect().top),getComputedStyle(e.parentElement).gap]);
              const buttons=nodes.filter(e=>e.matches("button,input,select")).map(e=>{
                const r=e.getBoundingClientRect();
                let {left,top,right,bottom}=r;
                for(let parent=e.parentElement;parent;parent=parent.parentElement){
                  const style=getComputedStyle(parent),box=parent.getBoundingClientRect();
                  if(style.overflowX!=="visible"){left=Math.max(left,box.left);right=Math.min(right,box.right)}
                  if(style.overflowY!=="visible"){top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom)}
                }
                return {left,top,right,bottom};
              }).filter(r=>r.bottom>r.top&&r.right>r.left&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth);
              const overlap=buttons.filter((a,i)=>buttons.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1));
              return {overlap:overlap.length,clipped:clipped.map(e=>[e.className,e.innerText.slice(0,24)]),wrongFont:wrongFont.map(e=>e.className),coords};
            });
            console.log(JSON.stringify({role,width,label,...metrics}));
          }
          if (process.env.SKETCH_SHOTS)
            await p.screenshot({
              path: process.env.SKETCH_SHOTS + "/" + role + "-" + width + "-" + i + ".png",
            });
        }
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          role + " " + label + " " + width + " overflow",
        );
        assert.deepEqual(errors, []);
      }
    }
    console.log(role, state, "passed");
  } catch (e) {
    console.error(role, state, errors, (await p.locator("body").innerText()).slice(-320));
    throw e;
  } finally {
    release();
    await p.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome",args:["--mute-audio","--autoplay-policy=no-user-gesture-required"] });
  if(process.env.LIVE_DEVICE_TEST==="1"){
    try{return await require("./app-media.cjs")(browser,render,origin)}finally{await browser.close()}
  }
  try {
    for (const state of zoom>1?["populated"]:process.env.SPATIAL ? ["session:LIVE"] : process.env.ROOM_TESTS
      ? [
          "session:LIVE",
          "session:ASSIGNED",
          "session:INVITATION",
          "session:FINALIZED",
          "session:AWAITING_CONCLUSION",
          "session:PENDING_ASSIGNMENT",
        ]
      : ["populated", "empty", "error", "loading"]) {
      const results = await Promise.allSettled(
        (process.env.SPATIAL ? ["hod"] : Object.keys(portals))
          .filter(
            (role) =>
              !state.startsWith("session:") ||
              (role !== "it" &&
                !(state === "session:INVITATION" && role === "hod") &&
                !(state === "session:PENDING_ASSIGNMENT" && role === "physician")),
          )
          .map((role) => render(browser, role, state)),
      );
      for (const r of results)
        if (r.status === "rejected") {
          console.error(r.reason.message);
          process.exitCode = 1;
        }
    }
  } finally {
    await browser.close();
  }
})().then(
  () => process.exit(process.exitCode || 0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
