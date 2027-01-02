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

test("Home preloads only the data consumed by each role", async (t) => {
  const previous = globalThis.window;
  globalThis.window = { location: { hostname: "localhost" }, setTimeout: () => 0 };
  t.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous; });
  const clinical = ["consultation?summary=true", "studies", "studies/signed"];
  let role;
  const calls = [];
  t.mock.method(globalThis, "fetch", async path => {
    if (path.endsWith("/auth/login")) return Response.json({ access_token: "test-token", role });
    calls.push(path.slice("/api/v1/".length));
    return Response.json([]);
  });
  for (const [name, expected] of Object.entries({
    it: ["admin/overview"],
    hod: ["governance/overview?time_range=all", "consultation?summary=true"],
    radiologist: clinical, physician: clinical,
  })) {
    role = name;
    const api = await import(apiModule + "#preload-" + role);
    await api.loginApi("user", "password");
    api.preloadWorkspace(role, true);
    await Promise.all(expected.map(path => api.request(path)));
    assert.deepEqual(calls.splice(0), expected);
  }
});

test("resume consumes the verified profile once and skips unused worklists", async (t) => {
  const saved = { window: globalThis.window, sessionStorage: globalThis.sessionStorage };
  globalThis.window = { location: { hostname: "localhost" }, setTimeout: () => 0 };
  globalThis.sessionStorage = { getItem: key => key === "uda-last-activity" ? String(Date.now()) : "sid" };
  t.after(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  });
  const api = await import(apiModule + "#resume-page");
  const calls = [];
  const user = { username: "doctor", role: "physician" };
  t.mock.method(globalThis, "fetch", async path => {
    calls.push(path);
    if (path.endsWith("/auth/resume")) return Response.json({
      user, role: user.role, access_token: "test-token", page: "My schedule",
    });
    return Response.json(path.endsWith("/auth/me") ? user : []);
  });
  api.preloadWorkspace(await api.resumeWorkspace());
  assert.deepEqual(await api.fetchCurrentUser(), user);
  assert.deepEqual(calls, ["/api/v1/auth/resume", "/api/v1/consultation?summary=true"]);
  await api.fetchCurrentUser();
  assert.equal(calls.at(-1), "/api/v1/auth/me");
});

test("one interrupted admission recovers without retrying HTTP errors", async t => {
  const api = await import(apiModule + "#admission");
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async (path) => {
    if (path.endsWith("/login")) return signedIn();
    if (++attempts === 1) throw new TypeError("Load failed");
    if (attempts === 2) return Response.json({ session: { id: "room" }, livekit: null });
    return Response.json({ detail: "Meeting ended" }, { status: 409 });
  });
  await api.loginApi("reader", "password");
  assert.equal((await api.joinConsultation("room")).session.id, "room");
  await assert.rejects(api.joinConsultation("room"), /Meeting ended/);
  assert.equal(attempts, 3);
});

test("leaving or changing session cancels admission recovery", async t => {
  const api = await import(apiModule + "#cancel-join");
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async path => {
    if (path.endsWith("/login")) return signedIn();
    attempts++;
    throw new TypeError("Load failed");
  });
  await api.loginApi("reader", "password");
  const controller = new AbortController();
  const first = api.joinConsultation("room", controller.signal);
  controller.abort();
  await assert.rejects(first);
  const second = api.joinConsultation("room");
  await api.loginApi("another", "password");
  await assert.rejects(second);
  assert.equal(attempts, 2);
});

test("missing Join responses are reconciled against the signed-in member in a fresh room read", async t => {
  const api = await import(apiModule + "#check-admission");
  const calls = [];
  let session = { id: "room", status: "LIVE", members: [{ user_id: "me", presence: "IN_ROOM" }] };
  t.mock.method(globalThis, "fetch", async (path, options) => {
    if (path.endsWith("/login")) return signedIn();
    calls.push([options.method ?? "GET", path, options.cache]);
    if (path.endsWith("/join")) throw new TypeError("Load failed");
    return Response.json(session);
  });
  await api.loginApi("reader", "password");
  const joined = await api.joinConsultation("room", undefined, "me");
  assert.deepEqual(joined.session, session);
  assert.equal(joined.livekit, null);
  assert.deepEqual(calls.map(c => c[0]), ["POST", "POST", "GET"]);
  assert.deepEqual(calls.at(-1), ["GET", "/api/v1/consultation/room", "no-store"]);
  session.members = [{ user_id: "other", presence: "IN_ROOM" }, { user_id: "me", presence: "LEFT" }];
  await assert.rejects(api.joinConsultation("room", undefined, "me"), api.JoinUnconfirmed);
  session.members[1].presence = "IN_ROOM";
  session.status = "COMPLETED";
  await assert.rejects(api.joinConsultation("room", undefined, "me"), api.JoinUnconfirmed);
});

test("a valid Join response returns immediately, a denial never falls through to presence", async t => {
  const api = await import(apiModule + "#confirmed-admission");
  let requests = 0;
  t.mock.method(globalThis, "fetch", async path => {
    if (path.endsWith("/login")) return signedIn();
    if (++requests === 1) return Response.json({ session: { id: "r" }, livekit: { token: "media" } });
    return Response.json({ detail: "Invitation revoked" }, { status: 403 });
  });
  await api.loginApi("reader", "password");
  assert.equal((await api.joinConsultation("r", undefined, "me")).livekit.token, "media");
  assert.equal(requests, 1);
  await assert.rejects(api.joinConsultation("r", undefined, "me"), /Invitation revoked/);
  assert.equal(requests, 2);
});
