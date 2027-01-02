import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const source = readFileSync(new URL("../../apps/web/src/services/workspaceApi.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source.replace("import.meta.env.VITE_API_BASE_URL", '""'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const apiModule = "data:text/javascript;base64," + Buffer.from(outputText).toString("base64");
const invalidToken = () => Response.json({ detail: "Invalid token" }, { status: 401 });
const signedIn = () => Response.json({ access_token: "test-token", role: "radiologist" });

test("rejected consultation token stops subsequent polling until sign-in", async (t) => {
  const api = await import(apiModule + "#polling");
  const onRejected = t.mock.fn();
  api.subscribeToSessionRejection(onRejected);
  let requests = 0;
  const fetch = t.mock.method(globalThis, "fetch", async (path, { headers }) => {
    if (path === "/api/v1/auth/login") return signedIn();
    assert.equal(path, "/api/v1/consultation?summary=true");
    assert.equal(headers.get("Authorization"), "Bearer test-token");
    return ++requests === 1 ? invalidToken() : Response.json([]);
  });

  await api.loginApi("user", "password");
  await assert.rejects(api.listConsultation(), /Invalid token/);
  assert.equal(api.getAccessToken(), null);
  assert.equal(onRejected.mock.callCount(), 1);
  await assert.rejects(api.listConsultation(), /Sign in/);
  assert.equal(fetch.mock.callCount(), 2);

  await api.loginApi("user", "password");
  assert.deepEqual(await api.listConsultation(), []);
});

test("late unauthorized response leaves a newer sign-in active", async (t) => {
  const api = await import(apiModule + "#stale-response");
  const onRejected = t.mock.fn();
  api.subscribeToSessionRejection(onRejected);
  let rejectOldRequest;
  const oldResponse = new Promise((resolve) => { rejectOldRequest = resolve; });
  t.mock.method(globalThis, "fetch", async (path) => (
    path === "/api/v1/auth/login" ? signedIn() : oldResponse
  ));

  await api.loginApi("user", "password");
  const oldRequest = api.listConsultation();
  api.logoutApi();
  await api.loginApi("user", "password");
  rejectOldRequest(invalidToken());
  await assert.rejects(oldRequest, /Invalid token/);
  assert.equal(api.getAccessToken(), "test-token");
  assert.equal(onRejected.mock.callCount(), 0);
});

test("login profile avoids a redundant current-user prefetch", async (t) => {
  const api = await import(apiModule + "#login-profile");
  const profile = {
    id: "user-1",
    username: "reader",
    display_name: "Reader",
    employee_id: "R1",
    role: "radiologist",
    initials: "R",
    email: null,
    department: null,
  };
  const requested = [];
  const previousWindow = globalThis.window;
  globalThis.window = { setTimeout: () => 0 };
  t.after(() => {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });
  t.mock.method(globalThis, "fetch", async (path) => {
    requested.push(path);
    if (path === "/api/v1/auth/login") {
      return Response.json({ access_token: "test-token", role: "radiologist", user: profile });
    }
    return Response.json({});
  });

  const login = await api.loginApi("reader", "password");
  api.preloadWorkspace(login.role, Boolean(login.user));
  await new Promise((resolve) => setImmediate(resolve));

  assert.deepEqual(login.user, profile);
  assert.equal(requested.includes("/api/v1/auth/me"), false);
});

test("page persistence does not invalidate in-flight clinical reads", async (t) => {
  const api = await import(apiModule + "#navigation");
  let complete;
  let reads = 0;
  const pending = new Promise(resolve => { complete = resolve; });
  t.mock.method(globalThis, "fetch", async (path) => {
    if (path === "/api/v1/auth/login") return signedIn();
    if (path === "/api/v1/auth/location") return new Response(null, { status: 204 });
    reads++;
    return pending;
  });
  await api.loginApi("user", "password");
  const a = api.listConsultation();
  api.savePage("Consultation");
  await new Promise(resolve => setImmediate(resolve));
  const b = api.listConsultation();
  assert.equal(reads, 1);
  complete(Response.json([]));
  await Promise.all([a, b]);
});

test("consume lobby once and isolate room handoff on re-login", async (t) => {
  const api = await import(apiModule + "#handoff");
  const previous = globalThis.window;
  globalThis.window = { setTimeout };
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  let reads = 0;
  t.mock.method(globalThis, "fetch", async (path) => {
    if (path === "/api/v1/auth/login") return signedIn();
    if (path === "/api/v1/auth/logout") return new Response(null, { status: 204 });
    return Response.json({ id: "a", revision: ++reads });
  });
  await api.loginApi("user", "password");
  const signal = new AbortController().signal;
  api.prepareRoom("a", { id: "a", revision: 0 });
  assert.equal((await api.openConsultation("a", signal)).revision, 0);
  assert.equal((await api.openConsultation("a", signal)).revision, 1);
  api.prepareRoom("a", { id: "a", revision: 0 });
  api.logoutApi();
  await api.loginApi("other", "password");
  assert.equal((await api.openConsultation("a", signal)).revision, 2);
});
