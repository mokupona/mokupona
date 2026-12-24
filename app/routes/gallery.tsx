import type { Route } from "./+types/gallery";

import { RouteErrorContent } from "~/components/route-error-content";
import { PageContainer, PageHeader } from "~/components/section";
import { listGalleryImages } from "~/features/gallery/gallery.server";
import { MosaicGallery } from "~/features/gallery/layouts/mosaic";
import { textFromMatches } from "~/features/site-text/meta";
import { useText } from "~/features/site-text/site-text-context";

export async function loader() {
  // one roll of every photo from every past dinner, newest dinner first
  return { images: await listGalleryImages() };
}

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: textFromMatches(matches)("gallery.meta.title") },
];

export default function GalleryPage({ loaderData }: Route.ComponentProps) {
  const { images } = loaderData;
  const t = useText();

  return (
    <main className="grow pb-20 md:pb-28">
      <PageHeader
        tone="teal"
        glyphs={["sitelen", "lukin", "suno"]}
        eyebrow={t("gallery.eyebrow")}
        title={t("gallery.title")}
        intro={t("gallery.intro")}
      />

      <PageContainer as="div" className="pt-10 md:pt-14">
        {images.length > 0 ? (
          <MosaicGallery images={images} variant="page" />
        ) : (
          <p className="text-muted-foreground max-w-md text-base whitespace-pre-line md:text-lg">
            {t("gallery.empty")}
          </p>
        )}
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
