import { z } from "zod";

import type { Text } from "~/features/site-text/text";

// Built from the site texts so its messages follow the admin's edits; the
// form builds it with useText() and the action with getText(). Only what we
// need to answer is required: people often write before they have a date.
export function createCateringContactSchema(t: Text) {
  const nameRequired = t("catering.form.nameRequired");
  const messageRequired = t("catering.form.messageRequired");
  return z.object({
    name: z
      .string({ error: nameRequired })
      .trim()
      .min(1, nameRequired)
      .max(100),
    email: z.email({ error: t("catering.form.emailRequired") }),
    date: z.string().trim().max(100).optional(),
    place: z.string().trim().max(200).optional(),
    guests: z.string().trim().max(100).optional(),
    message: z
      .string({ error: messageRequired })
      .trim()
      .min(1, messageRequired)
      .max(3000),
  });
}
