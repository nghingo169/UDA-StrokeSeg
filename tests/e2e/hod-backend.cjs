// Only run against an isolated, freshly seeded PostgreSQL instance. Creates leave, policy and a room.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = process.env.UDA_E2E_WEB_ORIGIN,
  password = process.env.UDA_E2E_PASSWORD;
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) && password && process.env.UDA_ISOLATED_TEST_DB === "1");
async function run(browser) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.setDefaultTimeout(18000);
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("response", (r) => {
    if (r.url().includes("/api/") && !r.ok()) console.error(r.status(), r.url().split("?")[0]);
  });
  await p.route("**/api/**", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
  p.on("dialog", (d) => d.accept());
  await p.goto(origin + "/login");
  await p.locator("#login-username").fill("thomas.nguyen");
  await p.locator("#login-password").fill(password);
  const [login] = await Promise.all([
    p.waitForResponse((r) => r.url().endsWith("/auth/login")),
    p.locator("#login-credentials button[type=submit]").click(),
  ]);
  assert(login.ok());
  const hod = await login.json();
  const click = (name) => p.getByRole("button", { name, exact: true }).first().click();
  const nav = (name) => p.locator(".rad-nav nav button").filter({ hasText: name }).click();
  await p.locator(".hd-center").waitFor();
  await nav("Doctors");
  await click("Leave requests");
  await click("New request");
  const form = p.locator("dialog");
  await form.locator("[name=doctor]").selectOption({ index: 1 });
  await form.getByLabel("Leave from").fill("2035-03-20");
  await form.getByLabel("Leave to").fill("2035-03-21");
  await click("Save leave");
  await click("Approve");
  await p.locator("tbody").getByText("Approved", { exact: true }).first().waitFor();
  await click("Edit");
  await form.getByLabel("Leave to").fill("2035-03-22");
  await click("Save leave");
  await p.getByText("22 Mar 2035", { exact: true }).first().waitFor();
  console.log("Leave creation, approval and edit passed");
  await nav("Assignment policy");
  await click("Validate");
  await click("Activate policy");
  await p.getByText(/escalate after 45 minutes/).waitFor();
  console.log("Policy validation and activation passed");
  async function api(path, user, data) {
    const response = await p.request.fetch(origin + "/api/v1/" + path, {
      method: data ? "POST" : "GET",
      data,
      headers: user ? { Authorization: "Bearer " + user.access_token } : {},
    });
    assert(response.ok(), path + " " + response.status());
    return response.json();
  }
  const radiologist = await api("auth/login", null, { username: "lena.morgan", password });
  const physician = await api("auth/login", null, { username: "maya.harris", password });
  const study = "AIS-240913-084";
  const room = await api("consultation", radiologist, {
    study_id: study,
    trigger_reason: "Synthetic role integration",
  });
  const path = "consultation/" + room.id;
  await api(path + "/assign", hod, {
    chairman_user_id: hod.user.id,
    participant_user_ids: [physician.user.id, radiologist.user.id],
  });
  const media=[(await api(path + "/start", hod, {})).livekit];
  for (const actor of [radiologist, physician]) {
    const joined = await api(path + "/join", actor, {});
    assert(!joined.waiting);media.push(joined.livekit);
    await api(path + "/discussion", actor, { text: "Synthetic message " + actor.role });
  }
  const current = await api(path, hod);
  assert.equal(current.members.length, 3);
  assert.equal(current.discussion.length, 2);
  await api("studies/" + study + "?consultation_id=" + room.id, hod);
  if (process.env.UDA_E2E_MEDIA === "1") {
    const clients=await Promise.all(media.map(async connection=>{
      assert(connection && new URL(connection.url).hostname==="127.0.0.1")
      const client=await browser.newPage()
      await client.goto(origin+"/login")
      await client.addScriptTag({path:"node_modules/livekit-client/dist/livekit-client.umd.js"})
      await client.evaluate(async ({url,token})=>{
        window.room=new LivekitClient.Room()
        await room.connect(url,token)
        await room.localParticipant.enableCameraAndMicrophone()
      },connection)
      return client
    }))
    for (const client of clients) {
      await client.waitForFunction(async ()=>{
        if (room.remoteParticipants.size!==2)return false
        for (const peer of room.remoteParticipants.values()){
          if(peer.trackPublications.size!==2)return false
          for(const publication of peer.trackPublications.values()){
            const stats=await publication.track?.receiver?.getStats()
            if(!stats||![...stats.values()].some(s=>s.type==="inbound-rtp"&&s.bytesReceived>0))return false
          }
        }
        return true
      })
      console.log("Received both peers' audio and video")
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Three authenticated roles joined shared consultation, exchanged messages and loaded HoD imaging metadata",
  );
}
chromium
  .launch({channel:"chrome",args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--disable-background-timer-throttling","--disable-renderer-backgrounding","--autoplay-policy=no-user-gesture-required"]})
  .then(async (b) => {
    try {
      await run(b);
    } finally {
      await b.close();
    }
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
