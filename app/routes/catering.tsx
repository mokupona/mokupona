import { useState } from "react";

import type { Route } from "./+types/catering";

import { RouteErrorContent } from "~/components/route-error-content";
import { PageContainer, PageHeader } from "~/components/section";
import { Button } from "~/components/ui/button";
import { optionalUserContext } from "~/features/auth/middleware.server";
import { AdminHiddenNote } from "~/features/catering/admin-hidden-note";
import {
  CateringSectionView,
  HeaderEyebrow,
} from "~/features/catering/catering-sections";
import {
  getCateringPage,
  requireCateringPage,
} from "~/features/catering/catering.server";
import { handleCateringContact } from "~/features/catering/contact-action.server";
import { CateringContactDialog } from "~/features/catering/contact-dialog";
import { textFromMatches } from "~/features/site-text/meta";
import { useText } from "~/features/site-text/site-text-context";

export async function loader({ context }: Route.LoaderArgs) {
  const user = await context.get(optionalUserContext)();
  const { settings, hidden } = await requireCateringPage(user);
  return { hidden, ...(await getCateringPage(settings)) };
}

export async function action({ request, context }: Route.ActionArgs) {
  await requireCateringPage(await context.get(optionalUserContext)());
  return handleCateringContact(request);
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  const t = textFromMatches(matches);
  if (!loaderData) return [{ title: t("site.error.notFoundTitle") }];
  return [
    { title: t("catering.meta.title") },
    { name: "description", content: t("catering.meta.description") },
  ];
};

export default function CateringPage({ loaderData }: Route.ComponentProps) {
  const { sections, openGalleries, hidden } = loaderData;
  const t = useText();
  const [contactOpen, setContactOpen] = useState(false);

  const contactButton = (
    <Button
      type="button"
      variant="paper-round"
      size="lg"
      className="m-1 w-fit"
      onClick={() => setContactOpen(true)}
    >
      {t("catering.contact.button")}
    </Button>
  );

  return (
    <main className="grow pb-4">
      {hidden ? <AdminHiddenNote /> : null}

      <PageHeader
        tone="blush"
        glyphs={["kulupu", "moku", "toki"]}
        eyebrow={<HeaderEyebrow>{t("catering.eyebrow")}</HeaderEyebrow>}
        title={t("catering.title")}
        intro={t("catering.intro")}
      >
        <div className="mt-3">{contactButton}</div>
      </PageHeader>

      {sections.map((section) => (
        <CateringSectionView
          key={section.id}
          section={section}
          openGalleries={openGalleries}
          contactButton={contactButton}
        />
      ))}

      <CateringContactDialog open={contactOpen} onOpenChange={setContactOpen} />
    </main>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <PageContainer className="grow pt-14 pb-32 md:pt-20">
      <RouteErrorContent error={error} />
    </PageContainer>
  );
}
