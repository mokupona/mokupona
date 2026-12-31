import type { Route } from "./+types/api.cookie-notice";

import { cookieNoticeSeenCookie } from "~/features/cookies/cookie-notice.server";

/** Where the cookie notice's "got it" button is remembered. */
export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": await cookieNoticeSeenCookie() },
  });
}

export function loader() {
  return new Response("Method not allowed", { status: 405 });
}
