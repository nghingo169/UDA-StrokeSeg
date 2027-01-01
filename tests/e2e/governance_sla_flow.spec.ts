import { expect, test } from "@playwright/test";
import { api, auth } from "./session";

test("HoD validates and activates escalation threshold and rejects stale policy", async ({request}) => {
  const headers = await auth(request, "thomas.nguyen");
  const url = api + "/governance/policies";
  const data = { method: "Round robin", minutes: 10, routine: false, revision: 0 };
  expect((await request.post(url + "/validate", { headers, data: {...data, minutes: 10000} })).status()).toBe(422);
  expect((await request.post(url + "/validate", { headers, data })).ok()).toBeTruthy();
  for (const status of [200, 409]) {
    expect((await request.post(url + "/activate", { headers, data })).status()).toBe(status);
  }
  const result = await request.get(url, { headers });
  expect((await result.json()).policy).toMatchObject({ minutes: 10, revision: 1 });
});
