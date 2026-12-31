// @vitest-environment node

import { beforeEach, describe, expect, it } from "vitest";

import {
  MAX_PER_DAY,
  MAX_PER_VISITOR,
  resetContactSlots,
  takeContactSlot,
} from "./contact-guard.server";

const NOON = Date.parse("2027-01-12T11:00:00Z");
const HOUR = 60 * 60 * 1000;

const from = (address: string) =>
  new Request("http://localhost/catering", {
    headers: { "X-Real-IP": address },
  });

beforeEach(resetContactSlots);

describe("takeContactSlot", () => {
  it("gives a visitor a few messages an hour", () => {
    for (let i = 0; i < MAX_PER_VISITOR; i++) {
      expect(takeContactSlot(from("203.0.113.9"), NOON)).not.toBeNull();
    }
    expect(takeContactSlot(from("203.0.113.9"), NOON)).toBeNull();
    expect(takeContactSlot(from("203.0.113.10"), NOON)).not.toBeNull();
    expect(takeContactSlot(from("203.0.113.9"), NOON + HOUR)).not.toBeNull();
  });

  it("counts the addresses of one IPv6 connection together", () => {
    const connection = ["2001:db8:0:1::1", "2001:db8:0:1:a:b:c:d"];
    for (let i = 0; i < MAX_PER_VISITOR; i++) {
      takeContactSlot(from(connection[i % 2]), NOON);
    }
    expect(takeContactSlot(from("2001:db8:0:1:9::"), NOON)).toBeNull();
    expect(takeContactSlot(from("2001:db8:0:2::1"), NOON)).not.toBeNull();
  });

  it("stops at a day's worth, however many addresses a bot has", () => {
    for (let i = 0; i < MAX_PER_DAY; i++) {
      expect(takeContactSlot(from(`198.51.100.${i}`), NOON)).not.toBeNull();
    }
    expect(takeContactSlot(from("203.0.113.9"), NOON)).toBeNull();
    expect(
      takeContactSlot(from("203.0.113.9"), NOON + 24 * HOUR),
    ).not.toBeNull();
  });

  it("takes back a message that couldn't be mailed", () => {
    for (let i = 0; i < MAX_PER_VISITOR; i++) {
      takeContactSlot(from("203.0.113.9"), NOON)!();
    }
    expect(takeContactSlot(from("203.0.113.9"), NOON)).not.toBeNull();
  });
});
