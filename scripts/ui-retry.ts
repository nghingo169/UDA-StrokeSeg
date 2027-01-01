import { run } from "./app.ts";
import { out, record, read, save } from "./common.ts";
import { compare } from "./ui-parity.ts";
import { baseline } from "./baseline.ts";
import fs from "node:fs";
const rows = read(out + "/check.json");
const pending = new Set();
for (const r of rows) {
  const name = r.route + "/" + r.viewport + "-" + r.state;
  if (
    !r.shot ||
    !fs.existsSync(r.shot) ||
    read(r.report).issues.some((i) => i.rule === "capture")
  )
    pending.add(name);
}
console.log("Retrying", Array.from(pending));
if (pending.size) await run("retry", pending);
const results = rows.map((r) => {
  const data = read(r.report);
  const shot = r.report.replace(/\.json$/, ".png");
  return record(
    r.route,
    r.viewport,
    r.state,
    data,
    fs.existsSync(shot) && !data.issues.some((i) => i.rule === "capture")
      ? shot
      : null,
  );
});
save(out + "/check.json", results);
baseline(results, compare(results), read(out + "/lint.json"));
console.log(
  results.length,
  results.filter((r) => !r.shot).map((r) => r.report),
);
if (results.some((r) => r.errors)) process.exitCode = 1;
