// @vitest-environment node
import { RouterContextProvider } from "react-router";
import { afterEach, describe, expect, it } from "vitest";

import { resetAuthSettings } from "./auth-settings.server";

import { prisma } from "~/db.server";
import { action, loader } from "~/routes/admin.settings";

afterEach(async () => {
  await resetAuthSettings();
});

function switchToggle(toggle: string, enabled: boolean) {
  return action({
    params: {},
    request: new Request("http://localhost:3000/admin/settings", {
      method: "POST",
      body: new URLSearchParams({ toggle, enabled: String(enabled) }),
    }),
    context: new RouterContextProvider(),
  } as unknown as Parameters<typeof action>[0]);
}

// the settings page's loader takes nothing: it reads the stored switches
function load() {
  return loader();
}

describe("admin settings", () => {
  it("keeps a switched-off toggle in the database, where a restart finds it", async () => {
    await switchToggle("emailSignup", false);

    expect(await load()).toEqual({
      authSettings: { emailSignup: false },
    });
    expect(
      await prisma.authSetting.findUnique({ where: { toggle: "emailSignup" } }),
    ).toMatchObject({ enabled: false });
  });

  it("switches a toggle back on", async () => {
    await switchToggle("emailSignup", false);
    await switchToggle("emailSignup", true);

    expect((await load()).authSettings.emailSignup).toBe(true);
  });

  it("refuses to switch google sign-in off: it has no switch", async () => {
    await expect(switchToggle("google", false)).rejects.toMatchObject({
      status: 400,
    });
    expect(await prisma.authSetting.count()).toBe(0);
  });

  it("refuses a toggle it doesn't know", async () => {
    await expect(switchToggle("magicLink", false)).rejects.toMatchObject({
      status: 400,
    });
    expect(await prisma.authSetting.count()).toBe(0);
  });
});
