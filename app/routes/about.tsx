import {
  getFormProps,
  getInputProps,
  getTextareaProps,
  useForm,
} from "@conform-to/react";
import { getZodConstraint, parseWithZod } from "@conform-to/zod/v4";
import { useMemo, useState } from "react";
import { data, useFetcher } from "react-router";

import type { Route } from "./+types/about";

import { ErrorList, Field, TextareaField } from "~/components/forms";
import { PersonGrid } from "~/components/person-card";
import { RouteErrorContent } from "~/components/route-error-content";
import {
  PageContainer,
  PageHeader,
  SecondaryCTA,
  SectionDivider,
} from "~/components/section";
import {
  FeatureSection,
  Paragraphs,
  StorySection,
} from "~/components/story-section";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog";
import { requestLoggerContext } from "~/features/auth/middleware.server";
import {
  checkContactForm,
  takeContactSlot,
} from "~/features/forms/contact-guard.server";
import { HoneypotField } from "~/features/forms/honeypot-field";
import { sendTemplate } from "~/features/mail/mail.server";
import { textFromMatches } from "~/features/site-text/meta";
import { useText } from "~/features/site-text/site-text-context";
import { getText } from "~/features/site-text/site-text.server";
import {
  createVolunteerSignupSchema,
  VOLUNTEER_INBOX,
} from "~/features/volunteers/schema";
import { listBoardMembers } from "~/models/board-member.server";
import { listVolunteers } from "~/models/volunteer.server";
import { getVisitorAddress } from "~/shared/http.server";
import { toPerson } from "~/shared/people.server";
import { useCateringEnabled } from "~/shared/root-data";

const TOKI_PONA_URL = "https://tokipona.org";

export async function loader() {
  const [boardMembers, volunteers] = await Promise.all([
    listBoardMembers(),
    listVolunteers(),
  ]);

  return {
    boardMembers: boardMembers.map((member) =>
      toPerson(member, member.position),
    ),
    volunteers: volunteers.map((volunteer) =>
      toPerson(volunteer, volunteer.role),
    ),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const logger = context.get(requestLoggerContext);
  const formData = await request.formData();

  const guard = checkContactForm(request, formData);
  if (guard.outcome !== "ok") {
    logger.warn(
      { ip: getVisitorAddress(request), ...guard },
      "Stopped a volunteer sign-up that looks like a bot",
    );
  }
  if (guard.outcome === "trapped") return { status: "sent" as const };

  const t = await getText();
  const submission = parseWithZod(formData, {
    schema: createVolunteerSignupSchema(t),
  });
  const refuse = (message: string, status: number) =>
    data(submission.reply({ formErrors: [message] }), { status });
  const emailInstead = t("about.signup.failed", { email: VOLUNTEER_INBOX });

  if (guard.outcome === "retry") {
    return refuse(t("site.forms.retry"), guard.status);
  }
  if (guard.outcome === "blocked") return refuse(emailInstead, 400);

  if (submission.status !== "success") {
    return data(submission.reply(), { status: 400 });
  }

  const { name, email, message } = submission.value;

  const giveBack = takeContactSlot(request);
  if (!giveBack) {
    logger.warn(
      { ip: getVisitorAddress(request) },
      "Stopped a volunteer sign-up over the limit",
    );
    return refuse(emailInstead, 429);
  }

  try {
    await sendTemplate(
      "volunteerInterest",
      VOLUNTEER_INBOX,
      { name, email, message },
      { replyTo: email },
    );
  } catch {
    // sendTemplate has already logged the failure
    giveBack();
    return refuse(emailInstead, 500);
  }

  return { status: "sent" as const };
}

export const meta: Route.MetaFunction = ({ matches }) => {
  const t = textFromMatches(matches);
  return [
    { title: t("about.meta.title") },
    { name: "description", content: t("about.meta.description") },
  ];
};

export default function AboutPage({ loaderData }: Route.ComponentProps) {
  const { boardMembers, volunteers } = loaderData;
  const t = useText();
  const cateringEnabled = useCateringEnabled();
  const [signupOpen, setSignupOpen] = useState(false);
  const openSignup = () => setSignupOpen(true);
  const volunteersBody = t("about.volunteers.body");

  return (
    <main className="grow">
      <PageHeader
        tone="sage"
        glyphs={["jan", "pona", "seli"]}
        eyebrow={t("about.eyebrow")}
        title={t("about.title")}
        intro={t("about.intro")}
      />

      <div aria-hidden className="h-4 md:h-8" />

      <StorySection
        eyebrow={t("about.story.eyebrow")}
        headline={t("about.story.headline")}
      >
        <Paragraphs text={t("about.story.body")} />
      </StorySection>

      <FeatureSection
        eyebrow={t("about.why.eyebrow")}
        headline={t("about.why.headline")}
        tone="ink"
        glyphs={["toki", "uta", "olin"]}
      >
        <Paragraphs text={t("about.why.body")} />
      </FeatureSection>

      <StorySection
        eyebrow={t("about.name.eyebrow")}
        headline={t("about.name.headline")}
      >
        <Paragraphs
          text={t("about.name.body")}
          tags={{
            link: (children) => (
              <a
                href={TOKI_PONA_URL}
                target="_blank"
                rel="noreferrer"
                className="text-foreground decoration-foreground/40 hover:decoration-foreground underline underline-offset-4 transition-colors"
              >
                {children}
              </a>
            ),
          }}
        />
      </StorySection>

      <StorySection
        eyebrow={t("about.what.eyebrow")}
        headline={t("about.what.headline")}
      >
        <Paragraphs text={t("about.what.body")} />
      </StorySection>

      {cateringEnabled ? (
        <StorySection
          eyebrow={t("about.catering.eyebrow")}
          headline={t("about.catering.headline")}
        >
          <Paragraphs text={t("about.catering.body")} />
          <SecondaryCTA to="/catering">{t("about.catering.link")}</SecondaryCTA>
        </StorySection>
      ) : null}

      <PageContainer as="section" className="pt-8 md:pt-12">
        <SectionDivider className="mb-4">
          {t("about.team.heading")}
        </SectionDivider>

        <p className="text-muted-foreground mb-14 max-w-2xl text-lg whitespace-pre-line">
          {t("about.team.body")}
        </p>

        <h2 className="mb-6 text-2xl tracking-tight md:text-3xl">
          {t("about.hallOfFame")}
        </h2>
        {boardMembers.length > 0 ? (
          <PersonGrid people={boardMembers} />
        ) : (
          <p className="text-muted-foreground max-w-md text-lg whitespace-pre-line">
            {t("about.hallEmpty")}
          </p>
        )}

        {volunteers.length > 0 ? (
          <div className="mt-16">
            <h2 className="mb-3 text-2xl tracking-tight md:text-3xl">
              {t("about.volunteers.heading")}
            </h2>
            {volunteersBody ? (
              <p className="text-muted-foreground mb-8 max-w-2xl text-lg whitespace-pre-line">
                {volunteersBody}
              </p>
            ) : null}
            <PersonGrid people={volunteers} />
          </div>
        ) : null}
      </PageContainer>

      <FeatureSection
        eyebrow={t("about.join.eyebrow")}
        headline={t("about.join.headline")}
        tone="teal"
        glyphs={["open", "tawa", "kulupu"]}
      >
        <p className="whitespace-pre-line">{t("about.join.body")}</p>
        <Button
          variant="paper"
          size="lg"
          className="w-fit"
          onClick={openSignup}
        >
          {t("about.join.button")}
        </Button>
      </FeatureSection>

      <VolunteerSignupDialog open={signupOpen} onOpenChange={setSignupOpen} />
    </main>
  );
}

type SignupFetcher = ReturnType<typeof useFetcher<typeof action>>;
type SignupResult = NonNullable<SignupFetcher["data"]>;

function isSent(
  result: SignupResult | undefined,
): result is { status: "sent" } {
  return result !== undefined && "status" in result && result.status === "sent";
}

function VolunteerSignupDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useText();
  const fetcher = useFetcher<typeof action>();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {isSent(fetcher.data) ? (
          <>
            <DialogTitle>{t("about.signup.sentTitle")}</DialogTitle>
            <DialogDescription className="text-base whitespace-pre-line">
              {t("about.signup.sentBody")}
            </DialogDescription>
            <Button className="w-fit" onClick={() => onOpenChange(false)}>
              {t("about.signup.close")}
            </Button>
          </>
        ) : (
          <>
            <DialogTitle>{t("about.signup.title")}</DialogTitle>
            <DialogDescription className="whitespace-pre-line">
              {t("about.signup.description")}
            </DialogDescription>
            <VolunteerSignupForm fetcher={fetcher} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function VolunteerSignupForm({ fetcher }: { fetcher: SignupFetcher }) {
  const t = useText();
  const schema = useMemo(() => createVolunteerSignupSchema(t), [t]);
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
      className="flex flex-col gap-5"
      {...getFormProps(form)}
    >
      <HoneypotField />

      <Field
        labelProps={{ children: t("about.signup.name") }}
        inputProps={{
          ...getInputProps(fields.name, { type: "text" }),
          autoComplete: "name",
        }}
        errors={fields.name.errors}
      />

      <Field
        labelProps={{ children: t("about.signup.email") }}
        inputProps={{
          ...getInputProps(fields.email, { type: "email" }),
          autoComplete: "email",
        }}
        errors={fields.email.errors}
      />

      <TextareaField
        labelProps={{ children: t("about.signup.message") }}
        description={t("about.signup.messageHint")}
        textareaProps={{ ...getTextareaProps(fields.message), rows: 3 }}
        errors={fields.message.errors}
      />

      <ErrorList id={form.errorId} errors={form.errors} />

      <Button type="submit" disabled={fetcher.state !== "idle"}>
        {fetcher.state === "idle"
          ? t("about.signup.submit")
          : t("about.signup.sending")}
      </Button>
    </fetcher.Form>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <PageContainer className="grow pt-14 pb-32 md:pt-20">
      <RouteErrorContent error={error} />
    </PageContainer>
  );
}
