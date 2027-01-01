// Run against local Vite. Intercept every clinical request.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = process.env.UDA_E2E_WEB_ORIGIN || "http://127.0.0.1:5197";
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin));
const profile = {
  id: "1",
  username: "maya",
  employee_id: "MH",
  display_name: "Dr. Maya Harris",
  role: "hod",
  initials: "MH",
};
const roster = [
  "Lena Morgan",
  "Ravi Menon",
  "Aiko Sato",
  "Sam Okafor",
  "Owen Hale",
  "Priya Rao",
  "Elena Voss",
  "Jun Park",
  "Tomas Silva",
].map((name, i) => ({
  name: "Dr. " + name,
  staffId: String(i),
  role: [4, 5, 8].includes(i) ? "Stroke physician" : "Radiologist",
  specialty: ["Neuroradiology", "General radiology", "Stroke unit"][[0, 0, 1, 1, 2, 2, 0, 1, 2][i]],
  status: i === 3 ? "Off shift" : i === 5 ? "On leave" : "On shift",
  openCases: [31, 21, 11, 8, 4, 6, 14, 5, 3][i],
  median: [36, 41, 44, 39][i],
  email: name.toLowerCase().replace(" ", ".") + "@hospital.example",
  title: "Consultant neuroradiologist",
  lead: [0, 2, 4].includes(i),
}));
const cases = ["0079", "0126", "0141", "0033", "0152", "0160"].map((id, i) => ({
  id: "AIS-2022-" + id,
  patient: "BN-" + id,
  age: [53, 82, 67, 40, 71, 58][i],
  sex: i % 2 ? "M" : "F",
  progress: i < 3 ? "overdue" : "waiting",
  assignee: roster[[0, 1, -1, 0, 2, 1][i]]?.name || "Unassigned",
  waitingMinutes: [130, 102, 65, 48, 0, 36][i],
  nihss: [17, 20, 14][i],
  territory: ["Left MCA", "Left MCA"][i],
  segmentation: "Ready",
  qc_status: "Passed",
  report: "Draft saved 23:53",
  signed: i === 4 ? "2026-12-16" : "",
}));
const overview = {
  cases,
  roster,
  metrics: { active_cases: 219, overdue: 14, unassigned: 3, median: 38 },
  leave: [1, 2, 5, 3, 4].map((n, i) => ({
    id: "l" + n,
    staffId: String(n),
    status: i < 2 ? "Pending" : "Approved",
    from: "2026-12-" + [21, 17, 16, 28, 21][i],
    to: "2026-12-" + [24, 18, 20, 31, 22][i],
    kind: i === 1 ? "Sick leave" : "Annual leave",
  })),
  turnaround: [44, 41, 39, 36, 42, 40, 38].map((minutes, i) => ({
    minutes,
    day: "Mon Tue Wed Thu Fri Sat Sun".split(" ")[i],
  })),
  criticalLimit: 60, policy: { method: "Least workload", minutes: 30, revision: 1, routine: false },
  trends: ["+12 vs yesterday", "+4 vs yesterday", "No change", "−4 min vs yesterday"].map((change, i) => ({
    change,
    values: [
      [1, 4, 5, 7],
      [1, 2, 4, 7],
      [1, 1, 4, 1, 1],
      [8, 5, 4, 2],
    ][i],
  })),
};
const rooms = ["CON-0913-018", "CON-0912-012", "CON-0915-001"].map((id, i) => ({
  id,
  study_id: cases[i].id,
  status: i ? "SCHEDULED" : "LIVE",
  scheduled_at: ["2026-12-16T10:30", "2026-12-17T09:00", "2026-12-15T12:00"][i],
  scheduled_end_at: ["2026-12-16T11:00", "2026-12-17T10:00", "2026-12-15T13:00"][i],
  trigger_reason: i ? "Posterior circulation" : "Acute complex MCA stroke",
  members: [
    {
      user_id: "1",
      username: "maya",
      display_name: profile.display_name,
      role_in_session: i === 2 ? "Member" : "Chair",
      initials: "MH",
    },
  ],
  agreements: {},
  viewport: { slice: 0 },
}));
async function run(browser) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  p.setDefaultTimeout(12000);
  await p.clock.setFixedTime(new Date("2026-12-16T10:20"));
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  let assigned, joined;
  await p.route("**/api/v1/**", (r) => {
    const path = r.request().url().split("/api/v1/")[1].split("?")[0];
    if (path === "governance/reassign") assigned = r.request().postDataJSON();
    if (path.endsWith("/join")) joined = path;
    const json = {
      "auth/login": { access_token: "fixture" },
      "auth/me": profile,
      "governance/overview": overview,
      "governance/reassign": {}, "governance/escalations": [],
      studies: cases,
      "studies/signed": [],
      consultation: rooms,
      ["consultation/" + rooms[0].id]: rooms[0],
      ["consultation/" + rooms[0].id + "/join"]: { session: rooms[0], livekit: null },
      ["studies/" + cases[0].id]: cases[0],
    }[path];
    return r.fulfill({ json: json ?? [], status: json ? 200 : 404 });
  });
  await p.route("**/src/main.tsx*", async (r) =>
    r.fulfill({
      contentType: "text/javascript",
      body:
        (await (await r.fetch()).text()).split("const url = new URL")[0] +
        `import "/src/App.tsx";import {loginApi} from "/src/services/workspaceApi.ts";
import {HodPortal} from "/src/features/governance/HodPortal.tsx";
await loginApi("fixture","fixture","hod");
ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(HodPortal,{profile:${JSON.stringify(profile)},notify:()=>{}}));`,
    }),
  );
  await p.goto(origin);
  const click = (name) => p.getByRole("button", { name, exact: true }).first().click();
  const nav = (name) => p.locator(".rad-nav nav button").filter({ hasText: name }).click();
  await p.getByText("Welcome back, Dr. Maya Harris").waitFor();
  for (const width of [1440, 390]) {
    await p.setViewportSize({ width, height: 900 });
    for (const [i, item] of [
      "Home",
      "Dashboard",
      "Department cases",
      "Doctors",
      "Organization chart",
      "Leave requests",
      "Assignment policy",
      "My schedule",
    ].entries()) {
      if (i === 4 || i === 5) await click(item);
      else await nav(item);
      await p.locator(".hd-center").waitFor();
      await p.evaluate(() => document.fonts.ready);
      if (process.env.HOD_SHOTS) await p.screenshot({ path: ".cache/hod" + width + "-" + i + ".png" });
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        item + " overflow " + width,
      );
    }
  }
  await nav("Home");
  await click("Reassign");
  await p.getByLabel("New radiologist").selectOption(roster[1].name);
  await p.getByLabel("Reason for reassignment").fill("Shift change");
  if(process.env.HOD_SHOTS)for(const width of [390,1440]){await p.setViewportSize({width,height:900});await p.screenshot({path:".cache/hod"+width+"-reassign.png"})}
  await p.getByRole("dialog").getByRole("button",{name:"Reassign case",exact:true}).click();
  await p.getByText("Case details", { exact: true }).waitFor();
  await p.getByRole("dialog").waitFor({state:"hidden"});
  assert.equal(assigned?.reason, "Shift change");
  await nav("My schedule");
  await click("Next week");
  await p.getByText("No consultations scheduled this week.").waitFor();
  await click("Today");
  await click("Join consultation");
  await p.locator(".virtual-review-room").waitFor();
  assert.equal(joined, "consultation/" + rooms[0].id + "/join");
  assert.deepEqual(errors, []);
  console.log("HoD portal passed");
}
chromium
  .launch({ channel: "chrome" })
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
