import { defineConfig } from "@playwright/test";

const origin = process.env.UDA_E2E_WEB_ORIGIN;
const api = process.env.UDA_API_BASE;
if (process.env.UDA_ISOLATED_TEST_DB !== "1" || !process.env.UDA_DEMO_PASSWORD ||
    !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin ?? "") ||
    !/^http:\/\/127\.0\.0\.1:\d+\/api\/v1$/.test(api ?? "")) {
  throw new Error("Use the disposable loopback database and test runner.");
}

export default defineConfig({
  testDir: ".",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: { baseURL: origin, channel: "chrome", viewport: { width: 1440, height: 900 } },
});
