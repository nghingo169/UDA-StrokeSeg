import { createServer } from "vite";
import { protectMocks } from "./ui-network.ts";
import { measure as measureBeforeDialog } from "./measure.ts";
import {
  launch,
  requireTest,
  map,
  out,
  save,
  inspect,
  settle,
  record,
  geometry,
  failed,
  args,
} from "./common.ts";
import {
  portals,
  menus,
  states,
  extras,
  status,
  dialogs,
  regions,
} from "../ui-audit.config.ts";
import { viewports } from "./ui-scope.ts";
const {files}=requireTest("./ui-series.cjs");
const { mockWorkspace, actors } = requireTest("./sketch-service.cjs");
function vary(data, state) {
  if (!["long", "one", "many"].includes(state)) return data;
  if (Array.isArray(data)) {
    if (!data.length || !data[0]?.id) return data;
    return Array.from(
      { length: state === "many" ? 18 : state === "one" ? 1 : data.length },
      (_, i) => {
        const row = data[i % data.length];
        return {
          ...vary(row, state),
          id: i < data.length ? row.id : row.id + "-" + i,
        };
      },
    );
  }
  if (data && typeof data === "object")
    return Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k,
        state === "long" &&
        /^(patient|display_name|name|description|title|reason)$/.test(k) &&
        typeof v === "string"
          ? v.repeat(6)
          : vary(v, state),
      ]),
    );
  return data;
}
export async function mount(b, url, role, key, state, mobile) {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    timezoneId: "Asia/Ho_Chi_Minh",
    hasTouch: mobile,
    locale: "en-US",
    serviceWorkers: "block",
  });
  try {
    p.setDefaultTimeout(10000);
    const actor = actors[role],
      profile = vary(
        { ...actor, id: actor.user_id, employee_id: actor.user_id, role },
        state,
      );
    const service = mockWorkspace(state === "empty", status[key] || "LIVE", role);
    await p.clock.setFixedTime(new Date("2026-12-26T07:36:00Z"));
    await p.route("**/*", async (r) => {
      const req = r.request(),
        u = new URL(req.url());
      if(u.origin===url && files.has(u.pathname))return r.fulfill({contentType:"application/octet-stream",body:files.get(u.pathname)});
      if (!u.pathname.startsWith("/api/v1/"))
        return u.origin === url ? r.continue() : r.abort();
      const path = u.pathname.slice(8);
      if (path.startsWith("auth/"))
        return r.fulfill({
          json:
            path === "auth/login"
              ? { access_token: "fixture" }
              : path === "auth/me"
                ? profile
                : {},
        });
      if (state === "loading") return;
      if (state === "error")
        return r.fulfill({ status: 503, json: { detail: "Unavailable" } });
      let json = service.read(path);
      // The HoD list combines active and signed studies. Its one-row fixture
      // keeps the active study shared with governance/overview.
      if (role === "hod" && key === "cases" && state === "one" && path === "studies/signed")
        json = [];
      if (
        path.startsWith("series/") &&
        json &&
        typeof json === "object" &&
        "series" in json &&
        Array.isArray(json.series)
      )
        json = {
          ...json,
          series: json.series.map((item) => ({
            ...item,
            file_url: new URL(item.file_url, url).href,
          })),
        };
      if (
        path === "consultation" &&
        ["notifications", "invitation"].includes(key)
      )
        json = [
          {
            ...json[0],
            invitation_status: "pending",
            inviter: actors.hod.display_name,
          },
        ];
      if (
        req.method() === "POST" &&
        path === "consultation" &&
        key === "duplicate-nonmember"
      )
        return r.fulfill({
          status: 409,
          json: { detail: "A consultation is already open for this study." },
        });
      if (req.method() === "POST" && path === "consultation")
        json = {
          ...service.read("consultation")[0],
          reopened: key === "duplicate",
        };
      return r.fulfill({ json: vary(json, state) });
    });
    await p.route("**/src/main.tsx*", async (r) => {
      const body = (await (await r.fetch({ maxRedirects: 0 })).text()).split(
        "const url = new URL",
      )[0];
      await r.fulfill({
        contentType: "text/javascript",
        body:
          body +
          `
 import '/src/App.tsx';
 import {loginApi} from '/src/services/workspaceApi.ts';
 import {${portals[role].split("/")[1]} as Portal} from '/src/features/${portals[role]}.tsx';
 await loginApi('fixture','fixture','${role}');
 const profile=${JSON.stringify(profile)};
 const root=ReactDOM.createRoot(document.getElementById('root'));let version=0;window.resetPortal=()=>{history.replaceState({},'', '/');root.render(React.createElement(Portal,{key:++version,profile,name:profile.display_name,initials:profile.initials,notify:()=>{},onUnsavedChange:()=>{}}))};window.resetPortal();`,
      });
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await protectMocks(p);
    await p.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await p
      .locator(".rad-nav nav button")
      .first()
      .waitFor({ timeout: 15000 })
      .catch((e) => {
        throw Error(errors.join(" ") || e.message);
      });
    return p;
  } catch (e) {
    await p.close();
    throw e;
  }
}
export async function open(p, role, key, state = "default") {
  const [name, ...steps] = (extras[key] || key).split("|");
  const nav = p
    .locator(".rad-nav nav button")
    .nth(menus[role].split(" ").indexOf(name));
  const menu=p.getByRole("button",{name:"Open navigation",exact:true});
  if(p.viewportSize().width<=1024)await menu.click();
  await nav.click();
  await settle(p);
  let before = null,
    trigger = null;
  for (const step of steps) {
    if (step === "@request") {
      const d = p.getByRole("dialog");
      await d.locator('input[role="combobox"]').click();
      await d.getByRole("option").filter({ hasText: "STU-2026-0042" }).click();
      if (key === "in-person")
        await d.getByRole("button", { name: "In person", exact: true }).click();
      if (key === "emergency-chair") {
        const chair = d.locator("[name=chair]");
        if (!(await chair.isChecked())) await d.getByText("Take chair for this emergency consultation").click();
        if (!(await chair.isChecked())) throw Error("Emergency chair not selected");
      }
      if (["duplicate", "duplicate-nonmember", "sent"].includes(key)) {
        await d.locator("select[name=reason]").selectOption({ index: 1 });
        await d.locator("[name=issues]").fill("Review findings");
        await d.locator("[name=venue]").fill("https://example.org/meeting");
        await d.locator("[name=schedule]").fill("2026-12-27T12:30");
        await d.getByText("Send request").click();
        await p
          .getByText(
            key === "sent"
              ? /requested|request sent/i
              : /A consultation already exists/i,
          )
          .first()
          .waitFor();
      }
      continue;
    }
    if (step === "@review") {
      const caption = role === "hod" ? "Review participants and opinions" : "Submitted opinions";
      await p.locator("#consult-panel-vote").getByText(caption, { exact: true }).click();
      await settle(p);
      continue;
    }
    if (step === "@finalize")
      await p
        .getByLabel("Consultation conclusion", { exact: true })
        .fill(
          mockWorkspace(false, "FINALIZED").read("consultation")[0].conclusion,
        );
    const label =
      step === "@finalize"
        ? "Finalize consensus"
        : step === "Open"
          ? "Start reviewing"
          : step;
    const target =
      step === "@invite"
        ? p.locator(".desk-row").filter({ hasText: "CON-1226-001" })
        : p.locator("button,[role=tab]").filter({ hasText: label });
    const btn =
      step === "Sign report"
        ? p.locator(".review-dock-actions button").first()
        : target.first();
    await btn.waitFor();
    if (step === "Sign report" && (await btn.isDisabled())) {
      const note = p.locator(".studio-note textarea").first();
      if (await note.count()) await note.fill("Fixture review");
    }
    if (dialogs.includes(key)) {
      await p.evaluate(measureBeforeDialog, { ...args, captureFieldHits: true });
      before = await p.evaluate(
        (regions) =>
          Object.fromEntries(
            Object.entries(regions).flatMap(([k, s]) => {
              const el = document.querySelector(s);
              if (!el) return [];
              const r = el.getBoundingClientRect();
              return [[k, [r.x, r.y, r.width, r.height]]];
            }),
          ),
        regions,
      );
      trigger = await btn.elementHandle();
    }
    await btn.click();
    await settle(p);
  }
  if (dialogs.includes(key)) await p.locator(regions.dialog).first().waitFor();
  if (key === "join") await p.locator(".cx-check").waitFor();
  if (role === "radiologist" && key === "schedule") {
    await p.locator(".gcal-schedule-shell").waitFor();
    if (["default", "one", "many", "long"].includes(state))
      await p.locator(".week-entry").first().waitFor();
  }
  if (key === "reading-station") await p.locator(".reading-mode").waitFor();
  if (key === "details") await p.locator(".desk-panel").first().waitFor();
  const report = role === "radiologist" && key === "reports" && ["default","long","one","many"].includes(state);
  const result = role === "physician" && key === "result";
  const meeting = ["room","opinions","decision","people","end","invite","external","secretary","finalize"].includes(key);
  if (report) {
    await p.locator(".report-register tbody tr").first().waitFor();
    await p.getByRole("button", {name: "Open locked report"}).first().click();
    await p.getByRole("button", {name: "View exact report"}).waitFor();
  }
  if (report || result || meeting) {
    await p.locator(".cs-viewer-status[role=alert], .cs-viewport canvas").first().waitFor({state:"attached",timeout:20000});
    await p.waitForFunction(()=>!document.querySelector('.cs-viewer-status[role=status]'),null,{timeout:20000});
    if(await p.locator(".cs-viewer-status[role=alert]").count())throw Error(await p.locator(".cs-viewer-status[role=alert]").first().innerText());
    await settle(p);
  }
  if (report) {
    await p.getByRole("button", {name: /Back to reports/}).click();
    await p.locator(".report-register tbody tr").first().waitFor();
    await settle(p);
  }
  return { before, trigger };
}
export async function run(mode, retry = null) {
  const parallel = process.env.UI_PR_PARALLEL === "1";
  const independent = mode === "ratchet" && parallel;
  const server = await createServer({
    configFile: "apps/web/vite.config.ts",
    ...(independent ? { cacheDir: "node_modules/.vite-ui-ratchet" } : {}),
    server: {
      host: "127.0.0.1",
      port: independent ? 5188 : 5187,
      strictPort: false,
      open: false,
      watch: null,
    },
    logLevel: "error",
  });
  await server.listen();
  const origin = new URL(server.resolvedUrls.local[0]).origin;
  const b = await launch(),
    rows = [],
    jobs = [];
  try {
    for (const [role, list] of Object.entries(menus)) {
      const keys = Object.keys(map.routes)
        .filter((r) => r.startsWith(role + "-") && !r.includes(":"))
        .map((r) => r.slice(role.length + 1));
      for (const state of mode === "parity" ? ["default", "empty"] : states) {
        const group = keys.filter(
          (k) =>
            !extras[k] &&
            (!process.env.UI_ROUTE || process.env.UI_ROUTE === role + "-" + k),
        );
        // Each job shares a mounted portal. Keep this fixture off sibling routes.
        if (role === "hod" && state === "one" && group.includes("cases")) {
          jobs.push({ role, state, group: group.splice(group.indexOf("cases"), 1) });
        }
        if (group.length) jobs.push({ role, state, group });
      }
      for (const key of keys.filter((k) => extras[k]))
        if (!process.env.UI_ROUTE || process.env.UI_ROUTE === role + "-" + key)
          jobs.push({ role, state: "default", group: [key] });
    }
    async function worker() {
      while (jobs.length) {
        if (!b.isConnected()) throw Error("Browser disconnected during " + mode);
        const { role, state, group } = jobs.shift();
        let p;
        try {
          for (const [width, height] of mode === "parity"
            ? [viewports[0]]
            : viewports)
            for (const key of group) {
              const route = role + "-" + key,
                viewport = width + "x" + height;
              if (process.env.UI_STATE && state !== process.env.UI_STATE)
                continue;
              if (
                process.env.UI_WIDTH &&
                width !== Number(process.env.UI_WIDTH)
              )
                continue;
              if (retry && !retry.has(route + "/" + viewport + "-" + state))
                continue;
              let shot = null,
                data;
              try {
                p ??= await mount(b, origin, role, key, state, width === 390);
                await p.setViewportSize({ width, height });
                if (extras[key] && width !== 1440) {
                  await p.evaluate(() => window.resetPortal());
                  await settle(p);
                }
                const { before, trigger } = await open(p, role, key, state);
                await p.mouse.move(0, 0);
                await settle(p);
                if (!(await p.locator("#root > *").count()))
                  throw Error("Blank portal");
                const path =
                  (mode==="ratchet" ? out+"/ratchet" : out) + "/" + route + "/" + viewport + "-" + state + ".png";
                if (mode !== "audit") {
                  await p.screenshot({
                    path,
                    animations: "disabled",
                    caret: "hide",
                    timeout: 12000,
                  });
                  shot = path;
                }
                const parity = width === 1440 ? await geometry(p, 1) : null;
                data =
                  mode === "shots"
                    ? { issues: [] }
                    : await inspect(p, p, before, trigger);
                data.parity = parity;
              } catch (e) {
                // A dead browser cannot run the rest of the matrix. Preserve
                // the underlying failure instead of writing hundreds of copies.
                if (!b.isConnected()) throw e;
                if (p) {
                  await p
                    .screenshot({
                      path:
                        (independent ? out + "/ratchet" : out) +
                        "/" +
                        route +
                        "/" +
                        viewport +
                        "-" +
                        state +
                        "-failure.png",
                      timeout: 4000,
                    })
                    .catch(() => {});
                }
                data = failed(e);
                console.error(
                  route,
                  viewport,
                  state,
                  data.issues[0].selector.slice(0, 180),
                );
              }
              rows.push(
                  record(
                    route,
                    viewport,
                    state,
                    data,
                    shot,
                    ["audit","shots","ratchet","parity"].includes(mode) ? out + "/"+mode : out,
                  ),
                );
              if(mode==="shots"&&!shot) process.exitCode=1;
              if (
                p &&
                ((key === group.at(-1) && width === 1024) ||
                  data.issues[0]?.rule === "capture")
              ) {
                await p.close();
                p = null;
              }
            }
        } finally {
          await p?.close();
        }
        console.log(role, state, group.join(","), rows.length);
      }
    }
    // Both independent PR passes share the usual four-page budget.
    await Promise.all(Array.from({ length: retry || parallel ? 2 : 4 }, worker));
  } finally {
    await b.close();
    await server.close();
  }
  if (!rows.length && mode !== "shots") throw Error("No matching captures");
  if (mode !== "shots" && mode !== "ratchet") save(out + "/" + mode + ".json", rows);
  if (rows.some((r) => r.errors) && ["audit","check","retry"].includes(mode)) process.exitCode = 1;
  return rows;
}

