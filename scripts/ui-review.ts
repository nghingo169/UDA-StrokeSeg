import { createHash } from "node:crypto";
import fs from "node:fs";
import { launch, save, out, read } from "./common.ts";
import { states } from "../ui-audit.config.ts";
import { baselinePath, desktop, scopedBaseline, viewports } from "./ui-scope.ts";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
export async function sheets(rows) {
  const round = new Date().toISOString();
  const manifest = rows
    .filter((r) => r.shot)
    .map(({ route, viewport, state, shot: path }) => ({
      route,
      viewport,
      state,
      path,
      round,
      hash: hash(fs.readFileSync(path)),
    }));
  if (!manifest.length) throw Error("No captures");
  const b = await launch();
  try {
    const page = await b.newPage();
    for (const route of new Set(manifest.map((m) => m.route))) {
      const group = manifest.filter((m) => m.route === route);
      const images = group.map((m) => ({
        ...m,
        src:
          "data:image/png;base64," + fs.readFileSync(m.path).toString("base64"),
      }));
      const data = await page.evaluate(
        async ({ images, states, widths }) => {
          const canvas = document.createElement("canvas"),
            c = canvas.getContext("2d");
          const lines = states.filter((s) => images.some((m) => m.state === s));
          canvas.width = widths.length * 360;
          canvas.height = lines.length * 266;
          c.fillStyle = "#0e0f11";
          c.fillRect(0, 0, canvas.width, canvas.height);
          c.font = "13px sans-serif";
          c.fillStyle = "#f2f4f1";
          c.imageSmoothingQuality = "high";
          for (const m of images) {
            const img = new Image();
            img.src = m.src;
            await img.decode();
            const x = widths.indexOf(m.viewport) * 360,
              y = lines.indexOf(m.state) * 266;
            c.fillText(
              m.route + " · " + m.viewport + " · " + m.state,
              x + 6,
              y + 18,
              348,
            );
            const scale = Math.min(352 / img.width, 232 / img.height);
            c.drawImage(
              img,
              x + (360 - img.width * scale) / 2,
              y + 26,
              img.width * scale,
              img.height * scale,
            );
          }
          return canvas.toDataURL().split(",")[1];
        },
        { images, states, widths: viewports.map((v) => v.join("x")) },
      );
      save(out + "/contact/" + route + ".png", Buffer.from(data, "base64"));
    }
  } finally {
    await b.close();
  }
  save(out + "/manifest.json", manifest);
  if (manifest.length !== rows.length) process.exitCode = 1;
  return manifest;
}
export function reviewStatus(manifest = read(out + "/manifest.json")) {
  const round =
    process.argv.find((x) => x.startsWith("--round="))?.slice(8) ??
    manifest[0]?.round ??
    "step2";
  const log = fs.readFileSync("docs/ui-review-log.md", "utf8").split(/\r?\n/);
  const reviewed = new Map();
  for (const row of log) {
    const [, date, path, digest, note, resolution, session] = row
      .split("|")
      .map((s) => s.trim());
    if (
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      !note ||
      !/^resolution: (full|thumb)$/.test(resolution) ||
      !session ||
      !/^[a-f0-9]{64}$/.test(digest) ||
      /^(pending|not reviewed|todo|looks fine|no defect found)[.!]?$/i.test(
        note,
      )
    )
      continue;
    const previous = reviewed.get(path);
    if (
      previous?.digest === digest &&
      previous.session === round &&
      (session !== round || previous.resolution === "full")
    )
      continue;
    reviewed.set(path, { digest, resolution: resolution.slice(12), session });
  }
  const result = {};
  const pending = [];
  const paths = new Set();
  for (const m of manifest) {
    if (
      paths.has(m.path) ||
      m.path !== out + "/" + m.route + "/" + m.viewport + "-" + m.state + ".png"
    )
      throw Error("Duplicate or inconsistent manifest path: " + m.path);
    paths.add(m.path);
    const r = (result[m.route] ??= {
      total: 0,
      full: 0,
      thumb: 0,
      inherited: 0,
      unreviewed: 0,
    });
    r.total++;
    const actual = fs.existsSync(m.path) ? hash(fs.readFileSync(m.path)) : null;
    // A prior full-run review applies only to the identical route, state,
    // viewport and PNG digest. Desktop reviews never affect the full run.
    const prior = desktop ? reviewed.get(m.path.replace(out + "/", "artifacts/ui/")) : null;
    const local = reviewed.get(m.path);
    const entry = local?.digest === m.hash ? local : prior?.digest === m.hash ? prior : local;
    const logged = entry?.digest ?? null;
    if (actual && actual === m.hash && logged === m.hash)
      r[entry.session === round ? entry.resolution : "inherited"]++;
    else {
      r.unreviewed++;
      pending.push({
        ...m,
        actual,
        logged,
        reason: !actual
          ? "missing PNG"
          : actual !== m.hash
            ? "PNG differs from manifest"
            : logged
              ? "review hash differs"
              : "missing review",
      });
    }
  }
  const expected = Object.keys(scopedBaseline(read(baselinePath)).routes);
  const keys = new Set(
    manifest.map((m) => [m.route, m.viewport, m.state].join("|")),
  );
  const missing = expected.filter((key) => !keys.has(key));
  save(out + "/unreviewed.json", { missing, pending });
  if (missing.length || pending.length) {
    process.exitCode = 1;
    console.error(
      "Missing keys",
      missing.length,
      "Pending reviews",
      pending.length,
      "See " + out + "/unreviewed.json",
    );
  }
  console.table(result);
  const totals = { round };
  for (const field of ["total", "full", "thumb", "inherited", "unreviewed"])
    totals[field] = Object.values(result).reduce((s, r) => s + r[field], 0);
  console.log(totals);
  save(out + "/review-totals.json", totals);
  save(out + "/review-status.json", result);
  return result;
}
if (process.argv[1]?.endsWith("ui-review.ts")) reviewStatus();
