// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

// the cookie is signed with the auth secret, read when the module loads
vi.hoisted(() => {
  process.env.BETTER_AUTH_SECRET ??= "guest-album-test-secret";
});

import {
  clearFailedGuestAlbumAttempts,
  hashGuestAlbumPassword,
  hasUnlockedGuestAlbum,
  isGuestAlbumLockedOut,
  recordFailedGuestAlbumAttempt,
  unlockGuestAlbumCookie,
  verifyGuestAlbumPassword,
} from "./access.server";

function requestFrom(address: string, cookie?: string) {
  const headers = new Headers({ "x-forwarded-for": address });
  if (cookie) headers.set("Cookie", cookie);
  return new Request("http://localhost/events/e1/photos", { headers });
}

function cookieHeader(setCookie: string) {
  return setCookie.split(";")[0];
}

describe("guest album access", () => {
  it("checks the password against its hash", async () => {
    const hash = await hashGuestAlbumPassword("harvest-2026");

    expect(await verifyGuestAlbumPassword(hash, "harvest-2026")).toBe(true);
    expect(await verifyGuestAlbumPassword(hash, "harvest-2025")).toBe(false);
  });

  it("remembers an unlock for the password version it was made with", async () => {
    const album = { id: "album-1", passwordVersion: 1 };
    const locked = requestFrom("1.1.1.1");
    expect(await hasUnlockedGuestAlbum(locked, album)).toBe(false);

    const cookie = cookieHeader(await unlockGuestAlbumCookie(locked, album));
    const unlocked = requestFrom("1.1.1.1", cookie);

    expect(await hasUnlockedGuestAlbum(unlocked, album)).toBe(true);
    // a new password locks the album again
    expect(
      await hasUnlockedGuestAlbum(unlocked, { ...album, passwordVersion: 2 }),
    ).toBe(false);
    // and the unlock is for this album only
    expect(
      await hasUnlockedGuestAlbum(unlocked, { ...album, id: "album-2" }),
    ).toBe(false);
  });

  it("keeps earlier unlocks when another album is unlocked", async () => {
    const first = { id: "album-1", passwordVersion: 1 };
    const second = { id: "album-2", passwordVersion: 3 };

    const one = cookieHeader(
      await unlockGuestAlbumCookie(requestFrom("1.1.1.1"), first),
    );
    const both = cookieHeader(
      await unlockGuestAlbumCookie(requestFrom("1.1.1.1", one), second),
    );
    const request = requestFrom("1.1.1.1", both);

    expect(await hasUnlockedGuestAlbum(request, first)).toBe(true);
    expect(await hasUnlockedGuestAlbum(request, second)).toBe(true);
  });

  it("ignores a cookie that wasn't signed here", async () => {
    const forged = `__guest_albums=${btoa(JSON.stringify({ "album-1": 1 }))}`;
    expect(
      await hasUnlockedGuestAlbum(requestFrom("1.1.1.1", forged), {
        id: "album-1",
        passwordVersion: 1,
      }),
    ).toBe(false);
  });

  it("locks an address out after too many wrong passwords, for a while", () => {
    const request = requestFrom("9.9.9.9");
    const other = requestFrom("8.8.8.8");
    const start = Date.now();

    for (let i = 0; i < 10; i++) {
      recordFailedGuestAlbumAttempt(request, "album-x", start);
    }

    expect(isGuestAlbumLockedOut(request, "album-x", start)).toBe(true);
    expect(isGuestAlbumLockedOut(other, "album-x", start)).toBe(false);
    expect(isGuestAlbumLockedOut(request, "album-y", start)).toBe(false);
    expect(
      isGuestAlbumLockedOut(request, "album-x", start + 16 * 60 * 1000),
    ).toBe(false);

    clearFailedGuestAlbumAttempts(request, "album-x");
    expect(isGuestAlbumLockedOut(request, "album-x", start)).toBe(false);
  });
});
