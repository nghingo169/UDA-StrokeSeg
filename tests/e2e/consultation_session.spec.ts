/** Playwright E2E - consultation lifecycle (Lobby → Start → Join → Vote → Finalize). */
import { test, expect } from "@playwright/test";

const API = process.env.UDA_API_BASE || "http://127.0.0.1:8000/api/v1";
const DEMO_PASSWORD = process.env.UDA_DEMO_PASSWORD ?? "";

async function login(request: any, username: string, role: string) {
  const res = await request.post(`${API}/auth/login`, {
    data: { username, password: DEMO_PASSWORD, role },
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return body.access_token as string;
}

test.describe("consultation_session lifecycle", () => {
  test.describe.configure({ mode: "serial" });
  let roomId: string;
  test("API: create → assign → start → join → end → sign", async ({ request }) => {
    const clinicianToken = await login(request, "maya.harris", "physician");
    const chairToken = await login(request, "thomas.nguyen", "hod");
    const memberToken = await login(request, "lena.morgan", "radiologist");

    // FR-58 reuses seeded rooms. Give this lifecycle its own critical examination.
    const accession = "E2E-CONSULT-001";
    const intake = await request.post(`${API}/study-intake`, {
      headers: { Authorization: `Bearer ${memberToken}` },
      data: {
        accession, series: ["DWI", "ADC", "FLAIR"], priority: "Critical",
        ordering_physician_id: "00000000-0000-0000-0000-000000000024",
      },
    });
    expect(intake.ok()).toBeTruthy();
    const create = await request.post(`${API}/consultation`, {
      headers: { Authorization: `Bearer ${clinicianToken}` },
      data: {
        study_id: accession,
        trigger_reason: "E2E clinical-imaging mismatch",
      },
    });
    expect(create.ok()).toBeTruthy();
    const session = await create.json();
    expect(session.reopened).toBe(false);
    const repeat = await request.post(`${API}/consultation`, {
      headers: { Authorization: `Bearer ${clinicianToken}` },
      data: { study_id: session.study_id, trigger_reason: "Retry" },
    });
    expect(await repeat.json()).toMatchObject({
      id: session.id, reopened: true, trigger_reason: session.trigger_reason,
    });
    roomId = session.id;
    expect(session.status).toBe("PENDING_ASSIGNMENT");
    expect(session.livekit).toBeUndefined();

    const assign = await request.post(`${API}/consultation/${session.id}/assign`, {
      headers: { Authorization: `Bearer ${chairToken}` },
      data: {
        chairman_user_id: "00000000-0000-0000-0000-000000000003",
        participant_user_ids: ["00000000-0000-0000-0000-000000000011", "00000000-0000-0000-0000-000000000024"],
      },
    });
    expect(assign.ok()).toBeTruthy();
    expect((await assign.json()).status).toBe("ASSIGNED");

    const start = await request.post(`${API}/consultation/${session.id}/start`, {
      headers: { Authorization: `Bearer ${chairToken}` },
    });
    expect(start.ok()).toBeTruthy();
    const started = await start.json();
    expect(started.session.status).toBe("LIVE");
    if (started.livekit) {
      expect(started.livekit.token).toBeTruthy();
      expect(started.livekit.role).toBe("chair");
    }

    const join = await request.post(`${API}/consultation/${session.id}/join`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    expect(join.ok()).toBeTruthy();
    const joined = await join.json();
    expect(joined.waiting).toBeFalsy();
    if (joined.livekit) expect(joined.livekit.role).toBe("member");

    const vote = await request.post(`${API}/consultation/${session.id}/agreement`, {
      headers: { Authorization: `Bearer ${memberToken}` },
      data: { agreement: "Agree", note: "" },
    });
    expect(vote.ok()).toBeTruthy();

    const ended = await request.post(`${API}/consultation/${session.id}/end`, {
      headers: { Authorization: `Bearer ${chairToken}` },
    });
    expect(ended.ok()).toBeTruthy();
    expect((await ended.json()).status).toBe("AWAITING_CONCLUSION");

    const finalize = await request.post(`${API}/consultation/${session.id}/conclusion`, {
      headers: { Authorization: `Bearer ${chairToken}` },
      data: {
        conclusion: "E2E panel consensus - proceed thrombolysis pathway.",
        agreement: "Agree",
        agreement_note: "",
        step_up_password: DEMO_PASSWORD,
      },
    });
    expect(finalize.ok()).toBeTruthy();
    const done = await finalize.json();
    expect(done.status).toBe("COMPLETED");
    expect(done.conclusion).toContain("E2E panel consensus");
    expect(done.digital_signature).toContain("sig-v1:");
  });

  test("UI: chair can find the completed room after login", async ({ page }) => {
    await page.route("**/api/**", (route) =>
      new URL(route.request().url()).origin === process.env.UDA_E2E_WEB_ORIGIN ? route.continue() : route.abort(),
    );
    await page.goto("/login");
    await page.locator("#login-username").fill("thomas.nguyen");
    await page.locator("#login-password").fill(DEMO_PASSWORD);
    await page.locator("#login-credentials button[type=submit]").click();
    await page.getByRole("button", { name: /^Consultation/ }).first().click();
    await expect(page.getByText(roomId, { exact: false }).first()).toBeVisible();
  });
});
