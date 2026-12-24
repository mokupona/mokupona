import type { Route } from "./+types/catering";

import { OptimizedImage } from "~/components/optimized-image";
import { RouteErrorContent } from "~/components/route-error-content";
import {
  Eyebrow,
  PageContainer,
  pageTitleClassName,
  SectionDivider,
} from "~/components/section";
import {
  FeatureSection,
  Paragraphs,
  StorySection,
} from "~/components/story-section";
import { buttonVariants } from "~/components/ui/button";
import { listGalleryImages } from "~/features/gallery/gallery.server";
import { textFromMatches } from "~/features/site-text/meta";
import { useText } from "~/features/site-text/site-text-context";
import type { Text } from "~/features/site-text/text";
import { cn } from "~/lib/utils";

const CONTACT_EMAIL = "contact@mokupona.ch";

/** One wide photo and a row of three under it. */
const PHOTO_COUNT = 4;

export async function loader() {
  const images = await listGalleryImages();
  return {
    photos: images
      .slice(0, PHOTO_COUNT)
      .map(({ id, image, alt }) => ({ id, image, alt })),
  };
}

export const meta: Route.MetaFunction = ({ matches }) => {
  const t = textFromMatches(matches);
  return [
    { title: t("catering.meta.title") },
    { name: "description", content: t("catering.meta.description") },
  ];
};

function getFormats(t: Text) {
  return [
    {
      title: t("catering.formats.apero.title"),
      body: t("catering.formats.apero.body"),
    },
    {
      title: t("catering.formats.tavolata.title"),
      body: t("catering.formats.tavolata.body"),
    },
    {
      title: t("catering.formats.served.title"),
      body: t("catering.formats.served.body"),
    },
  ];
}

function getCourses(t: Text) {
  return [
    {
      course: t("catering.menu.first.course"),
      dish: t("catering.menu.first.dish"),
      story: t("catering.menu.first.story"),
    },
    {
      course: t("catering.menu.second.course"),
      dish: t("catering.menu.second.dish"),
      story: t("catering.menu.second.story"),
    },
    {
      course: t("catering.menu.third.course"),
      dish: t("catering.menu.third.dish"),
      story: t("catering.menu.third.story"),
    },
    {
      course: t("catering.menu.fourth.course"),
      dish: t("catering.menu.fourth.dish"),
      story: t("catering.menu.fourth.story"),
    },
    {
      course: t("catering.menu.fifth.course"),
      dish: t("catering.menu.fifth.dish"),
      story: t("catering.menu.fifth.story"),
    },
  ];
}

function getPrices(t: Text) {
  return [
    {
      title: t("catering.pricing.shared.title"),
      price: t("catering.pricing.shared.price"),
      body: t("catering.pricing.shared.body"),
    },
    {
      title: t("catering.pricing.table.title"),
      price: t("catering.pricing.table.price"),
      body: t("catering.pricing.table.body"),
    },
    {
      title: t("catering.pricing.full.title"),
      price: t("catering.pricing.full.price"),
      body: t("catering.pricing.full.body"),
    },
  ];
}

export default function CateringPage({ loaderData }: Route.ComponentProps) {
  const [mainPhoto, ...otherPhotos] = loaderData.photos;
  const t = useText();
  const pricingNote = t("catering.pricing.note");

  return (
    <main className="grow pt-14 pb-32 md:pt-20">
      <PageContainer as="div">
        <div className="flex flex-col gap-4">
          <Eyebrow>{t("catering.eyebrow")}</Eyebrow>
          <h1 className={pageTitleClassName}>{t("catering.title")}</h1>
          <p className="text-muted-foreground max-w-2xl text-base font-light whitespace-pre-line md:text-lg">
            {t("catering.intro")}
          </p>
          <ContactButton className="mt-2" />
        </div>
      </PageContainer>

      {mainPhoto ? (
        <PageContainer as="section" className="pt-14 md:pt-20">
          <h2 className="sr-only">{t("catering.photos.heading")}</h2>
          <div className="flex flex-col gap-3 md:gap-4">
            <OptimizedImage
              image={mainPhoto.image}
              alt={mainPhoto.alt}
              width={1600}
              height={900}
              sizes="(min-width: 1024px) 944px, 100vw"
            />
            {otherPhotos.length > 0 ? (
              <div className="grid grid-cols-3 gap-3 md:gap-4">
                {otherPhotos.map((photo) => (
                  <OptimizedImage
                    key={photo.id}
                    image={photo.image}
                    alt={photo.alt}
                    width={640}
                    height={640}
                    sizes="(min-width: 1024px) 304px, 33vw"
                    loading="lazy"
                  />
                ))}
              </div>
            ) : null}
          </div>
        </PageContainer>
      ) : null}

      <StorySection
        eyebrow={t("catering.story.eyebrow")}
        headline={t("catering.story.headline")}
      >
        <Paragraphs text={t("catering.story.body")} />
      </StorySection>

      <PageContainer as="section">
        <SectionDivider className="mb-8">
          {t("catering.formats.heading")}
        </SectionDivider>
        <ul className="grid gap-8 md:grid-cols-3 md:gap-10">
          {getFormats(t).map((format, index) => (
            <li key={index} className="flex flex-col gap-2">
              <h3 className="text-xl font-light tracking-tight md:text-2xl">
                {format.title}
              </h3>
              <p className="text-muted-foreground font-light whitespace-pre-line">
                {format.body}
              </p>
            </li>
          ))}
        </ul>
      </PageContainer>

      <StorySection
        eyebrow={t("catering.menu.eyebrow")}
        headline={t("catering.menu.headline")}
      >
        <p className="whitespace-pre-line">{t("catering.menu.body")}</p>
        <ol className="bg-card text-card-foreground mt-2 flex flex-col divide-y border px-5 md:px-8">
          {getCourses(t).map((course, index) => (
            <li key={index} className="flex flex-col gap-1 py-5">
              <Eyebrow variant="kicker" tone="light">
                {course.course}
              </Eyebrow>
              <span className="text-foreground text-lg md:text-xl">
                {course.dish}
              </span>
              <span className="text-muted-foreground text-sm md:text-base">
                {course.story}
              </span>
            </li>
          ))}
        </ol>
      </StorySection>

      <StorySection
        eyebrow={t("catering.workshop.eyebrow")}
        headline={t("catering.workshop.headline")}
      >
        <Paragraphs text={t("catering.workshop.body")} />
      </StorySection>

      <StorySection
        eyebrow={t("catering.pricing.eyebrow")}
        headline={t("catering.pricing.headline")}
      >
        <Paragraphs text={t("catering.pricing.body")} />
        <ul className="bg-card text-card-foreground flex flex-col divide-y border px-5 md:px-8">
          {/* spans, not headings and paragraphs: those get a text halo from
              the root layout, which would cover the line above on the card */}
          {getPrices(t).map((option, index) => (
            <li key={index} className="flex flex-col gap-1 py-5">
              <div className="text-foreground flex flex-wrap items-baseline justify-between gap-x-6">
                <span className="text-lg md:text-xl">{option.title}</span>
                <span className="font-semibold">{option.price}</span>
              </div>
              <span className="text-muted-foreground text-sm whitespace-pre-line md:text-base">
                {option.body}
              </span>
            </li>
          ))}
        </ul>
        {pricingNote ? (
          <p className="text-sm whitespace-pre-line">{pricingNote}</p>
        ) : null}
      </StorySection>

      <FeatureSection
        eyebrow={t("catering.contact.eyebrow")}
        headline={t("catering.contact.headline")}
        className="pb-0 md:pb-0"
      >
        <p className="whitespace-pre-line">
          {t("catering.contact.body", { email: CONTACT_EMAIL })}
        </p>
        <ContactButton />
      </FeatureSection>
    </main>
  );
}

function ContactButton({ className }: { className?: string }) {
  const t = useText();
  const subject = encodeURIComponent(t("catering.contact.subject"));

  return (
    <a
      href={`mailto:${CONTACT_EMAIL}?subject=${subject}`}
      className={cn(buttonVariants({ size: "lg" }), "w-fit", className)}
    >
      {t("catering.contact.button")}
    </a>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <PageContainer className="grow pt-14 pb-32 md:pt-20">
      <RouteErrorContent error={error} />
    </PageContainer>
  );
}
