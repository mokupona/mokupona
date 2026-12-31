import { parseWithZod } from "@conform-to/zod/v4";
import { data } from "react-router";

import { CATERING_INBOX } from "./catering";
import { createCateringContactSchema } from "./contact-schema";

import {
  checkContactForm,
  takeContactSlot,
} from "~/features/forms/contact-guard.server";
import { sendTemplate } from "~/features/mail/mail.server";
import { getText } from "~/features/site-text/site-text.server";
import { requestLogger } from "~/logger/request-context.server";
import { getVisitorAddress } from "~/shared/http.server";

/** The catering page's contact form: one mail to us, replies go to them. */
export async function handleCateringContact(request: Request) {
  const formData = await request.formData();

  const guard = checkContactForm(request, formData);
  if (guard.outcome !== "ok") {
    requestLogger.warn(
      { ip: getVisitorAddress(request), ...guard },
      "Stopped a catering request that looks like a bot",
    );
  }
  if (guard.outcome === "trapped") return { status: "sent" as const };

  const t = await getText();
  const submission = parseWithZod(formData, {
    schema: createCateringContactSchema(t),
  });
  const refuse = (message: string, status: number) =>
    data(submission.reply({ formErrors: [message] }), { status });
  const emailInstead = t("catering.form.failed", { email: CATERING_INBOX });

  if (guard.outcome === "retry") {
    return refuse(t("site.forms.retry"), guard.status);
  }
  if (guard.outcome === "blocked") return refuse(emailInstead, 400);

  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  const giveBack = takeContactSlot(request);
  if (!giveBack) {
    requestLogger.warn(
      { ip: getVisitorAddress(request) },
      "Stopped a catering request over the limit",
    );
    return refuse(emailInstead, 429);
  }

  try {
    await sendTemplate("cateringRequest", CATERING_INBOX, submission.value, {
      replyTo: submission.value.email,
    });
  } catch {
    // sendTemplate has already logged the failure
    giveBack();
    return refuse(emailInstead, 500);
  }

  return { status: "sent" as const };
}
