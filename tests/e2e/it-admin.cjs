// Run only against a disposable database provisioned with the repository's test identities.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = process.env.IT_TEST_WEB;
const api = process.env.IT_TEST_API;
assert(base && api && process.env.IT_TEST_DISPOSABLE === "yes");
assert([base, api].every((url) => new URL(url).hostname === "127.0.0.1"));
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on("pageerror", (e) => {
      console.error(e.message, e.stack?.slice(0, 380));
      errors.push(e.message);
    });
    assert.equal(process.env.UDA_API_PROXY, api);
    await page.route("**/api/**", (route) =>
      new URL(route.request().url()).origin === base ? route.continue() : route.abort(),
    );
    const button = (name) => page.getByRole("button", { name, exact: true });
    const submit = async (label) => {
      await page.getByRole("dialog").getByRole("button", { name: label, exact: true }).click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
    };
    const nav = async (index) => {
      await page.locator(".it-nav nav button").nth(index).click();
      await page.locator("main h1").waitFor();
      console.log(await page.locator("main h1").innerText());
    };
    await page.goto(base + "/#sign-in");
    await page.locator("#login-username").fill("alex.nguyen");
    await page.locator("#login-password").fill("Pass@123");
    await page
      .locator("form")
      .filter({ has: page.locator("#login-password") })
      .locator('[type="submit"]')
      .click();
    await page.locator(".it-body h1").waitFor();
    await nav(1);
    await nav(2);
    await button("Sync from HRM").click();
    const code = "qa" + Date.now();
    await page
      .locator("dialog[open] textarea")
      .fill(
        JSON.stringify([
          {
            employee_id: code,
            username: code,
            full_name: code,
            email: code + "@example.test",
            department: "IT",
            job_title: "Technician",
          },
        ]),
      );
    await submit("Sync from HRM");
    await page.getByPlaceholder("Search name or email").fill(code);
    await button(code).click();
    await button("Manage access").click();
    await page.locator("dialog[open] select").first().selectOption("physician");
    await submit("Manage access");
    await page.locator("tbody").getByText("Stroke physician").waitFor();
    await nav(3);
    await button("Import version").click();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    await nav(4);
    if (await page.locator("vite-error-overlay").count())
      throw Error((await page.locator("vite-error-overlay").innerText()).slice(0, 300));
    await button("Back up now").click();
    await submit("Back up now");
    await button("Verify integrity").click();
    await submit("Verify integrity");
    await page.locator(".it-side").getByText("Verified").first().waitFor();
    await nav(5);
    await page.getByPlaceholder("Search user or study").fill("alex.nguyen");
    await page.locator("tbody tr").first().waitFor();
    await nav(6);
    await button("Plan task").click();
    await page.locator("dialog[open] input[name=name]").fill(code);
    await submit("Plan task");
    await page.locator(".it-week").getByText(code).click();
    await button("Cancel task").click();
    await submit("Cancel task");
    await page.locator(".it-week").getByText(code).waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    console.log("IT workflows passed");
  } finally {
    await browser.close();
  }
})();
