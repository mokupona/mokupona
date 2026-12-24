import type { ReactNode } from "react";

import { HandDrawnRule } from "~/components/hand-drawn";
import { Eyebrow, PageContainer } from "~/components/section";
import { RichText, type RichTextTags } from "~/features/site-text/rich-text";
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
      <div className="grid items-start gap-3 py-14 md:grid-cols-[1fr_1.2fr] md:gap-12 md:py-24">
        <div className="flex flex-col gap-3 md:gap-4">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="text-2xl leading-tight font-light tracking-tight md:text-3xl">
            {headline}
          </h2>
        </div>
        <div className="text-muted-foreground flex flex-col gap-4 text-base font-light md:text-lg">
          {children}
        </div>
      </div>
    </PageContainer>
  );
}

/** A single wide column with a larger headline, for a page's big moments. */
export function FeatureSection({
  eyebrow,
  headline,
  className,
  children,
}: {
  eyebrow: string;
  headline: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <PageContainer as="section">
      <div
        className={cn(
          "flex max-w-3xl flex-col gap-5 py-16 md:gap-6 md:py-28",
          className,
        )}
      >
        <HandDrawnRule className="text-crayon/45 w-32" />
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="text-3xl leading-tight font-light tracking-tight text-balance md:text-4xl">
          {headline}
        </h2>
        <div className="text-muted-foreground flex flex-col gap-5 text-lg font-light md:text-xl">
          {children}
        </div>
      </div>
    </PageContainer>
  );
}
