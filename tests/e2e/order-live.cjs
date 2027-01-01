const { chromium, request } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const env = process.env, api = env.UDA_API_BASE, study = "ORDER-MRI-0001";
const uid = "00000000-0000-0000-0000-000000000024";
async function check(response, expected = 200) {
  assert.equal(response.status(), expected, response.url() + " " + response.status());
  return response.json();
}
async function run() {
  const browser = await chromium.launch({channel:"chrome", args:["--enable-unsafe-swiftshader"]});
  const page = await browser.newPage({viewport:{width:1600,height:960}});
  page.setDefaultTimeout(45000);
  const errors = [], calls = [], files = new Map(), rooms = {};
  const result = {browser:browser.version(), source:"sub-strokecase0001", scans:{}, invitations:{}};
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", r => calls.push(r.url()));
  page.on("response", r => {
    if (r.status() >= 400) console.log(r.status(), r.url().split("?")[0]);
    if (r.url().includes("/local-files/series/")) files.set(r.url(),r);
  });
  const client = await request.newContext();
  const auth = token => ({Authorization:"Bearer " + token});
  const login = async username => auth((await check(await client.post(api+"/auth/login", {
    data:{username,password:env.UDA_DEMO_PASSWORD}
  }))).access_token);
  const post = async (url,headers,data,expected) => check(await client.post(api+url,{headers,data}),expected);
  const button = name => page.getByRole("button",{name}).first();
  try {
    const reader = await login("lena.morgan"), chair = await login("thomas.nguyen");
    for (const [decision,id] of [["accept","063"],["decline","041"]]) {
      const room = await post("/consultation",reader,{study_id:"AIS-240913-"+id,trigger_reason:"Review signed images"});
      const path = "/consultation/"+room.id;
      await post(path+"/assign",chair,{chairman_user_id:"00000000-0000-0000-0000-000000000003",participant_user_ids:[]});
      await post(path+"/invite",chair,{user_id:uid});
      rooms[decision] = room.id;
    }
    await page.goto(env.UDA_E2E_WEB_ORIGIN+"/login");
    await page.fill("#login-username","maya.harris");
    await page.fill("#login-password",env.UDA_DEMO_PASSWORD);
    const loginResponse = page.waitForResponse(r=>r.url().endsWith("/auth/login"));
    await page.click("#login-credentials button[type=submit]");
    const headers = auth((await check(await loginResponse)).access_token);
    const get = async (path,status) => check(await client.get(api+path,{headers}),status);
    await button(/Patient worklist/i).click();
    await button(study).click();
    const manifest = page.waitForResponse(r=>r.url().endsWith("/series/"+study));
    await button("View original MRI").click();
    const series = (await check(await manifest)).series;
    assert.deepEqual(series.map(x=>x.sequence_type).sort(),["ADC","DWI","FLAIR"]);
    assert.equal(series.length,3);
    for (const seq of ["DWI","ADC","FLAIR"]) {
      await page.locator(".ph-scan").getByRole("button",{name:seq,exact:true}).click();
      await page.waitForFunction(()=>Number(document.querySelector(".ph-scan input")?.max)>2);
      await page.getByRole("application",{name:seq+" original axial series"}).waitFor();
      const slider = page.locator(".ph-scan input");
      await slider.evaluate(el=>{
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el, Math.floor(Number(el.max)/2));
        el.dispatchEvent(new Event("input",{bubbles:true}));
      });
      const scan = await page.waitForFunction(previous=>{
        const canvas = Array.from(document.querySelectorAll(".ph-scan .cs-viewport canvas")).find(c=>c.clientWidth>0);
        if (!canvas?.width) return false;
        const copy = document.createElement("canvas");
        copy.width=canvas.width; copy.height=canvas.height;
        const ctx=copy.getContext("2d");
        ctx.drawImage(canvas,0,0);
        const data=ctx.getImageData(0,0,copy.width,copy.height).data;
        let gray=0, teal=0, sum=0;
        const levels=new Set();
        for(let i=0;i<data.length;i+=4){
          const r=data[i],g=data[i+1],b=data[i+2];
          if(g-r>18&&b-r>18&&g>45) teal++;
          if(r>12&&Math.abs(g-r)<3&&Math.abs(b-r)<3){gray++;levels.add(r);sum+=r}
        }
        return gray>500 && levels.size>16 && !previous.includes(sum) && {gray,levels:levels.size,teal,sum};
      },Object.values(result.scans).map(s=>s.sum));
      result.scans[seq] = {...await scan.jsonValue(),slice:Number(await slider.inputValue())+1};
      console.log(seq,result.scans[seq]);
      assert.equal(result.scans[seq].teal,0);
    }
    console.log("files",files.size);
    assert.equal(files.size,3);
    for (const item of series) {
      const r = files.get(new URL(item.file_url, env.UDA_E2E_WEB_ORIGIN).href);
      assert(r, item.sequence_type);
      assert.equal(r.status(),200);
      const original = fs.readFileSync(path.join(env.UDA_ISLES_LOCAL_DIR,item.object_key));
      assert((await r.body()).equals(original),item.sequence_type);
      result.scans[item.sequence_type].matchedBytes = original.length;
    }
    assert(!calls.some(url=>url.includes("/local-files/mask/")||url.includes("/masks/"+study)||url.includes("/reports/"+study+"/draft")));
    await get("/reports/"+study+"/draft",403);
    await get("/masks/"+study+"/revisions/latest",403);
    result.access = {originals:files.size,draft:403,workingMask:403};
    await button(/^Consultation/i).click();
    await button(/^Invitations/).click();
    for (const [decision,id] of Object.entries(rooms)) {
      const path = "/consultation/"+id;
      assert.equal((await get(path)).invitation_status,"pending");
      await post(path+"/lobby",headers,undefined,403);
      await page.locator(".ph-table .ph-link").filter({hasText:id}).click();
      const response = page.waitForResponse(r=>r.url().endsWith(path+"/invitation-response"));
      await button(decision==="accept"?"Accept invitation":"Decline").click();
      await check(await response);
      await page.locator(".ph-table .ph-link").filter({hasText:id}).waitFor({state:"hidden"});
      const saved = await get(path), accepted = decision==="accept";
      if (!accepted) assert.equal(saved.invitation_status,"declined");
      const memberships = (saved.members || []).filter(m=>m.user_id===uid).length;
      assert.equal(memberships, accepted?1:0);
      const lobby = accepted?200:403;
      await post(path+"/lobby",headers,undefined,lobby);
      result.invitations[decision] = {pendingLobby:403,response:200,memberships,lobby};
    }
    // Request from the Invitations filter to verify the workspace selects the reopened room.
    const outsider = await login("priya.shah");
    await check(await client.get(api+"/consultation/"+rooms.accept,{headers:outsider}),403);
    const outsideList = await check(await client.get(api+"/consultation",{headers:outsider}));
    assert(!outsideList.some(r=>r.id===rooms.accept));
    const before = await get("/consultation/"+rooms.accept);
    async function requestAgain(suffix, status) {
      await button("Create from signed-off case").click();
      const dialog = page.getByRole("dialog",{name:"Start consultation"});
      await dialog.locator("select").first().selectOption({label:"AIS-240913-"+suffix});
      await dialog.locator("textarea").fill("Repeat consultation request");
      const sent = page.waitForResponse(r=>r.request().method()==="POST" && r.url().endsWith("/consultation"));
      await dialog.getByRole("button",{name:"Send request"}).click();
      return check(await sent,status);
    }
    const reopened = await requestAgain("063",200);
    assert.equal(reopened.id,rooms.accept);
    assert.equal(reopened.reopened,true);
    assert.equal(reopened.trigger_reason,before.trigger_reason);
    assert.deepEqual(reopened.members,before.members);
    await page.locator('.ph-table tr[data-selected="true"] .ph-link').filter({hasText:rooms.accept}).waitFor();
    const denied = await requestAgain("041",409);
    assert.deepEqual(denied,{detail:"A consultation is already open for this study."});
    await page.getByRole("alert").filter({hasText:denied.detail}).waitFor();
    await post("/consultation/"+rooms.decline+"/lobby",headers,undefined,403);
    const active = (await get("/consultation")).filter(r=>r.study_id==="AIS-240913-063");
    assert.deepEqual(active.map(r=>r.id),[rooms.accept]);
    result.reopen = {member:200,selectedOriginal:true,unchangedMembers:true,unchangedReason:true,
      visibleSessions:active.length,nonmember:409,declinedLobby:403,outsiderDetail:403,outsiderListed:false};
    assert.deepEqual(errors,[]);
    console.log(result);
    fs.writeFileSync("notes/report/review/order-invitation-live.json",JSON.stringify(result,null,2)+"\n");
  } catch (error) {
    console.log(files.size, errors, (await page.locator("body").innerText()).slice(-1100));
    throw error;
  } finally {await client.dispose(); await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
