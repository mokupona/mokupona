import { cva, type VariantProps } from "class-variance-authority";
import { ChevronLeftIcon } from "lucide-react";
import type { ComponentProps, ElementType, ReactNode } from "react";
import { Link } from "react-router";

import {
  HandwrittenHeading,
  type HandwrittenHeadingName,
} from "~/components/handwritten-heading";
import { Glyph, type GlyphWord } from "~/features/sitelen/sprite";
import { cn } from "~/lib/utils";

export const pageTitleClassName =
  "text-3xl leading-[1.1] tracking-tight md:text-4xl";

export function PageContainer({
  as: Component = "main",
  className,
  children,
  ...rest
}: ComponentProps<"main"> & { as?: ElementType }) {
  return (
    <Component
      className={cn("mx-auto w-full max-w-6xl px-5 md:px-10", className)}
      {...rest}
    >
      {children}
    </Component>
  );
}

export function BackLink({
  to,
  prefetch,
  className,
  children,
}: {
  to: string;
  prefetch?: "intent";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      prefetch={prefetch}
      className={cn(
        "text-muted-foreground hover:text-foreground mb-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium transition-colors",
        className,
      )}
    >
      <ChevronLeftIcon className="size-4" />
      {children}
    </Link>
  );
}

export const pillVariants = cva(
  "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold",
  {
    variants: {
      accent: {
        true: "border-primary/35 bg-primary/10 text-accent-light",
        false: "text-muted-foreground",
      },
    },
    defaultVariants: {
      accent: false,
    },
  },
);

const eyebrowVariants = cva("block font-semibold", {
  variants: {
    variant: {
      tracked: "text-sm",
      kicker: "text-sm",
    },
    tone: {
      primary: "text-primary",
      light: "text-accent-light",
      label: "text-muted-foreground",
      onPrimary: "text-primary-foreground/70",
    },
  },
  defaultVariants: {
    variant: "tracked",
    tone: "primary",
  },
});

export function Eyebrow({
  variant,
  tone,
  className,
  children,
  ...rest
}: VariantProps<typeof eyebrowVariants> &
  Omit<ComponentProps<"span">, "children"> & {
    children: ReactNode;
  }) {
  return (
    <span
      className={cn(eyebrowVariants({ variant, tone }), className)}
      {...rest}
    >
      {children}
    </span>
  );
}

export function SectionDivider({
  className,
  /** When set, the drawn heading is the label and `children` go unused. */
  handwritten,
  children,
}: {
  className?: string;
  handwritten?: HandwrittenHeadingName;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      {handwritten ? (
        <HandwrittenHeading name={handwritten} />
      ) : (
        <span className="font-heading text-2xl font-semibold tracking-tight md:text-3xl">
          {children}
        </span>
      )}
    </div>
  );
}

export function SecondaryCTA({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "decoration-foreground/35 hover:decoration-foreground focus-visible:outline-ring w-fit rounded-sm text-base font-semibold underline decoration-2 underline-offset-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export const chipVariants = cva("rounded-full border transition-colors", {
  variants: {
    active: {
      true: "border-transparent bg-ink-strong text-paper font-semibold",
      false: "bg-card text-muted-foreground hover:text-foreground",
    },
    size: {
      default:
        "inline-flex items-center min-h-9 px-4 py-1.5 text-sm font-semibold whitespace-nowrap",
      nav: "block px-3 py-2 text-sm md:rounded-md",
    },
  },
  compoundVariants: [
    { active: false, size: "default", class: "hover:border-foreground/20" },
    {
      active: false,
      size: "nav",
      class: "md:hover:bg-foreground/5 md:border-transparent md:bg-transparent",
    },
  ],
  defaultVariants: {
    active: false,
    size: "default",
  },
});

/** The flat colours a band or panel can be cut from (see tailwind.css). */
export type Tone = "ink" | "sage" | "teal" | "blush";

export const toneClassNames: Record<Tone, string> = {
  ink: "tone-ink",
  sage: "tone-sage",
  teal: "tone-teal",
  blush: "tone-blush",
};

/**
 * A page's opening: a full-width sheet of coloured paper with the title on
 * the left and a few cut-paper glyphs laid out on the right. The glyphs are
 * toki pona words that say what the page is about.
 */
export function PageHeader({
  tone,
  glyphs,
  eyebrow,
  title,
  intro,
  children,
}: {
  tone: Tone;
  glyphs: [GlyphWord, GlyphWord, GlyphWord];
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="px-3 pt-3 md:px-4">
      <div
        className={cn(
          "rounded-page relative overflow-hidden",
          toneClassNames[tone],
        )}
      >
        <PageContainer
          as="div"
          className="grid items-center gap-x-10 gap-y-6 py-8 max-md:px-6 md:min-h-88 md:grid-cols-[minmax(0,1fr)_auto] md:py-14"
        >
          <div className="flex flex-col items-start gap-3 md:gap-4">
            {eyebrow ? <Eyebrow tone="light">{eyebrow}</Eyebrow> : null}
            <h1 className="text-[2.6rem] leading-[1.02] tracking-tight md:text-6xl">
              {title}
            </h1>
            {intro ? (
              <p className="text-muted-foreground max-w-xl text-lg whitespace-pre-line md:text-xl">
                {intro}
              </p>
            ) : null}
            {children}
          </div>
          <GlyphTrio words={glyphs} />
        </PageContainer>
      </div>
    </header>
  );
}

/** Three glyphs set down by hand: a row on phones, a loose pile beside it. */
export function GlyphTrio({
  words: [first, second, third],
  className,
}: {
  words: [GlyphWord, GlyphWord, GlyphWord];
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex gap-2 max-md:order-first md:relative md:h-64 md:w-72",
        className,
      )}
    >
      <Glyph
        word={first}
        className="size-16 -rotate-6 md:absolute md:top-0 md:left-2 md:size-36"
      />
      <Glyph
        word={second}
        delay={250}
        className="size-16 rotate-3 md:absolute md:top-6 md:right-0 md:size-32"
      />
      <Glyph
        word={third}
        delay={500}
        className="size-16 -rotate-2 md:absolute md:bottom-0 md:left-20 md:size-32 md:rotate-6"
      />
    </div>
  );
}

export const segmentGroupClassName = "bg-muted flex rounded-md p-1";

export const segmentVariants = cva(
  "flex h-9 flex-1 items-center justify-center rounded-[9px] text-sm font-semibold transition-colors",
  {
    variants: {
      active: {
        true: "bg-card text-foreground shadow-sm",
        false: "text-muted-foreground hover:text-foreground",
      },
    },
    defaultVariants: {
      active: false,
    },
  },
);
