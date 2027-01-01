import { expect, test } from "@playwright/test";
import { gzipSync } from "node:zlib";
import { api, auth } from "./session";

test("Reader saves a native mask and a stale tab cannot overwrite it", async ({ request }) => {
  const headers = await auth(request, "lena.morgan");
  const url = api + "/masks/AIS-240913-084";
  const current = await request.get(url, { headers });
  expect(current.status()).toBe(200);
  const data = {
    expected_parent_mask_id: (await current.json()).mask_id, expected_parent_version_no: 1,
    tool: "Brush", revision_reason: "Synthetic boundary", dimensions: [2,2,1],
    voxel_spacing_mm: [2,3,4], gzip_base64: gzipSync(Buffer.from([1,0,0,0])).toString("base64"),
    dwi_grid: {series_id: process.env.QA_SERIES, storage_object_id: process.env.QA_STORAGE,
      file_hash: "a".repeat(64), affine: [2,0,0,0,0,3,0,0,0,0,4,0,0,0,0,1]},
  };
  const saved = await request.post(url + "/revisions", { headers, data });
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toMatchObject({version_no: 2, parent_mask_id: data.expected_parent_mask_id});
  expect((await request.post(url + "/revisions", { headers, data })).status()).toBe(409);
  const latest = await request.get(url, { headers });
  expect((await latest.json()).volume_ml).toBeCloseTo(0.024, 6);
});
