import {
  getFormProps,
  getInputProps,
  getSelectProps,
  getTextareaProps,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { data, Form, Link } from "react-router";

import type { Route } from "./+types/admin.catering_.sections.$sectionId";

import { AdminPageHeader } from "~/components/admin-ui";
import { Field, SelectField, TextareaField } from "~/components/forms";
import { RouteErrorContent } from "~/components/route-error-content";
import { BackLink } from "~/components/section";
import { Button, buttonVariants } from "~/components/ui/button";
import {
  CustomSectionSchema,
  isCustomSection,
  LAYOUT_LABELS,
  TONE_LABELS,
} from "~/features/catering/admin-catering";
import {
  CUSTOM_TONES,
  SECTION_LAYOUTS,
  toCustomTone,
} from "~/features/catering/catering";
import {
  createCustomCateringSection,
  getCateringSection,
  updateCustomCateringSection,
} from "~/models/catering.server";
import { requireFound } from "~/shared/http.server";
import { redirectWithToast } from "~/utils/toast.server";

/** The address of the form for a section that doesn't exist yet. */
const NEW = "new";

export async function loader({ params }: Route.LoaderArgs) {
  if (params.sectionId === NEW) return { section: null };

  const section = requireFound(await getCateringSection(params.sectionId));
  // the built-in ones are worded in the text editor
  if (!isCustomSection(section)) requireFound(null);
  return {
    section: {
      id: section.id,
      eyebrow: section.eyebrow,
      headline: section.headline,
      body: section.body,
      items: section.items,
      layout: section.layout ?? "cards",
      tone: toCustomTone(section.tone),
    },
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const submission = parseWithZod(await request.formData(), {
    schema: CustomSectionSchema,
  });
  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  if (params.sectionId === NEW) {
    const section = await createCustomCateringSection(submission.value);
    return redirectWithToast(`/admin/catering/photos/${section.id}`, {
      title: "Section added at the end of the page",
      description: "Add photos to it here, if you like.",
      type: "success",
    });
  }

  const saved = await updateCustomCateringSection(
    params.sectionId,
    submission.value,
  );
  if (!saved) requireFound(null);
  return redirectWithToast("/admin/catering", {
    title: "Section saved",
    type: "success",
  });
}

export const meta: Route.MetaFunction = () => [
  { title: "Admin - Catering - Section" },
];

export default function AdminCateringSectionPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { section } = loaderData;
  const [form, fields] = useForm({
    lastResult: actionData,
    shouldValidate: "onBlur",
    constraint: getZodConstraint(CustomSectionSchema),
    defaultValue: section ?? { tone: "plain", layout: "cards" },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: CustomSectionSchema });
    },
  });

  return (
    <div className="animate-page-in">
      <BackLink to="/admin/catering">Catering page</BackLink>
      <AdminPageHeader
        eyebrow="catering"
        title={section ? "Edit your section" : "Your own section"}
        subtitle="A heading and some text, with photos under it if you add any."
      />
      <Form
        method="POST"
        className="flex max-w-2xl flex-col gap-6"
        {...getFormProps(form)}
      >
        <Field
          labelProps={{ children: "Small heading (optional)" }}
          inputProps={getInputProps(fields.eyebrow, { type: "text" })}
          errors={fields.eyebrow.errors}
        />
        <Field
          labelProps={{ children: "Heading" }}
          inputProps={getInputProps(fields.headline, { type: "text" })}
          errors={fields.headline.errors}
        />
        <TextareaField
          labelProps={{ children: "Text (optional)" }}
          description="Leave an empty line between paragraphs."
          textareaProps={{ ...getTextareaProps(fields.body), rows: 8 }}
          errors={fields.body.errors}
        />
        <TextareaField
          labelProps={{ children: "Points (optional)" }}
          description="The first line of each point is its title, the lines under it are its text. Leave an empty line between two points."
          textareaProps={{
            ...getTextareaProps(fields.items),
            rows: 8,
            placeholder:
              "A title\nA sentence or two about it.\n\nAnother title\nAnd its text.",
          }}
          errors={fields.items.errors}
        />
        <SelectField
          labelProps={{ children: "Style of the points" }}
          selectProps={{
            ...getSelectProps(fields.layout),
            options: SECTION_LAYOUTS.map((layout) => ({
              value: layout,
              label: LAYOUT_LABELS[layout],
            })),
          }}
          errors={fields.layout.errors}
        />
        <SelectField
          labelProps={{ children: "Background" }}
          selectProps={{
            ...getSelectProps(fields.tone),
            options: CUSTOM_TONES.map((tone) => ({
              value: tone,
              label: TONE_LABELS[tone],
            })),
          }}
          errors={fields.tone.errors}
        />
        <div className="flex gap-3">
          <Button type="submit">
            {section ? "Save section" : "Add section"}
          </Button>
          <Link
            to="/admin/catering"
            className={buttonVariants({ variant: "outline" })}
          >
            Cancel
          </Link>
        </div>
      </Form>
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorContent error={error} />;
}
