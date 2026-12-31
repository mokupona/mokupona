import type { ReactNode } from "react";

import {
  Eyebrow,
  GlyphTrio,
  PageContainer,
  toneClassNames,
  type Tone,
} from "~/components/section";
import { RichText, type RichTextTags } from "~/features/site-text/rich-text";
import type { GlyphWord } from "~/features/sitelen/sprite";
import { cn } from "~/lib/utils";

/** Splits a text on blank lines, so admins can write several paragraphs. */
export function Paragraphs({
  text,
  tags,
}: {
  text: string;
  tags?: RichTextTags;
}) {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => (
      <p key={index} className="whitespace-pre-line">
        <RichText text={paragraph} tags={tags} />
      </p>
    ));
}

/** Heading on the left, story on the right — the main rhythm of the story pages. */
export function StorySection({
  eyebrow,
  headline,
  children,
}: {
  eyebrow: string;
  headline: string;
  children: ReactNode;
}) {
  return (
    <PageContainer as="section">
      <div className="grid items-start gap-4 py-10 md:grid-cols-[1fr_1.2fr] md:gap-14 md:py-16">
        <div className="flex flex-col gap-3 md:gap-4">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="text-3xl leading-[1.1] tracking-tight md:text-4xl">
            {headline}
          </h2>
        </div>
        <div className="text-muted-foreground flex flex-col gap-4 text-lg leading-relaxed">
          {children}
        </div>
      </div>
    </PageContainer>
  );
}

/** A page's big moment: a band of coloured paper with a larger headline. */
export function FeatureSection({
  eyebrow,
  headline,
  tone,
  glyphs,
  className,
  children,
}: {
  eyebrow: string;
  headline: string;
  tone: Tone;
  glyphs: [GlyphWord, GlyphWord, GlyphWord];
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("px-3 py-8 md:px-4 md:py-12", className)}>
      <div className={cn("rounded-page", toneClassNames[tone])}>
        <PageContainer
          as="div"
          className="grid items-center gap-x-12 gap-y-6 py-10 max-md:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:py-20"
        >
          <div className="flex max-w-2xl flex-col items-start gap-4 md:gap-5">
            <Eyebrow tone="light">{eyebrow}</Eyebrow>
            <h2 className="text-4xl leading-[1.05] tracking-tight md:text-5xl">
              {headline}
            </h2>
            <div className="text-muted-foreground flex flex-col items-start gap-5 text-lg leading-relaxed">
              {children}
            </div>
          </div>
          <GlyphTrio words={glyphs} />
        </PageContainer>
      </div>
    </section>
  );
}
