import { createCookie } from "react-router";

// Remembers that this browser pressed "got it" on the cookie notice, so it
// isn't shown again. Set by the server because Safari drops cookies that
// scripts set after a week.
const noticeCookie = createCookie("cookie_notice", {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 365,
});

export async function hasSeenCookieNotice(request: Request): Promise<boolean> {
  return (await noticeCookie.parse(request.headers.get("Cookie"))) !== null;
}

/** The Set-Cookie value that puts the notice away for a year. */
export function cookieNoticeSeenCookie(): Promise<string> {
  return noticeCookie.serialize("seen");
}
