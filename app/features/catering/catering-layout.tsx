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

export interface Step {
  title: string;
  body: ReactNode;
  /** small line above the title */
  label?: string;
  /** set apart on the right, e.g. a price */
  aside?: string;
}

/**
 * Numbered rows between thin lines on pale green: the number, what it is,
 * and what happens. On phones the text runs under the title.
 */
export function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="rounded-page bg-[color-mix(in_oklab,var(--sage)_28%,white)] px-5 md:px-10">
      {steps.map((step, index) => (
        <li
          key={index}
          className="border-green-deep/20 grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-b py-6 last:border-b-0 md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,1.35fr)] md:gap-x-8 md:py-9"
        >
          <span
            aria-hidden="true"
            className="font-heading text-green-deep text-4xl leading-none font-semibold md:text-6xl"
          >
            {index + 1}
          </span>
          <div className="flex flex-col gap-1">
            {step.label ? (
              <span className="text-green-deep text-base font-semibold md:text-lg">
                {step.label}
              </span>
            ) : null}
            <h3 className="text-2xl leading-tight tracking-tight md:text-3xl">
              {step.title}
            </h3>
          </div>
          <div className="col-start-2 flex flex-col gap-1 md:col-start-3">
            {step.aside ? (
              <span className="font-heading text-green-deep text-2xl leading-tight font-semibold md:text-3xl">
                {step.aside}
              </span>
            ) : null}
            <p className="text-foreground/85 text-lg leading-relaxed whitespace-pre-line">
              {step.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
