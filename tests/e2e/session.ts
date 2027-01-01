import { expect, type APIRequestContext } from "@playwright/test";

export const api = process.env.UDA_API_BASE!;
export async function auth(request: APIRequestContext, username: string) {
  const response = await request.post(api + "/auth/login", {
    data: { username, password: process.env.UDA_DEMO_PASSWORD },
  });
  expect(response.status()).toBe(200);
  return { Authorization: "Bearer " + (await response.json()).access_token };
}
