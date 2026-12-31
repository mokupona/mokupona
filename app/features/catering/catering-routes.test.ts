// @vitest-environment node

import { RouterContextProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CATERING_INBOX } from "./catering";
import { setCateringPageEnabled } from "./catering.server";

import { prisma } from "~/db.server";
import { optionalUserContext } from "~/features/auth/middleware.server";
import { resetContactSlots } from "~/features/forms/contact-guard.server";
import {
  HONEYPOT_FIELD_NAME,
  HONEYPOT_VALID_FROM_FIELD_NAME,
} from "~/features/forms/honeypot";
import { getHoneypotInputProps } from "~/features/forms/honeypot.server";
import { sendTemplate } from "~/features/mail/mail.server";
import { mailTemplates } from "~/features/mail/templates";
import { getText } from "~/features/site-text/site-text.server";
import { listCateringSections } from "~/models/catering.server";
import { action as adminAction } from "~/routes/admin.catering";
import { action, loader } from "~/routes/catering";

vi.mock("~/features/mail/mail.server", () => ({ sendTemplate: vi.fn() }));
const sendTemplateMock = vi.mocked(sendTemplate);

function visitorContext() {
  const context = new RouterContextProvider();
  context.set(optionalUserContext, async () => null);
  return context;
}

const BROWSER =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

async function submit(
  body: Record<string, string>,
  headers: Record<string, string> = {},
) {
  const result = await action({
    request: new Request("http://localhost/catering", {
      method: "POST",
      headers: { "User-Agent": BROWSER, ...headers },
      body: new URLSearchParams({
        [HONEYPOT_FIELD_NAME]: "",
        // the page was opened a minute ago
        [HONEYPOT_VALID_FROM_FIELD_NAME]: getHoneypotInputProps(
          Date.now() - 60_000,
        ).validFrom,
        ...body,
      }),
    }),
    params: {},
    context: visitorContext(),
  } as unknown as Parameters<typeof action>[0]);
  return "data" in result
    ? (result as { data: unknown; init: ResponseInit | null })
    : { data: result, init: null };
}

const REQUEST = {
  name: "lena huber",
  email: "lena@example.com",
  message: "a dinner for our choir",
};

beforeEach(async () => {
  sendTemplateMock.mockReset();
  resetContactSlots();
  // it starts out off
  await setCateringPageEnabled(true);
});
afterEach(async () => {
  await prisma.cateringSetting.deleteMany();
});

describe("catering contact form", () => {
  it("emails us what they filled in, with them as reply-to", async () => {
    const result = await submit({ ...REQUEST, guests: "around 40" });

    expect(result.data).toEqual({ status: "sent" });
    expect(sendTemplateMock).toHaveBeenCalledWith(
      "cateringRequest",
      CATERING_INBOX,
      { ...REQUEST, guests: "around 40" },
      { replyTo: REQUEST.email },
    );
  });

  it("needs a name, an email and a message", async () => {
    for (const missing of ["name", "email", "message"] as const) {
      const result = await submit({ ...REQUEST, [missing]: "" });
      expect(result.init?.status).toBe(400);
    }
    expect(sendTemplateMock).not.toHaveBeenCalled();
  });

  it("pretends to succeed for a bot that fills the trap", async () => {
    const result = await submit({ ...REQUEST, [HONEYPOT_FIELD_NAME]: "x" });

    expect(result.data).toEqual({ status: "sent" });
    expect(sendTemplateMock).not.toHaveBeenCalled();
  });

  it("says so when the mail can't be sent", async () => {
    sendTemplateMock.mockRejectedValueOnce(new Error("resend down"));

    const result = await submit(REQUEST);

    expect(result.init?.status).toBe(500);
    expect(JSON.stringify(result.data)).toContain(CATERING_INBOX);
  });

  it("doesn't mail what scripts and advertisers send", async () => {
    const tries = [
      await submit(REQUEST, { "User-Agent": "python-requests/2.32" }),
      await submit(REQUEST, { "User-Agent": "" }),
      await submit(REQUEST, { "Sec-Fetch-Site": "cross-site" }),
      await submit({ ...REQUEST, message: '<a href="//x.example">win</a>' }),
      await submit({ ...REQUEST, name: "https://x.example" }),
      await submit({
        ...REQUEST,
        message: "http://a.example http://b.example www.c.example",
      }),
    ];

    for (const { data, init } of tries) {
      expect(init?.status).toBe(400);
      expect(JSON.stringify(data)).toContain(CATERING_INBOX);
    }
    expect(sendTemplateMock).not.toHaveBeenCalled();
  });

  it("lets a person mention a link or two", async () => {
    const message =
      "at https://the-old-mill.example, see www.our-choir.example";
    await submit({ ...REQUEST, message });

    expect(sendTemplateMock).toHaveBeenCalledOnce();
  });

  it("has someone send it again who was faster than anyone can type", async () => {
    const result = await submit({
      ...REQUEST,
      [HONEYPOT_VALID_FROM_FIELD_NAME]: getHoneypotInputProps().validFrom,
    });

    expect(result.init?.status).toBe(400);
    expect(JSON.stringify(result.data)).toContain(
      (await getText())("site.forms.retry"),
    );
    expect(sendTemplateMock).not.toHaveBeenCalled();
  });

  it("writes a mail with only the details that were given", async () => {
    const mail = mailTemplates.cateringRequest(
      { ...REQUEST, place: "the old mill" },
      await getText(),
    );

    expect(mail.subject).toContain("lena huber");
    expect(mail.text).toContain("the old mill");
    expect(mail.text).toContain(REQUEST.message);
    expect(mail.text).not.toContain("Guests");
  });
});

describe("switching the page off", () => {
  it("answers visitors with 404, for the page and the form", async () => {
    await setCateringPageEnabled(false);

    const page = await loader({
      request: new Request("http://localhost/catering"),
      params: {},
      context: visitorContext(),
    } as unknown as Parameters<typeof loader>[0]).catch((e) => e);
    expect(page.status).toBe(404);
    expect((await submit(REQUEST).catch((e) => e)).status).toBe(404);
    expect(sendTemplateMock).not.toHaveBeenCalled();
  });
});

describe("admin catering page", () => {
  const change = (fields: [string, string][]) =>
    adminAction({
      request: new Request("http://localhost/admin/catering", {
        method: "POST",
        body: new URLSearchParams(fields),
      }),
      params: {},
      context: new RouterContextProvider(),
    } as unknown as Parameters<typeof adminAction>[0]);

  it("hides, shows and reorders sections", async () => {
    const before = (await listCateringSections()).map((s) => s.id);
    const swapped = [before[1], before[0], ...before.slice(2)];

    await change([
      ["intent", "reorder"],
      ...swapped.map((id): [string, string] => ["order", id]),
    ]);
    await change([
      ["intent", "visible"],
      ["sectionId", before[0]],
      ["visible", "false"],
    ]);

    const after = await listCateringSections();
    expect(after.map((s) => s.id)).toEqual(swapped);
    expect(after[1].visible).toBe(false);

    await change([
      ["intent", "reorder"],
      ...before.map((id): [string, string] => ["order", id]),
    ]);
    await change([
      ["intent", "visible"],
      ["sectionId", before[0]],
      ["visible", "true"],
    ]);
  });

  it("changes how a section shows its points, but not to a made-up style", async () => {
    const [section] = await listCateringSections();
    const pick = (layout: string) =>
      change([
        ["intent", "layout"],
        ["sectionId", section.id],
        ["layout", layout],
      ]);

    await pick("numbered");
    expect((await listCateringSections())[0].layout).toBe("numbered");
    expect((await pick("sideways").catch((e) => e)).status).toBe(400);

    await prisma.cateringSection.update({
      where: { id: section.id },
      data: { layout: null },
    });
  });

  it("refuses anything it doesn't know", async () => {
    const refused = await change([["intent", "explode"]]).catch((e) => e);
    expect(refused.status).toBe(400);
  });
});
