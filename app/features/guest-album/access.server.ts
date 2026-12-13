import { hashPassword, verifyPassword } from "better-auth/crypto";
import { createCookie } from "react-router";
import invariant from "tiny-invariant";
import { z } from "zod";

// Who may look at a guest album: staff always, a guest once they've typed the
// album's password. The unlock is kept in a signed cookie, one entry per
// album with the password version it was unlocked with, so a new password
// locks everyone out again.

invariant(process.env.BETTER_AUTH_SECRET, "BETTER_AUTH_SECRET must be set");

const unlockCookie = createCookie("__guest_albums", {
  httpOnly: true,
  path: "/",
  sameSite: "lax",
  secrets: [process.env.BETTER_AUTH_SECRET],
  secure: process.env.NODE_ENV === "production",
  // long enough to come back to the photos months later
  maxAge: 60 * 60 * 24 * 365,
});

const UnlocksSchema = z.record(z.string(), z.number().int());
type Unlocks = z.infer<typeof UnlocksSchema>;

async function readUnlocks(request: Request): Promise<Unlocks> {
  const parsed = UnlocksSchema.safeParse(
    await unlockCookie.parse(request.headers.get("Cookie")),
  );
  return parsed.success ? parsed.data : {};
}

export async function hasUnlockedGuestAlbum(
  request: Request,
  album: { id: string; passwordVersion: number },
): Promise<boolean> {
  const unlocks = await readUnlocks(request);
  return unlocks[album.id] === album.passwordVersion;
}

/** The Set-Cookie value that remembers this album as unlocked. */
export async function unlockGuestAlbumCookie(
  request: Request,
  album: { id: string; passwordVersion: number },
): Promise<string> {
  const unlocks = await readUnlocks(request);
  return unlockCookie.serialize({
    ...unlocks,
    [album.id]: album.passwordVersion,
  });
}

export const GUEST_ALBUM_PASSWORD_MIN_LENGTH = 6;

export function hashGuestAlbumPassword(password: string): Promise<string> {
  return hashPassword(password);
}

export function verifyGuestAlbumPassword(
  hash: string,
  password: string,
): Promise<boolean> {
  return verifyPassword({ hash, password });
}

// A shared password guests type on their phones is short by nature, so wrong
// guesses are capped per album and address. Kept in memory: a restart
// forgets them, which is fine for slowing down guessing.
const MAX_FAILED_ATTEMPTS = 10;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, number[]>();

function clientAddress(request: Request): string {
  // Railway puts the visitor's address first in X-Forwarded-For
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  );
}

function attemptKey(request: Request, albumId: string) {
  return `${albumId}:${clientAddress(request)}`;
}

function recentFailures(key: string, now: number): number[] {
  const recent = (failedAttempts.get(key) ?? []).filter(
    (at) => now - at < ATTEMPT_WINDOW_MS,
  );
  if (recent.length === 0) failedAttempts.delete(key);
  else failedAttempts.set(key, recent);
  return recent;
}

export function isGuestAlbumLockedOut(
  request: Request,
  albumId: string,
  now: number = Date.now(),
): boolean {
  return (
    recentFailures(attemptKey(request, albumId), now).length >=
    MAX_FAILED_ATTEMPTS
  );
}

export function recordFailedGuestAlbumAttempt(
  request: Request,
  albumId: string,
  now: number = Date.now(),
) {
  const key = attemptKey(request, albumId);
  failedAttempts.set(key, [...recentFailures(key, now), now]);
}

export function clearFailedGuestAlbumAttempts(
  request: Request,
  albumId: string,
) {
  failedAttempts.delete(attemptKey(request, albumId));
}
