// @vitest-environment node

import { expect, it } from "vitest";

import { hasSeenCookieNotice } from "./cookie-notice.server";

import { action } from "~/routes/api.cookie-notice";

const visit = (cookie?: string) =>
  new Request("http://localhost/", {
    headers: cookie ? { Cookie: cookie } : undefined,
  });

it("isn't shown again in a browser that acknowledged it", async () => {
  expect(await hasSeenCookieNotice(visit())).toBe(false);

  const response = await action({
    request: new Request("http://localhost/api/cookie-notice", {
      method: "POST",
    }),
  } as Parameters<typeof action>[0]);
  const cookie = response.headers.get("Set-Cookie")!;

  expect(cookie).toMatch(/HttpOnly/);
  expect(cookie).toMatch(/SameSite=Lax/);
  expect(await hasSeenCookieNotice(visit(cookie.split(";")[0]))).toBe(true);
});
