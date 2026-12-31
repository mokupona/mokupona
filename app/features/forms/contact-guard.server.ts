import { isIP } from "node:net";

import { isbot } from "isbot";

import { checkHoneypot } from "./honeypot.server";

import { hashIp } from "~/logger/hash-ip.server";
import { getVisitorAddress } from "~/shared/http.server";

// What stands between a bot and the forms that mail us: the catering contact
// form and the volunteer sign-up. All of it runs here, without a captcha,
// because those come with another company's cookies (CLAUDE.md, "Cookies and
// personal data"). The mails only ever go to our own inbox, so the worst a bot
// that gets past everything can do is send us a day's worth of them.

/** Nobody opens a page, finds the form and fills it in faster than this. */
const MIN_FILL_MS = 3000;

/** More links than this in one request is advertising. */
const MAX_LINKS = 2;
const LINK = /https?:\/\/|www\./gi;
const LINK_MARKUP = /<a\s|\[url|\[link/i;

export type ContactVerdict =
  | { outcome: "ok" }
  /** a bot for sure: tell it that it worked, so it has nothing to learn from */
  | { outcome: "trapped"; reason: string }
  /** may well be a person: have them send it again */
  | { outcome: "retry"; reason: string; status: 200 | 400 }
  /** most likely a bot: point whoever it is to our email address */
  | { outcome: "blocked"; reason: string };

function looksLikeAdvertising(formData: FormData) {
  let links = 0;
  for (const [name, value] of formData) {
    if (typeof value !== "string") return true; // neither form takes files
    const found = value.match(LINK)?.length ?? 0;
    if (name === "name" && found > 0) return true;
    if (LINK_MARKUP.test(value)) return true;
    links += found;
  }
  return links > MAX_LINKS;
}

/** Whether a sent contact form looks like a person filled it in. */
export function checkContactForm(
  request: Request,
  formData: FormData,
): ContactVerdict {
  const honeypot = checkHoneypot(formData, { minAgeMs: MIN_FILL_MS });
  if (honeypot.outcome === "trapped") return honeypot;

  // browsers say which page a request comes from; ours only come from here
  const site = request.headers.get("Sec-Fetch-Site");
  if (site && site !== "same-origin") {
    return { outcome: "blocked", reason: "other-site" };
  }

  const userAgent = request.headers.get("User-Agent");
  if (!userAgent || isbot(userAgent)) {
    return { outcome: "blocked", reason: "bot-user-agent" };
  }

  if (looksLikeAdvertising(formData)) {
    return { outcome: "blocked", reason: "links" };
  }

  if (honeypot.outcome === "unverified") {
    return {
      outcome: "retry",
      reason: honeypot.reason,
      // After a 200 the page fetches a fresh stamp, which one that is too old
      // needs. One that is too young only has to age, so it is kept.
      status: honeypot.reason === "too-fast" ? 400 : 200,
    };
  }

  return { outcome: "ok" };
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Messages one visitor can send us in an hour. */
export const MAX_PER_VISITOR = 3;
/**
 * Messages all visitors together can send us in a day, for bots that keep
 * changing their address. It keeps our inbox usable, and leaves our mail
 * provider's allowance to the mails to guests.
 */
export const MAX_PER_DAY = 40;

// Kept in memory only: a restart forgets it, which is fine for slowing a bot
// down. Never longer than MAX_PER_DAY.
let sent: { at: number; visitor: string }[] = [];

/** An IPv6 connection owns a whole /64 of addresses, so they count as one. */
function networkOf(address: string) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(address);
  if (mapped) return mapped[1];
  if (isIP(address) !== 6) return address;

  const [head, tail] = address
    .split("::")
    .map((part) => part.split(":").filter(Boolean));
  const zeros = tail ? Array(8 - head.length - tail.length).fill("0") : [];
  return [...head, ...zeros, ...(tail ?? [])]
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}

/**
 * Takes one of the messages this visitor may still send, right before it is
 * mailed. Null when there is none left; otherwise a function that gives it
 * back, for a mail that couldn't be sent.
 */
export function takeContactSlot(
  request: Request,
  now = Date.now(),
): (() => void) | null {
  const address = getVisitorAddress(request);
  // no address behind it: those share one allowance
  const visitor = address ? hashIp(networkOf(address)) : "unknown";

  sent = sent.filter(({ at }) => now - at < DAY_MS);
  const recent = sent.filter(
    (message) => message.visitor === visitor && now - message.at < HOUR_MS,
  );
  if (sent.length >= MAX_PER_DAY || recent.length >= MAX_PER_VISITOR) {
    return null;
  }

  const slot = { at: now, visitor };
  sent.push(slot);
  return () => {
    sent = sent.filter((message) => message !== slot);
  };
}

/** For tests. */
export function resetContactSlots() {
  sent = [];
}
