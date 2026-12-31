import type { ReactNode } from "react";

import {
  Eyebrow,
  GlyphTrio,
  PageContainer,
  toneClassNames,
  type Tone,
} from "~/components/section";
import type { GlyphWord } from "~/features/sitelen/sprite";
import { cn } from "~/lib/utils";

/** The catering page's small headings, large enough to be read as headings. */
export const cateringEyebrowClassName =
  "font-heading text-xl leading-snug md:text-2xl";

const bodyClassName = "text-lg leading-relaxed md:text-xl md:leading-relaxed";

export function SectionHeading({
  eyebrow,
  headline,
  tone = "primary",
}: {
  eyebrow?: string | null;
  headline: string;
  tone?: "primary" | "light";
}) {
  return (
    <div className="flex flex-col gap-2 md:gap-3">
      {eyebrow ? (
        <Eyebrow tone={tone} className={cateringEyebrowClassName}>
          {eyebrow}
        </Eyebrow>
      ) : null}
      <h2 className="text-[2.1rem] leading-[1.08] tracking-tight md:text-5xl">
        {headline}
      </h2>
    </div>
  );
}

/** Heading, a few lines under it, then whatever the section shows. */
export function PlainSection({
  eyebrow,
  headline,
  intro,
  children,
}: {
  eyebrow?: string | null;
  headline: string;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <PageContainer as="section" className="py-9 md:py-14">
      <SectionHeading eyebrow={eyebrow} headline={headline} />
      {intro ? (
        <div
          className={cn(
            "text-muted-foreground mt-4 flex max-w-3xl flex-col gap-4 md:mt-5",
            bodyClassName,
          )}
        >
          {intro}
        </div>
      ) : null}
      {children ? <div className="mt-6 md:mt-9">{children}</div> : null}
    </PageContainer>
  );
}

/** The same on a band of coloured paper. */
export function BandSection({
  tone,
  eyebrow,
  headline,
  glyphs,
  intro,
  children,
}: {
  tone: Tone;
  eyebrow?: string | null;
  headline: string;
  glyphs?: [GlyphWord, GlyphWord, GlyphWord];
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="px-3 py-6 md:px-4 md:py-9">
      <div
        className={cn(
          "rounded-page",
          toneClassNames[tone],
          tone === "sage" && "paper-green",
        )}
      >
        <PageContainer as="div" className="py-9 max-md:px-6 md:py-16">
          <div className="grid items-center gap-x-12 gap-y-5 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex max-w-3xl flex-col items-start gap-4 md:gap-5">
              <SectionHeading
                eyebrow={eyebrow}
                headline={headline}
                tone="light"
              />
              {intro ? (
                <div
                  className={cn(
                    "text-muted-foreground flex flex-col items-start gap-5",
                    bodyClassName,
                  )}
                >
                  {intro}
                </div>
              ) : null}
            </div>
            {glyphs ? <GlyphTrio words={glyphs} /> : null}
          </div>
          {children ? <div className="mt-7 md:mt-10">{children}</div> : null}
        </PageContainer>
      </div>
    </section>
  );
}
