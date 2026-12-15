import { afterEach, describe, expect, it } from "vitest";

import {
  getAuthSettings,
  isAuthToggleEnabled,
  resetAuthSettings,
  setAuthToggleEnabled,
} from "./auth-settings.server";

import { prisma } from "~/db.server";

afterEach(async () => {
  await resetAuthSettings();
});

describe("auth settings store", () => {
  it("leaves every toggle open until something closes one", async () => {
    expect(await getAuthSettings()).toEqual({ emailSignup: true });
  });

  it("closes and reopens a toggle", async () => {
    await setAuthToggleEnabled("emailSignup", false);
    expect(await isAuthToggleEnabled("emailSignup")).toBe(false);

    await setAuthToggleEnabled("emailSignup", true);
    expect(await getAuthSettings()).toEqual({ emailSignup: true });
  });

  it("keeps what was set in the database, so a restart doesn't reopen it", async () => {
    await setAuthToggleEnabled("emailSignup", false);

    // what a fresh process finds: nothing in memory, only the rows
    expect(
      await prisma.authSetting.findMany({
        select: { toggle: true, enabled: true },
        orderBy: { toggle: "asc" },
      }),
    ).toEqual([{ toggle: "emailSignup", enabled: false }]);
  });

  it("ignores a stored toggle the code no longer knows", async () => {
    await prisma.authSetting.create({
      data: { toggle: "google", enabled: false },
    });

    expect(await getAuthSettings()).toEqual({ emailSignup: true });
  });

  it("opens every toggle again on reset", async () => {
    await setAuthToggleEnabled("emailSignup", false);

    expect(await resetAuthSettings()).toEqual({ emailSignup: true });
    expect(await prisma.authSetting.count()).toBe(0);
  });
});
