// From the repository root: node --experimental-strip-types notes/report/scripts/benchmark-mask.mjs
import { measureMask } from "../../../apps/web/src/services/maskMeasurements.ts";
import { cpus, platform, arch } from "node:os";
import { performance } from "node:perf_hooks";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const fixtures = [];
for (const side of [128, 256]) {
  const depth = 64;
  for (const blocks of [0, 1, 2]) {
    const mask = new Uint8Array(side * side * depth);
    for (const origin of [10, 40].slice(0, blocks)) {
      for (let z = origin; z < origin + 10; z++)
        for (let y = origin; y < origin + 10; y++) {
          const start = (z * side + y) * side + origin;
          mask.fill(1, start, start + 10);
        }
    }
    fixtures.push({side, depth, blocks, mask, ms: []});
  }
}
for (let round = -10; round < 100; round++) {
  for (let j = 0; j < fixtures.length; j++) {
    const f = fixtures[(round + 10 + j) % fixtures.length];
    const start = performance.now();
    const result = measureMask(f.mask, f.side, f.side, f.depth, 0.001);
    const elapsed = performance.now() - start;
    assert.deepEqual(result, {foregroundVoxels: 1000*f.blocks, volumeMl: f.blocks, clusters: f.blocks});
    if (round >= 0) f.ms.push(+elapsed.toFixed(6));
  }
}
const source = readFileSync(new URL("../../../apps/web/src/services/maskMeasurements.ts", import.meta.url));
const results = fixtures.map(({mask, ...record}) => {
  const sorted = [...record.ms].sort((a,b) => a-b);
  return {...record, median: (sorted[49]+sorted[50])/2, p95: sorted[94]};
});
console.log(JSON.stringify({node:process.version, platform:platform(), arch:arch(), cpu:cpus()[0].model,
  sha256:createHash("sha256").update(source).digest("hex"), warmup:10, iterations:100, results}, null, 2));
