import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { isLoopback, networkGuard, protectMocks } from "./ui-network.ts";

// Check inherited settings before importing common.ts or setting child defaults.
if (process.platform === "win32" || process.env.CI) {
  const missing = ["POWERSHELL_TELEMETRY_OPTOUT", "DO_NOT_TRACK"]
    .filter(name => process.env[name] !== "1");
  if (missing.length) {
    throw Error("Set " + missing.map(name => name + "=1").join(" and ") +
      " in the parent before starting PowerShell or the CI runner.");
  }
}

// Negative cases use doubles only. Never send a probe to a remote host.
for (const url of ["http://localhost:1234", "http://127.0.0.1", "ws://[::1]"])
  assert.ok(isLoopback(url));
for (const url of ["https://localhost.invalid", "https://localhost@remote.invalid",
  "wss://remote.invalid", "http://192.0.2.1", "invalid"])
  assert.equal(isLoopback(url), false);
const events = [];
const guard = networkGuard((event) => events.push(event));
const fake = { url: () => "https://remote.invalid/api/private", resourceType: () => "fetch" };
guard.observe(fake);
assert.equal(await guard.route({
  request: () => fake,
  abort: (reason) => reason,
  fallback: () => assert.fail("Unexpected external fallback"),
}), "blockedbyclient");
assert.equal(await guard.socket({
  url: () => "wss://remote.invalid/ws",
  close: ({ code }) => code,
}), 1008);
assert.deepEqual(events.map((e) => e.allowed), [false, false]);
assert.ok(!JSON.stringify(events).includes("private"));

const { launch } = await import("./common.ts");
const server = createServer((req, res) => {
  res.setHeader("Content-Type", "text/html");
  res.end("<title>Local UI preflight</title>");
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.route("**/fixture", (route) => route.fulfill({ json: { local: true } }));
    await protectMocks(page);
    await page.goto("http://127.0.0.1:" + server.address().port);
    assert.equal(await page.title(), "Local UI preflight");
    assert.deepEqual(await page.evaluate(async () => (await fetch("/fixture")).json()),
      { local: true });
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
assert.ok(!process.exitCode, "Outbound request during UI preflight");
console.log("PASS local UI preflight");
