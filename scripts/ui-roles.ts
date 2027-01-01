import assert from "node:assert/strict";
import { createServer } from "vite";
import { launch, settle } from "./common.ts";
import { mount, open } from "./app.ts";
import { menus } from "../ui-audit.config.ts";

const server = await createServer({
  configFile: "apps/web/vite.config.ts",
  server: {
    host: "127.0.0.1",
    port: 5198,
    strictPort: false,
    open: false,
    watch: null,
  },
  logLevel: "error",
});
await server.listen();
const b = await launch();
const origin = new URL(server.resolvedUrls.local[0]).origin;
async function verify(role, key, fn, scenario = key) {
  const p = await mount(b, origin, role, key, "default", false);
  try {
    await open(p, role, key);
    await settle(p);
    const button = (name) => p.getByRole("button", { name, exact: true });
    await fn(p, button);
    console.log("PASS", role, scenario);
  } catch (e) {
    console.error("FAIL", role, scenario, e.message);
    process.exitCode = 1;
  } finally {
    await p.close();
  }
}
try {
  for (const role of Object.keys(menus)) {
    await verify(role, "home", async (p, button) => {
      assert.equal(
        await p.locator(".rad-nav nav button").count(),
        menus[role].split(" ").length,
      );
      assert.equal(
        await p
          .locator(".rad-nav nav button")
          .filter({ hasText: "Home" })
          .count(),
        1,
      );
      assert.equal(
        await p
          .locator(".rad-nav nav button")
          .filter({ hasText: "My schedule" })
          .count(),
        1,
      );
      const schedule = p
        .getByRole("button", { name: /^(Open )?my schedule$/i })
        .filter({ visible: true });
      // Home can still be loading its lazy module after the sidebar mounts.
      await schedule.nth(1).waitFor();
      assert((await schedule.count()) >= 2, "Missing Home schedule action");
      await schedule.last().click();
      await p.locator(".week-table").waitFor();
      if (role === "it") {
        for (const page of menus.it.split(" ")) {
          await open(p, role, page);
          assert.equal(
            await p
              .getByRole("button", {
                name: /Sign report|Request consultation|Join meeting|Join consultation|Reassign case/,
              })
              .count(),
            0,
          );
        }
      }
    });
    if (role === "radiologist") {
      await verify(role, "home", async (p) => {
        const main = p.locator("#main-content");
        await main.getByRole("button", { name: "Open my schedule", exact: true }).click();
        const calendar = main.getByRole("region", { name: "Weekly consultation calendar" });
        const days = calendar.locator("button.week-date");
        const entry = calendar.locator("button.week-entry");
        const firstEntry = entry.first();
        await firstEntry.waitFor();
        await settle(p);
        assert.equal(await days.count(), 7);
        assert((await entry.count()) >= 1, "Expected scheduled consultations");
        const summary = main.getByRole("region", { name: "Selected consultation" });
        await summary.waitFor();
        const session = await summary.getByRole("heading", { level: 2 }).innerText();
        assert.equal(await firstEntry.locator("strong").innerText(), session);
        assert(await summary.getByRole("button", { name: "Join consultation", exact: true }).isVisible());
        await summary.getByRole("button", { name: "Open MRI study", exact: true }).waitFor();
        assert(await summary.getByRole("button", { name: "Open MRI study", exact: true }).isVisible());
        // Traverse all seven days without Playwright scrolling the event into view.
        await days.first().focus();
        for (let i = 0; i < 7; i++) {
          assert(await days.nth(i).evaluate((el) => el === document.activeElement),
            `Day ${i + 1} missing from tab order`);
          await p.keyboard.press("Tab");
        }
        // A separate keyboard-scrollable grid may sit between dates and events.
        if (await calendar.locator(".week-scroll:focus").count()) await p.keyboard.press("Tab");
        const focused = () => firstEntry.evaluate((el) => el === document.activeElement);
        assert(await focused(), "Tab did not reach the consultation");
        assert(await firstEntry.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        }), "Focused consultation is outside the viewport or covered");
        await p.keyboard.press("Enter");
        const drawer = main.getByRole("complementary", { name: "Event details" });
        await drawer.waitFor();
        assert(await drawer.evaluate((el) => el.contains(document.activeElement)),
          "Focus did not enter event details");
        await p.keyboard.press("Escape");
        await drawer.waitFor({ state: "detached" });
        assert(await focused(), "Closing details did not restore focus to the consultation");
      }, "schedule · keyboard and drawer focus");
      for (const count of [3, 4]) {
        await verify(role, "home", async (p) => {
          // Keep the audit service and screenshot matrix unchanged. Override
          // only the unsigned list in this disposable page, including refetches.
          const study = {
            patient: "Test patient",
            age: 82,
            sex: "F",
            nihss: 20,
            territory: "MCA",
            case_state: "Awaiting review",
          };
          const drafts = Array.from({ length: count }, (_, index) => ({
            ...study,
            id: `DRAFT-${index + 1}`,
            case_state: index === 0 ? "Draft saved" : study.case_state,
            clinical_note_draft: index === 0 ? null :
              index === 1 ? "Saved text" : { note: "Saved text" },
          }));
          const rows = [{ ...study, id: "NO-DRAFT" }, ...drafts];
          await p.route(/\/studies\/?(?:\?.*)?$/, (route) => {
            if (route.request().method() !== "GET") return route.fallback();
            return route.fulfill({
              json: rows,
              headers: { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true" },
            });
          });
          await p.reload();
          const main = p.locator("#main-content");
          const section = main.locator("section").filter({
            has: p.getByRole("heading", { name: "Pending drafts", exact: true }),
          });
          const resume = section.getByRole("button", { name: "Continue", exact: true });
          const viewAll = section.getByRole("button", { name: "View all drafts", exact: true });
          await resume.nth(2).waitFor();
          await settle(p);
          assert.equal(await main.getByRole("button", { name: "Review", exact: true }).count(), 3);
          assert.equal(await resume.count(), 3);
          assert.deepEqual(await section.locator(".rad-row strong").allTextContents(),
            drafts.slice(0, 3).map((row) => row.id));
          assert.equal(await viewAll.count(), count > 3 ? 1 : 0);
          if (count === 3) {
            await resume.nth(1).click();
            await p.locator(".reading-mode").waitFor();
            assert.equal(new URL(p.url()).searchParams.get("study"), drafts[1].id);
          } else {
            await viewAll.click();
            await main.getByRole("heading", { name: "Worklist", exact: true }).waitFor();
            const studies = main.locator(".rad-table-scroll .rad-study-select");
            await studies.nth(3).waitFor();
            await settle(p);
            assert.equal(await main.locator(".rad-worklist-search input").inputValue(), "");
            assert.deepEqual((await studies.allTextContents()).map((id) => id.trim()).sort(),
              drafts.map((row) => row.id).sort());
          }
        }, count === 3 ? "home · 3 drafts · Continue" : "home · 4 drafts · View all drafts");
      }
    }
    if (role === "it") continue;
    const chair = role === "hod";
    await verify(role, "people", async (p, button) => {
      await p.locator(".virtual-review-room").waitFor();
      for (const heading of [
        "People (6)",
        "In meeting (3)",
        "Not in meeting (1)",
        "Invited (1)",
        "External participants (1)",
      ]) {
        await p.getByRole("heading", { name: heading, exact: true }).waitFor();
      }
      for (const caption of [
        "End meeting",
        "Invite clinician",
        "Add external participant",
        "Assign as secretary",
      ]) {
        assert.equal(await button(caption).count(), Number(chair), caption);
      }
    });
    await verify(role, "decision", async (p, button) => {
      await p.locator(".virtual-review-room").waitFor();
      assert.equal(
        await button("Finalize consensus").count(),
        Number(chair),
        "Finalize consensus",
      );
    });
    await verify(role, "details", async (p, button) => {
      assert.equal(
        await button("Start meeting").count(),
        Number(chair),
        "Start meeting",
      );
    });
  }
} finally {
  await b.close();
  await server.close();
}
