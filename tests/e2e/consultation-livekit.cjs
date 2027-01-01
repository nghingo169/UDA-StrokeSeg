// Run with Node and Playwright on an isolated, seeded database. This signs a synthetic case.
// UDA_E2E_WEB_ORIGIN must serve the web build and proxy /api including WebSockets.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { UDA_E2E_WEB_ORIGIN: origin, UDA_E2E_CHAIR_PASSWORD: password,
  UDA_E2E_MEMBER_PASSWORD: memberPassword } = process.env;
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin) && password && memberPassword,
  "Set the loopback web origin and both test account passwords");
const study = "AIS-240913-084";
const button = (page, name) => page.getByRole("button", { name, exact: true });

async function login(browser, username, secret) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  // Observe the SDK's real peer connections without replacing signaling or tracks.
  await page.addInitScript(() => {
    window.peers = [];
    window.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(...args) {
        super(...args);
        window.peers.push(this);
      }
    };
  });
  await page.route("**/api/**", route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  await page.goto(origin + "/login");
  await page.locator("#login-username").fill(username);
  await page.locator("#login-password").fill(secret);
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url().endsWith("/auth/login")),
    page.locator("#login-credentials button[type=submit]").click(),
  ]);
  assert(response.ok(), "Login failed for " + username);
  const { user, access_token } = await response.json();
  async function api(path, data) {
    const result = await page.request.fetch(origin + "/api/v1/" + path, {
      method: data ? "POST" : "GET", data,
      headers: { Authorization: "Bearer " + access_token },
    });
    assert(result.ok(), path + " returned " + result.status());
    return result.json();
  }
  return { page, api, id: user.id };
}

async function enter(page, id, chair) {
  await page.getByRole("button", { name: /^Consultation/ }).first().click();
  if (chair) {
    await button(page, id).click();
    await button(page, "Join consultation").first().click();
  } else {
    await page.locator(".desk-row").filter({ hasText: id }).click();
    await button(page, "Join consultation").click();
  }
  const preview = page.locator(".cx-check");
  const room = page.locator(".virtual-review-room .meeting-meta");
  await preview.or(room).first().waitFor();
  const usedPreview = await preview.isVisible();
  if (usedPreview) {
    await button(preview, "Unmute").click();
    await button(preview, "Start camera").click();
    await button(preview, "Stop camera").waitFor();
    await button(preview, chair ? "Start meeting" : "Join consultation").click();
  }
  await room.waitFor();
  const controls = page.locator(".media-video-strip");
  for (const [enable, active] of [["Unmute", "Mute"], ["Start camera", "Stop camera"]]) {
    await button(controls, enable).or(button(controls, active)).waitFor();
    if (!usedPreview && await button(controls, enable).isVisible()) await button(controls, enable).click();
    await button(controls, active).waitFor();
  }
}

async function vote(page, member) {
  await page.waitForFunction(async () => {
    const received = new Set();
    for (const peer of window.peers) {
      for (const stat of (await peer.getStats()).values()) {
        if (stat.type === "inbound-rtp" && stat.bytesReceived > 0 &&
            (stat.framesDecoded > 0 || stat.totalSamplesReceived > 0)) received.add(stat.kind);
      }
    }
    return received.has("audio") && received.has("video");
  }, undefined, { polling: 250 });
  await page.getByRole("tab", { name: "Decision" }).click();
  await button(page, member ? "Adjust mask" : "Agree with draft mask").click();
  const submit = button(page, "Submit vote");
  if (member) {
    assert(await submit.isDisabled());
    await page.getByLabel("Your opinion", { exact: false }).fill("Synthetic QA note");
  }
  // Click directly from the focused opinion field to catch layout shifts on blur.
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url().endsWith("/agreement")), submit.click(),
  ]);
  assert(response.ok());
}

async function run() {
  const browser = await chromium.launch({ channel: "chrome", args: [
    "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required", "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding", "--disable-gpu",
  ] });
  try {
    const member = await login(browser, "lena.morgan", memberPassword);
    const chair = await login(browser, "maya.harris", password);
    const { id } = await chair.api("consultation", {
      study_id: study, trigger_reason: "Synthetic two-browser verification",
    });
    const room = "consultation/" + id;
    await chair.api(room + "/assign", {
      chairman_user_id: chair.id, participant_user_ids: [member.id],
    });
    await enter(chair.page, id, true);
    await enter(member.page, id, false);
    await vote(member.page, true);
    await vote(chair.page, false);
    await chair.page.getByText("2/2 voted", { exact: true }).waitFor();
    await button(chair.page, "End meeting").click();
    await button(chair.page, "Sign and save").click();
    const dialog = chair.page.locator(".consensus-finalize-modal");
    const conclusion = "Synthetic QA only " + id;
    await dialog.locator("textarea").fill(conclusion);
    const entries = async () => (await member.api("studies/" + study))
      .consultation_addenda.filter(entry => entry.consultation_id === id);
    async function sign(value, status) {
      await dialog.locator("input[type=password]").fill(value);
      const [response] = await Promise.all([
        chair.page.waitForResponse(r => r.url().endsWith("/conclusion")),
        button(dialog, "Sign conclusion").click(),
      ]);
      assert.equal(response.status(), status);
    }
    if (process.env.UDA_E2E_SIGN_RETRY === "1") {
      await sign("intentionally-wrong", 401);
      assert.equal((await member.api(room)).status, "AWAITING_CONCLUSION");
      assert.deepEqual(await entries(), []);
      console.log("Rejected signature left the room unsigned and produced no addendum");
      await dialog.getByRole("alert").waitFor();
    }
    await sign(password, 200);
    await chair.page.locator(".cx-record").getByText(conclusion, { exact: true }).waitFor();
    const saved = await member.api(room);
    assert.equal(saved.status, "COMPLETED");
    assert.equal(saved.conclusion, conclusion);
    assert.equal(saved.signed_by, "maya.harris");
    assert.match(saved.digital_signature, /^sig-v1:[a-f0-9]{64}$/);
    assert.deepEqual(saved.members.map(m => m.agreement_with_ai).sort(), ["Adjust mask", "Agree with AI mask"]);
    assert.equal(saved.emr_entry.study_id, study);
    assert.equal(saved.emr_entry.digital_signature, saved.digital_signature);
    assert.deepEqual(await entries(), [saved.emr_entry]);
    console.log(id, "passed media, voting, signing and case readback");
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
