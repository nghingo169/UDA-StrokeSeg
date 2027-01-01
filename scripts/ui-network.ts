import fs from "node:fs";

export function isLoopback(raw: string) {
  try {
    const url = new URL(raw);
    return ["http:", "https:", "ws:", "wss:"].includes(url.protocol) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

// Never log credentials, clinical paths, query parameters, headers or bodies.
export function networkGuard(report) {
  const seen = new WeakSet();
  function check(request, kind) {
    const raw = request.url();
    if (/^(data|blob|about):/i.test(raw) || /^file:\/\/\//i.test(raw)) return true;
    const allowed = isLoopback(raw);
    if (!seen.has(request)) {
      seen.add(request);
      let origin = "invalid";
      try { origin = new URL(raw).origin; } catch { /* fail closed */ }
      report({ kind, origin, allowed });
    }
    return allowed;
  }
  return {
    observe: (request) => check(request, request.resourceType()),
    route: (route) => check(route.request(), route.request().resourceType())
      ? route.fallback()
      : route.abort("blockedbyclient"),
    socket: (socket) => {
      // Local sockets are fixtures. Never connect them to a real server.
      if (!check(socket, "websocket")) return socket.close({ code: 1008 });
    },
  };
}

// Page routes take precedence over context routes. Register this last on
// pages with mocks, so an external /api or main.tsx never reaches a handler.
const guards = new WeakMap();
export async function protectMocks(page) {
  const guard = guards.get(page);
  if (!guard) throw Error("Missing UI network guard");
  await page.route("**/*", guard.route);
}

export function guardBrowser(browser) {
  fs.mkdirSync("artifacts/ui/network", { recursive: true });
  const log = "artifacts/ui/network/" + process.pid + "-" + Date.now() + ".jsonl";
  const guard = networkGuard((event) => {
    if (!event.allowed) {
      process.exitCode = 1;
      console.error("UI blocked outbound request", event.kind, event.origin);
    }
    fs.appendFileSync(log, JSON.stringify(event) + "\n");
  });
  return {
    async newPage(options = {}) {
      const page = await browser.newPage({ ...options, serviceWorkers: "block" });
      const context = page.context();
      guards.set(page, guard);
      context.on("request", guard.observe);
      await context.route("**/*", guard.route);
      await context.routeWebSocket("**/*", guard.socket);
      return page;
    },
    isConnected: () => browser.isConnected(),
    close: () => browser.close(),
  };
}
