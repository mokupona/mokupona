import type { Route } from "./+types/catering_.gallery.$slug";

import { RouteErrorContent } from "~/components/route-error-content";
import { BackLink, PageContainer, PageHeader } from "~/components/section";
import { optionalUserContext } from "~/features/auth/middleware.server";
import { AdminHiddenNote } from "~/features/catering/admin-hidden-note";
import { GALLERY_LOOK } from "~/features/catering/catering";
import {
  getFormat,
  HeaderEyebrow,
} from "~/features/catering/catering-sections";
import {
  getOpenCateringGallery,
  requireCateringPage,
} from "~/features/catering/catering.server";
import { MosaicGallery } from "~/features/gallery/layouts/mosaic";
import { textFromMatches } from "~/features/site-text/meta";
import { useText } from "~/features/site-text/site-text-context";
import type { GlyphWord } from "~/features/sitelen/sprite";
import { requireFound } from "~/shared/http.server";

export async function loader({ params, context }: Route.LoaderArgs) {
  const user = await context.get(optionalUserContext)();
  const { settings, hidden } = await requireCateringPage(user);
  const { gallery, photos } = requireFound(
    await getOpenCateringGallery(settings, params.slug),
  );
  return { hidden, gallery, photos };
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  const t = textFromMatches(matches);
  return [
    {
      title: loaderData
        ? t("catering.gallery.metaTitle", {
            title: getFormat(loaderData.gallery, t).title,
          })
        : t("site.error.notFoundTitle"),
    },
  ];
};

export default function CateringGalleryPage({
  loaderData,
}: Route.ComponentProps) {
  const { hidden, gallery, photos } = loaderData;
  const t = useText();
  const { title, body } = getFormat(gallery, t);
  const { glyph, tone } = GALLERY_LOOK[gallery];
  const glyphs: [GlyphWord, GlyphWord, GlyphWord] = [glyph, "moku", "pona"];

  return (
    <main className="grow pb-20 md:pb-28">
      {hidden ? <AdminHiddenNote /> : null}
      <div className={tone === "sage" ? "paper-green" : undefined}>
        <PageHeader
          tone={tone}
          glyphs={glyphs}
          eyebrow={
            <HeaderEyebrow>{t("catering.gallery.eyebrow")}</HeaderEyebrow>
          }
          title={title}
          intro={body}
        />
      </div>

      <PageContainer as="div" className="pt-6 md:pt-8">
        <BackLink to="/catering" prefetch="intent" className="mb-4 text-base">
          {t("catering.gallery.back")}
        </BackLink>
        <MosaicGallery
          rounded
          images={photos.map(({ id, image, altText, caption }) => ({
            id,
            image,
            caption,
            alt: altText?.trim() || caption || t("catering.photos.alt"),
            event: null,
          }))}
        />
      </PageContainer>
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
