import { expect, test } from "@playwright/test";
import { api, auth } from "./session";

test("Treatment plan survives physician sign-in and rejects a reader write", async ({ request }) => {
  const id = "AIS-240913-063";
  const url = api + "/feedback/" + id + "/treatment";
  const data = { treatment: "Synthetic plan", note: "QA assessment" };
  const headers = await auth(request, "maya.harris");
  expect((await request.post(url, { headers, data })).status()).toBe(200);
  const denied = await request.post(url, {
    headers: await auth(request, "lena.morgan"), data: { ...data, treatment: "Overwrite" },
  });
  expect(denied.status()).toBe(403);
  const list = await request.get(api + "/studies/signed", { headers: await auth(request, "maya.harris") });
  expect((await list.json()).find((row: {id:string}) => row.id === id).plan.treatment).toBe(data.treatment);
});
