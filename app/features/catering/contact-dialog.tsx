import {
  getFormProps,
  getInputProps,
  getTextareaProps,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useMemo } from "react";
import { useFetcher } from "react-router";

import type { handleCateringContact } from "./contact-action.server";
import { createCateringContactSchema } from "./contact-schema";

import { ErrorList, Field, TextareaField } from "~/components/forms";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog";
import { HoneypotField } from "~/features/forms/honeypot-field";
import { useText } from "~/features/site-text/site-text-context";

type ContactFetcher = ReturnType<
  typeof useFetcher<typeof handleCateringContact>
>;
type ContactResult = NonNullable<ContactFetcher["data"]>;

function isSent(
  result: ContactResult | undefined,
): result is { status: "sent" } {
  return result !== undefined && "status" in result && result.status === "sent";
}

export function CateringContactDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useText();
  const fetcher = useFetcher<typeof handleCateringContact>();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* long on a phone, so it scrolls inside the window */}
      <DialogContent className="max-h-[calc(100dvh-1.5rem)] max-w-xl overflow-y-auto">
        {isSent(fetcher.data) ? (
          <>
            <DialogTitle className="pr-8">
              {t("catering.form.sentTitle")}
            </DialogTitle>
            <DialogDescription className="text-base whitespace-pre-line">
              {t("catering.form.sentBody")}
            </DialogDescription>
            <Button className="w-fit" onClick={() => onOpenChange(false)}>
              {t("catering.form.close")}
            </Button>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <DialogTitle className="pr-8 text-3xl">
                {t("catering.form.title")}
              </DialogTitle>
              <DialogDescription className="text-base whitespace-pre-line">
                {t("catering.form.description")}
              </DialogDescription>
            </div>
            <CateringContactForm fetcher={fetcher} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function CateringContactForm({ fetcher }: { fetcher: ContactFetcher }) {
  const t = useText();
  const schema = useMemo(() => createCateringContactSchema(t), [t]);
  const lastResult =
    fetcher.data && !isSent(fetcher.data) ? fetcher.data : undefined;

  const [form, fields] = useForm({
    lastResult,
    shouldValidate: "onBlur",
    constraint: getZodConstraint(schema),
    onValidate({ formData }) {
      return parseWithZod(formData, { schema });
    },
  });

  return (
    <fetcher.Form
      method="POST"
      action="/catering"
      className="grid gap-5 sm:grid-cols-2"
      {...getFormProps(form)}
    >
      <HoneypotField />

      <Field
        labelProps={{ children: t("catering.form.name") }}
        inputProps={{
          ...getInputProps(fields.name, { type: "text" }),
          autoComplete: "name",
        }}
        errors={fields.name.errors}
      />
      <Field
        labelProps={{ children: t("catering.form.email") }}
        inputProps={{
          ...getInputProps(fields.email, { type: "email" }),
          autoComplete: "email",
        }}
        errors={fields.email.errors}
      />
      <Field
        labelProps={{ children: t("catering.form.date") }}
        inputProps={{
          ...getInputProps(fields.date, { type: "text" }),
          placeholder: t("catering.form.datePlaceholder"),
        }}
        errors={fields.date.errors}
      />
      <Field
        labelProps={{ children: t("catering.form.guests") }}
        inputProps={{
          ...getInputProps(fields.guests, { type: "text" }),
          placeholder: t("catering.form.guestsPlaceholder"),
        }}
        errors={fields.guests.errors}
      />
      <Field
        className="sm:col-span-2"
        labelProps={{ children: t("catering.form.place") }}
        inputProps={{
          ...getInputProps(fields.place, { type: "text" }),
          placeholder: t("catering.form.placePlaceholder"),
        }}
        errors={fields.place.errors}
      />
      <TextareaField
        className="sm:col-span-2"
        labelProps={{ children: t("catering.form.message") }}
        description={t("catering.form.messageHint")}
        textareaProps={{ ...getTextareaProps(fields.message), rows: 4 }}
        errors={fields.message.errors}
      />

      <div className="flex flex-col gap-3 sm:col-span-2">
        <ErrorList id={form.errorId} errors={form.errors} />
        <Button type="submit" size="lg" disabled={fetcher.state !== "idle"}>
          {fetcher.state === "idle"
            ? t("catering.form.submit")
            : t("catering.form.sending")}
        </Button>
      </div>
    </fetcher.Form>
  );
}
