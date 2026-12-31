// @vitest-environment node

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { privacyTexts } from "~/features/site-text/registry/legal";

// The team's rule (CLAUDE.md, "Cookies and personal data"): the site only
// sets technical cookies, and the privacy policy lists every one of them.
//
// A failure here means code started to store something in the browser. Only
// add it to the list if a function a person uses can't work without it, and
// describe it in the privacy policy (registry/legal.ts) in the same change.

/** Every file that stores something in the browser, and what. */
const STORES: Record<string, string[]> = {
  "features/cookies/cookie-notice.server.ts": ["cookie_notice"],
  "utils/toast.server.ts": ["__toast"],
  "features/guest-album/access.server.ts": ["__guest_albums"],
  "features/stats/stats.server.ts": ["stats_exclude"],
  // the game's best score, in localStorage
  "features/musi/arcade.tsx": [],
};

/** Files that only pass on a cookie one of the above made. */
const PASS_ON = [
  "root.tsx",
  "routes/api.cookie-notice.ts",
  "routes/api.stats.ts",
  "routes/events_.$eventId_.photos.tsx",
];

/** Set by better-auth, for people who log in. */
const AUTH_COOKIES = [
  "better-auth.session_token",
  "better-auth.dont_remember",
  "better-auth.state",
];

const STORAGE =
  /createCookie|["'`][Ss]et-[Cc]ookie["'`]|SameSite=|document\.cookie|cookieStore|\blocalStorage|\bsessionStorage|indexedDB/;

const APP = path.resolve(import.meta.dirname, "../..");

function filesThatStore() {
  return readdirSync(APP, { recursive: true, encoding: "utf8" })
    .map((file) => file.split(path.sep).join("/"))
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .filter((file) => STORAGE.test(readFileSync(path.join(APP, file), "utf8")));
}

describe("technical cookies only", () => {
  it("stores nothing in the browser beyond the known list", () => {
    expect(filesThatStore().sort()).toEqual(
      [...Object.keys(STORES), ...PASS_ON].sort(),
    );
  });

  it("names every cookie in the privacy policy", () => {
    const policy = privacyTexts["privacy.body"].default;
    for (const cookie of [...Object.values(STORES).flat(), ...AUTH_COOKIES]) {
      expect(policy).toContain(`**${cookie}**`);
    }
  });
});
