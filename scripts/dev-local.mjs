import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { networkInterfaces } from "node:os";
import { concurrently } from "concurrently";

// Chromium on Windows may offer only adapter addresses, even for localhost.
// Prefer the default route over virtual adapters. Never advertise a public IP.
function localMediaAddress() {
  const addresses = Object.values(networkInterfaces()).flat().filter(
    (ip) => ip?.family === "IPv4" && !ip.internal &&
      /^(?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/.test(ip.address),
  ).map((ip) => ip.address);
  if (process.platform === "win32" && addresses.length > 1) {
    try {
      const routes = execFileSync("route.exe", ["print", "-4"], {
        encoding: "utf8", windowsHide: true, timeout: 3000,
      });
      const preferred = routes.split(/\r?\n/).map((line) => line.trim().split(/\s+/))
        .filter(([dest, mask, , ip]) => dest === "0.0.0.0" && mask === "0.0.0.0" && addresses.includes(ip))
        .sort((a, b) => Number(a[4]) - Number(b[4]))[0];
      if (preferred) return preferred[3];
    } catch {
      console.warn("Could not read the IPv4 routing table. Using the first private adapter.");
    }
  }
  return addresses[0] ?? "127.0.0.1";
}

// Windows Uvicorn reloaders can share a listening port. A stale API would
// issue tokens for a different LiveKit key, even after a successful restart.
if (process.platform === "win32") {
  const sockets = execFileSync("netstat.exe", ["-ano", "-p", "tcp"], {
    encoding: "utf8", windowsHide: true, timeout: 5000,
  });
  const owners = sockets.split(/\r?\n/).map(line => line.trim().split(/\s+/))
    .filter(([proto, local, peer]) => proto === "TCP" &&
      /^(127\.0\.0\.1|0\.0\.0\.0|\[::\]):8000$/.test(local) &&
      (peer === "0.0.0.0:0" || peer === "[::]:0"))
    .map(fields => fields.at(-1));
  if (owners.length) {
    console.error(`[dev] API port 8000 is already in use (PID ${[...new Set(owners)].join(", ")}). Stop the previous API before restarting.`);
    process.exit(1);
  }
}

const mediaIP = localMediaAddress();
console.log(`[dev] LiveKit signaling 127.0.0.1:7880, media UDP ${mediaIP}:7882`);

// The API and local LiveKit process need the same key for this run only.
// Keep it out of command lines, Vite's environment, and the working tree.
const key = "local_" + randomBytes(8).toString("hex");
const secret = randomBytes(32).toString("hex");
// Even an empty LIVEKIT_KEYS overrides the keys in LIVEKIT_CONFIG on 1.14.
delete process.env.LIVEKIT_KEYS;
const { result } = concurrently([
  { name: "web", command: "node scripts/wait-for-api.mjs && npm run dev:web" },
  {
    name: "api",
    command: "npm run dev:api",
    env: {
      UDA_LOCAL_LIVEKIT_URL: "ws://127.0.0.1:7880",
      UDA_LOCAL_LIVEKIT_API_KEY: key,
      UDA_LOCAL_LIVEKIT_API_SECRET: secret,
    },
  },
  {
    name: "livekit",
    command: `livekit-server --bind 127.0.0.1 --node-ip ${mediaIP}`,
    env: {
      // Use one explicit configuration, without dev credentials or inherited keys.
      LIVEKIT_CONFIG: JSON.stringify({
        port: 7880,
        // --bind scopes HTTP only. Restrict UDP to the advertised /32.
        // LiveKit 1.14's ICE/TCP listener binds all interfaces.
        rtc: {
          enable_loopback_candidate: mediaIP === "127.0.0.1",
          ips: { includes: [`${mediaIP}/32`] },
          udp_port: 7882,
          tcp_port: 0,
          allow_tcp_fallback: false,
          use_ice_lite: true,
        },
        keys: { [key]: secret },
      }),
    },
  },
  { name: "worker", command: "npm run dev:worker" },
], { killOthersOn: ["failure", "success"] });

try {
  await result;
} catch {
  process.exitCode = 1;
}
