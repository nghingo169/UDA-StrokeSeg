import { expect, test } from "@playwright/test";
import { api, auth } from "./session";

test("Only IT can access the admin overview", async ({ request }) => {
  const url = api + "/admin/overview";
  expect((await request.get(url)).status()).toBe(401);
  for (const user of ["lena.morgan", "maya.harris", "thomas.nguyen", "alex.nguyen"]) {
    const response = await request.get(url, { headers: await auth(request, user) });
    expect(response.status()).toBe(user === "alex.nguyen" ? 200 : 403);
  }
});
