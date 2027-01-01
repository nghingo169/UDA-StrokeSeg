import assert from "node:assert/strict";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { measureMask, measureMaskSlice, voxelVolumeMl } from "../../apps/web/src/services/maskMeasurements.ts";
import { missingMriModalities } from "../../apps/web/src/services/mriModalities.ts";
import { readMaskSnapshot } from "../../apps/web/src/services/maskSnapshot.ts";

test("MRI availability requires DWI, ADC and FLAIR with nonblank URLs", () => {
  assert.deepEqual(missingMriModalities({ dwi: "/dwi", adc: " " }), ["adc", "flair"]);
  assert.deepEqual(missingMriModalities({ dwi: "/dwi", adc: "/adc", flair: "/flair" }), []);
});

test("only native NIfTI snapshots reverse rows within each DWI slice", async () => {
  const reference = {dimensions:[2,2,2],spacing:[1,1,1],grid:null};
  const raw = Uint8Array.of(1,0,0,0, 0,0,0,1);
  const snapshot = {dimensions:reference.dimensions,voxel_spacing_mm:reference.spacing,
    dwi_grid:null,gzip_base64:gzipSync(raw).toString("base64")};
  assert.deepEqual(await readMaskSnapshot(snapshot, reference),raw);
  assert.deepEqual(await readMaskSnapshot({...snapshot,row_order:"display"},reference),raw);
  assert.deepEqual(await readMaskSnapshot({...snapshot,row_order:"nifti"},reference),Uint8Array.of(0,0,1,0, 0,1,0,0));
});

test("snapshots preserve an empty mask and reject incompatible or nonbinary data", async () => {
  const reference = {
    dimensions: [2, 1, 1], spacing: [1, 1, 1],
    grid: { series_id: "dwi", storage_object_id: "object", file_hash: "hash",
      affine: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
  };
  const payload = {
    dimensions: reference.dimensions, voxel_spacing_mm: reference.spacing,
    dwi_grid: reference.grid, gzip_base64: gzipSync(Buffer.from([0, 0])).toString("base64"),
  };
  assert.deepEqual(await readMaskSnapshot(payload, reference), Uint8Array.of(0, 0));
  assert.deepEqual(await readMaskSnapshot({ ...payload, dwi_grid: null }, reference), Uint8Array.of(0, 0));
  await assert.rejects(readMaskSnapshot({ ...payload, dimensions: [2] }, reference), /current DWI grid/);
  await assert.rejects(readMaskSnapshot({ ...payload, dwi_grid: { ...payload.dwi_grid, file_hash: "changed" } }, reference), /current DWI grid/);
  await assert.rejects(readMaskSnapshot({ ...payload, gzip_base64: gzipSync(Buffer.from([0, 2])).toString("base64") }, reference), /invalid or incomplete/);
});

test("mask measurements count face-connected clusters and use the DWI affine", () => {
  const voxelMl = voxelVolumeMl([2, 2, 0, 0, 0, 3, 0, 0, 0, 0, 4, 0, 0, 0, 0, 1]);
  assert.equal(voxelMl, 0.024);
  const mask = Uint8Array.of(1, 0, 0, 1, 1, 0, 0, 0);
  assert.deepEqual(measureMask(mask, 2, 2, 2, voxelMl), {
    volumeMl: 0.072, clusters: 2, foregroundVoxels: 3,
  });
  assert.equal(measureMaskSlice(mask, 1, 4, voxelMl), 0.024);
  assert.deepEqual(measureMask(new Uint8Array(8), 2, 2, 2, voxelMl), {
    volumeMl: 0, clusters: 0, foregroundVoxels: 0,
  });
});
