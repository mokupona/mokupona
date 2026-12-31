import { parseWithZod } from "@conform-to/zod/v4";
import { data } from "react-router";

import { CATERING_INBOX } from "./catering";
import { createCateringContactSchema } from "./contact-schema";

import { checkHoneypot } from "~/features/forms/honeypot.server";
import { sendTemplate } from "~/features/mail/mail.server";
import { getText } from "~/features/site-text/site-text.server";
import { requestLogger } from "~/logger/request-context.server";
import { getClientIPAddress } from "~/shared/http.server";

/** The catering page's contact form: one mail to us, replies go to them. */
export async function handleCateringContact(request: Request) {
  const formData = await request.formData();

  // a caught bot is told it worked, so it has nothing to learn from
  const honeypot = checkHoneypot(formData);
  if (honeypot.outcome === "trapped") {
    requestLogger.warn(
      { ip: getClientIPAddress(request), reason: honeypot.reason },
      "Blocked catering request caught by the spam trap",
    );
    return { status: "sent" as const };
  }

  const t = await getText();
  const submission = parseWithZod(formData, {
    schema: createCateringContactSchema(t),
  });

  if (honeypot.outcome === "unverified") {
    requestLogger.info(
      { ip: getClientIPAddress(request), reason: honeypot.reason },
      "Rejected catering request with an unverifiable spam-trap stamp",
    );
    return data(submission.reply({ formErrors: [t("site.forms.retry")] }), {
      status: 400,
    });
  }

  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  try {
    await sendTemplate("cateringRequest", CATERING_INBOX, submission.value, {
      replyTo: submission.value.email,
    });
  } catch {
    // sendTemplate has already logged the failure
    return data(
      submission.reply({
        formErrors: [t("catering.form.failed", { email: CATERING_INBOX })],
      }),
      { status: 500 },
    );
  }

  return { status: "sent" as const };
}
