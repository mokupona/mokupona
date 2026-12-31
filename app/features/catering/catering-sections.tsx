import type { ReactNode } from "react";

import {
  CATERING_GALLERIES,
  CATERING_INBOX,
  GALLERY_LOOK,
  toCustomTone,
  type BuiltInSection,
  type CateringGallery,
} from "./catering";
import {
  BandSection,
  cateringEyebrowClassName,
  PlainSection,
} from "./catering-layout";
import type { CateringSectionModel } from "./catering.server";
import { ItemList, type Item } from "./item-list";
import { SectionPhotos } from "./section-photos";

import { PageContainer } from "~/components/section";
import { Paragraphs } from "~/components/story-section";
import { useText } from "~/features/site-text/site-text-context";
import type { Text } from "~/features/site-text/text";

interface SectionProps {
  section: CateringSectionModel;
  openGalleries: CateringGallery[];
  /** the button that opens the contact form */
  contactButton: ReactNode;
}

const BUILT_IN: Record<BuiltInSection, (props: SectionProps) => ReactNode> = {
  experience: ExperienceSection,
  photos: PhotosSection,
  workshop: WorkshopSection,
  dinner: DinnerSection,
  formats: FormatsSection,
  process: ProcessSection,
  menu: MenuSection,
  pricing: PricingSection,
  contact: ContactSection,
};

/** One section of the page, whichever kind it is. */
export function CateringSectionView(props: SectionProps) {
  const { section } = props;
  if (section.kind === "custom") return <CustomSection {...props} />;
  // a kind a newer or older version of the site knew
  if (!Object.hasOwn(BUILT_IN, section.kind)) return null;
  const Section = BUILT_IN[section.kind as BuiltInSection];
  return <Section {...props} />;
}

function photosUnder(section: CateringSectionModel) {
  return section.photos.length > 0 ? (
    <SectionPhotos photos={section.photos} className="mt-6 md:mt-9" />
  ) : null;
}

/** the symbols: community, talk and stories, food */
function getExperience(t: Text): Item[] {
  return [
    {
      title: t("catering.experience.community.title"),
      body: t("catering.experience.community.body"),
      glyph: "kulupu",
    },
    {
      title: t("catering.experience.stories.title"),
      body: t("catering.experience.stories.body"),
      glyph: "toki",
    },
    {
      title: t("catering.experience.food.title"),
      body: t("catering.experience.food.body"),
      glyph: "moku",
    },
  ];
}

function ExperienceSection({ section }: SectionProps) {
  const t = useText();
  return (
    <BandSection
      tone="teal"
      eyebrow={t("catering.experience.eyebrow")}
      headline={t("catering.experience.headline")}
      intro={<Paragraphs text={t("catering.experience.body")} />}
    >
      <ItemList
        layout={section.layout}
        surface="band"
        items={getExperience(t)}
      />
      {photosUnder(section)}
    </BandSection>
  );
}

function PhotosSection({ section }: SectionProps) {
  const t = useText();
  if (section.photos.length === 0) return null;
  return (
    <PageContainer as="section" className="py-6 md:py-9">
      <h2 className="sr-only">{t("catering.photos.heading")}</h2>
      <SectionPhotos photos={section.photos} priority />
    </PageContainer>
  );
}

/** the symbols: writing it down, then telling it */
function getWorkshopParts(t: Text): Item[] {
  return [
    {
      label: t("catering.workshop.first.label"),
      title: t("catering.workshop.first.title"),
      body: t("catering.workshop.first.body"),
      glyph: "sitelen",
    },
    {
      label: t("catering.workshop.second.label"),
      title: t("catering.workshop.second.title"),
      body: t("catering.workshop.second.body"),
      glyph: "toki",
    },
  ];
}

function WorkshopSection({ section }: SectionProps) {
  const t = useText();
  const note = t("catering.workshop.note");
  return (
    <PlainSection
      eyebrow={t("catering.workshop.eyebrow")}
      headline={t("catering.workshop.headline")}
      intro={<Paragraphs text={t("catering.workshop.body")} />}
    >
      <ItemList
        layout={section.layout}
        tone="blush"
        items={getWorkshopParts(t)}
      />
      {note ? (
        <p className="text-muted-foreground mt-6 max-w-3xl text-lg leading-relaxed whitespace-pre-line md:mt-8 md:text-xl">
          {note}
        </p>
      ) : null}
      {photosUnder(section)}
    </PlainSection>
  );
}

function DinnerSection({ section }: SectionProps) {
  const t = useText();
  return (
    <PlainSection
      eyebrow={t("catering.story.eyebrow")}
      headline={t("catering.story.headline")}
      intro={<Paragraphs text={t("catering.story.body")} />}
    >
      <ItemList
        layout={section.layout}
        tone="teal"
        items={[
          {
            title: t("catering.dinner.first.title"),
            body: t("catering.dinner.first.body"),
          },
          {
            title: t("catering.dinner.second.title"),
            body: t("catering.dinner.second.body"),
          },
          {
            title: t("catering.dinner.third.title"),
            body: t("catering.dinner.third.body"),
          },
          {
            title: t("catering.dinner.fourth.title"),
            body: t("catering.dinner.fourth.body"),
          },
        ]}
      />
      {photosUnder(section)}
    </PlainSection>
  );
}

export function getFormat(gallery: CateringGallery, t: Text) {
  switch (gallery) {
    case "apero":
      return {
        title: t("catering.formats.apero.title"),
        body: t("catering.formats.apero.body"),
      };
    case "tavolata":
      return {
        title: t("catering.formats.tavolata.title"),
        body: t("catering.formats.tavolata.body"),
      };
    case "served":
      return {
        title: t("catering.formats.served.title"),
        body: t("catering.formats.served.body"),
      };
  }
}

function FormatsSection({ section, openGalleries }: SectionProps) {
  const t = useText();
  return (
    <PlainSection headline={t("catering.formats.heading")}>
      <ItemList
        layout={section.layout}
        items={CATERING_GALLERIES.map((gallery) => ({
          ...getFormat(gallery, t),
          ...GALLERY_LOOK[gallery],
          ...(openGalleries.includes(gallery) && {
            link: {
              to: `/catering/gallery/${gallery}`,
              label: t("catering.gallery.open"),
            },
          }),
        }))}
      />
      {photosUnder(section)}
    </PlainSection>
  );
}

function ProcessSection({ section }: SectionProps) {
  const t = useText();
  return (
    <PlainSection
      eyebrow={t("catering.process.eyebrow")}
      headline={t("catering.process.headline")}
    >
      <ItemList
        layout={section.layout}
        items={[
          {
            title: t("catering.process.first.title"),
            body: t("catering.process.first.body"),
          },
          {
            title: t("catering.process.second.title"),
            body: t("catering.process.second.body"),
          },
          {
            title: t("catering.process.third.title"),
            body: t("catering.process.third.body"),
          },
          {
            title: t("catering.process.fourth.title"),
            body: t("catering.process.fourth.body"),
          },
          {
            title: t("catering.process.fifth.title"),
            body: t("catering.process.fifth.body"),
          },
        ]}
      />
      {photosUnder(section)}
    </PlainSection>
  );
}

function MenuSection({ section }: SectionProps) {
  const t = useText();
  return (
    <PlainSection
      eyebrow={t("catering.menu.eyebrow")}
      headline={t("catering.menu.headline")}
      intro={<Paragraphs text={t("catering.menu.body")} />}
    >
      <ItemList
        layout={section.layout}
        items={[
          {
            label: t("catering.menu.first.course"),
            title: t("catering.menu.first.dish"),
            body: t("catering.menu.first.story"),
          },
          {
            label: t("catering.menu.second.course"),
            title: t("catering.menu.second.dish"),
            body: t("catering.menu.second.story"),
          },
          {
            label: t("catering.menu.third.course"),
            title: t("catering.menu.third.dish"),
            body: t("catering.menu.third.story"),
          },
          {
            label: t("catering.menu.fourth.course"),
            title: t("catering.menu.fourth.dish"),
            body: t("catering.menu.fourth.story"),
          },
          {
            label: t("catering.menu.fifth.course"),
            title: t("catering.menu.fifth.dish"),
            body: t("catering.menu.fifth.story"),
          },
        ]}
      />
      {photosUnder(section)}
    </PlainSection>
  );
}

function PricingSection({ section }: SectionProps) {
  const t = useText();
  const note = t("catering.pricing.note");
  return (
    <PlainSection
      eyebrow={t("catering.pricing.eyebrow")}
      headline={t("catering.pricing.headline")}
      intro={<Paragraphs text={t("catering.pricing.body")} />}
    >
      <ItemList
        layout={section.layout}
        tone="blush"
        items={[
          {
            title: t("catering.pricing.shared.title"),
            aside: t("catering.pricing.shared.price"),
            body: t("catering.pricing.shared.body"),
          },
          {
            title: t("catering.pricing.table.title"),
            aside: t("catering.pricing.table.price"),
            body: t("catering.pricing.table.body"),
          },
          {
            title: t("catering.pricing.full.title"),
            aside: t("catering.pricing.full.price"),
            body: t("catering.pricing.full.body"),
          },
        ]}
      />
      {note ? (
        <p className="text-muted-foreground mt-5 max-w-3xl text-base leading-relaxed whitespace-pre-line md:text-lg">
          {note}
        </p>
      ) : null}
      {photosUnder(section)}
    </PlainSection>
  );
}

function ContactSection({ section, contactButton }: SectionProps) {
  const t = useText();
  return (
    <BandSection
      tone="sage"
      eyebrow={t("catering.contact.eyebrow")}
      headline={t("catering.contact.headline")}
      glyphs={["toki", "pona", "olin"]}
      intro={
        <>
          <p className="whitespace-pre-line">
            {t("catering.contact.body", { email: CATERING_INBOX })}
          </p>
          {contactButton}
        </>
      }
    >
      {photosUnder(section)}
    </BandSection>
  );
}

function CustomSection({ section }: SectionProps) {
  const tone = toCustomTone(section.tone);
  const content = {
    eyebrow: section.eyebrow,
    headline: section.headline ?? "",
    intro: section.body ? <Paragraphs text={section.body} /> : undefined,
    children:
      section.items.length > 0 || section.photos.length > 0 ? (
        <>
          <ItemList
            layout={section.layout}
            surface={
              tone === "plain" ? "page" : tone === "ink" ? "ink" : "band"
            }
            items={section.items}
          />
          {section.items.length > 0 ? (
            photosUnder(section)
          ) : (
            <SectionPhotos photos={section.photos} />
          )}
        </>
      ) : undefined,
  };
  return tone === "plain" ? (
    <PlainSection {...content} />
  ) : (
    <BandSection tone={tone} {...content} />
  );
}

/** The page header's small heading, in the page's larger size. */
export function HeaderEyebrow({ children }: { children: ReactNode }) {
  return <span className={cateringEyebrowClassName}>{children}</span>;
}
