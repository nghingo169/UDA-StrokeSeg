import { setTimeout as delay } from "node:timers/promises";

// A Uvicorn reloader may own the port before the application serves HTTP.
// Probe the public discovery route without touching sessions or the database.
const url = "http://127.0.0.1:8000/";
const deadline = performance.now() + 60_000;
console.log("Waiting for the local API before starting Vite…");
let reason = "no response";
while (true) {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(1000),
      redirect: "error",
    });
    if (response.ok) {
      const info = await response.json();
      if (info.health === "/api/v1/operations/health") break;
      reason = "unexpected API on port 8000";
    } else {
      reason = `HTTP ${response.status}`;
      await response.body?.cancel();
    }
  } catch (error) {
    reason = error.cause?.code ?? error.message;
  }
  if (performance.now() >= deadline) {
    throw new Error(`Local API did not become ready at ${url} (${reason}). Check the [api] logs.`);
  }
  await delay(200);
}
