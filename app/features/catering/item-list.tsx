import { Link } from "react-router";

import type { SectionLayout } from "./catering";

import { toneClassNames, type Tone } from "~/components/section";
import { Paragraphs } from "~/components/story-section";
import { Glyph, type GlyphWord } from "~/features/sitelen/sprite";
import { cn } from "~/lib/utils";

/** One point of a section: a step, a dish, a price, a way to do it. */
export interface Item {
  title: string;
  body: string;
  /** small line above the title */
  label?: string;
  /** set apart from the text, e.g. a price */
  aside?: string;
  /** its symbol, shown on cards and in the list without numbers */
  glyph?: GlyphWord;
  /** its card's colour, when it has one of its own */
  tone?: Tone;
  /** makes the whole point a link, with a line saying what it opens */
  link?: { to: string; label: string };
}

/**
 * What the points sit on: the page itself, a band of coloured paper, or the
 * dark one.
 */
type Surface = "page" | "band" | "ink";

interface Look {
  /** numbers, labels and prices */
  accent: string;
  line: string;
  /** the sheet under numbered rows, and under cards without a colour */
  sheet: string;
}

const LOOKS: Record<Surface, Look> = {
  page: {
    accent: "text-green-deep",
    line: "border-green-deep/25",
    sheet: "bg-[color-mix(in_oklab,var(--sage)_28%,white)]",
  },
  band: {
    accent: "text-foreground",
    line: "border-foreground/25",
    sheet: "bg-white/55",
  },
  ink: {
    accent: "text-primary",
    line: "border-foreground/25",
    sheet: "bg-white/10",
  },
};

/**
 * A section's points in the style an admin chose for it at /admin/catering:
 * numbered rows, rows without numbers, cards, or plain text.
 */
export function ItemList({
  items,
  layout,
  surface = "page",
  tone,
}: {
  items: Item[];
  /** null: the section has no points */
  layout: SectionLayout | null;
  surface?: Surface;
  /** the cards' colour, unless a point brings its own */
  tone?: Tone;
}) {
  if (items.length === 0 || !layout) return null;
  const look = LOOKS[surface];

  switch (layout) {
    case "numbered":
      return <Rows items={items} look={look} numbered />;
    case "lines":
      return <Rows items={items} look={look} />;
    case "cards":
      return (
        <Cards
          items={items}
          look={look}
          tone={tone}
          compact={surface !== "page"}
        />
      );
    case "text":
      return <PlainText items={items} look={look} />;
  }
}

/** What a point looks like while the pointer is on it, when it's a link. */
const linkedClassName =
  "has-focus-visible:outline-ring has-focus-visible:rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-4";

function ItemTitle({ item, className }: { item: Item; className: string }) {
  return (
    <h3 className={cn("tracking-tight", className)}>
      {item.link ? (
        // stretched over the whole point, so its symbol is the link too
        <Link
          to={item.link.to}
          prefetch="intent"
          className="outline-hidden after:absolute after:inset-0"
        >
          {item.title}
        </Link>
      ) : (
        item.title
      )}
    </h3>
  );
}

function LinkLine({ item, className }: { item: Item; className?: string }) {
  if (!item.link) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "decoration-foreground/35 group-hover:decoration-foreground w-fit text-lg font-semibold underline decoration-2 underline-offset-6",
        className,
      )}
    >
      {item.link.label}
    </span>
  );
}

function ItemBody({ item }: { item: Item }) {
  if (!item.body) return null;
  return (
    <div className="flex flex-col gap-4 text-lg leading-relaxed">
      <Paragraphs text={item.body} />
    </div>
  );
}

const glyphHoverClassName =
  "transition-transform duration-300 group-has-[a]:group-hover:scale-110 group-has-[a]:group-hover:-rotate-6 motion-reduce:transform-none";

/**
 * Rows between thin lines: what it is on the left, the text on the right, or
 * under it on phones. Numbered ones get a big number and a sheet of their
 * own; without numbers, a point's symbol takes that place.
 */
function Rows({
  items,
  look,
  numbered = false,
}: {
  items: Item[];
  look: Look;
  numbered?: boolean;
}) {
  const List = numbered ? "ol" : "ul";
  const marked = numbered || items.some((item) => item.glyph);

  return (
    <List
      className={cn(
        numbered
          ? ["rounded-page px-5 md:px-10", look.sheet]
          : ["border-y", look.line],
      )}
    >
      {items.map((item, index) => (
        <li
          key={index}
          className={cn(
            "group relative grid gap-x-3 gap-y-2 border-b py-6 last:border-b-0 md:gap-x-8",
            numbered ? "md:py-9" : "md:py-7",
            marked
              ? numbered
                ? "grid-cols-[2.75rem_minmax(0,1fr)] md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,1.35fr)]"
                : "grid-cols-[3.5rem_minmax(0,1fr)] md:grid-cols-[5rem_minmax(0,1fr)_minmax(0,1.35fr)]"
              : "md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]",
            look.line,
            item.link && linkedClassName,
          )}
        >
          {numbered ? (
            <span
              aria-hidden="true"
              className={cn(
                "font-heading text-4xl leading-none font-semibold md:text-6xl",
                look.accent,
              )}
            >
              {index + 1}
            </span>
          ) : marked ? (
            <span>
              {item.glyph ? (
                <Glyph
                  word={item.glyph}
                  className={cn("size-14 md:size-20", glyphHoverClassName)}
                />
              ) : null}
            </span>
          ) : null}
          <div className="flex flex-col gap-1">
            {item.label ? (
              <span
                className={cn(
                  "text-base font-semibold md:text-lg",
                  look.accent,
                )}
              >
                {item.label}
              </span>
            ) : null}
            <ItemTitle
              item={item}
              className="text-2xl leading-tight md:text-3xl"
            />
          </div>
          <div
            className={cn(
              "flex flex-col gap-1",
              marked && "col-start-2 md:col-start-3",
            )}
          >
            <Aside item={item} look={look} />
            <ItemBody item={item} />
            <LinkLine item={item} className="mt-2" />
          </div>
        </li>
      ))}
    </List>
  );
}

function Aside({ item, look }: { item: Item; look: Look }) {
  if (!item.aside) return null;
  return (
    <span
      className={cn(
        "font-heading text-2xl leading-tight font-semibold md:text-3xl",
        look.accent,
      )}
    >
      {item.aside}
    </span>
  );
}

function Cards({
  items,
  look,
  tone,
  compact,
}: {
  items: Item[];
  look: Look;
  tone?: Tone;
  /** on a band: the symbol stands beside the text on phones */
  compact: boolean;
}) {
  const inTwos = items.length === 2 || items.length === 4;

  return (
    <ul
      className={cn(
        "grid gap-3 md:gap-5",
        inTwos ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3",
        items.length === 3 && "md:grid-cols-3",
        items.length === 1 && "md:grid-cols-1 lg:grid-cols-1",
      )}
    >
      {items.map((item, index) => {
        const itemTone = item.tone ?? tone;
        return (
          <li
            key={index}
            className={cn(
              "group rounded-page relative flex gap-4",
              compact
                ? "p-5 md:flex-col md:gap-3 md:p-7"
                : "flex-col gap-2 p-6 md:p-8",
              itemTone ? toneClassNames[itemTone] : look.sheet,
              itemTone === "sage" && "paper-green",
              item.link && [
                linkedClassName,
                "has-focus-visible:rounded-page transition-transform duration-300 hover:-translate-y-1 motion-reduce:transform-none",
              ],
            )}
          >
            {item.glyph ? (
              <Glyph
                word={item.glyph}
                delay={index * 200}
                className={cn(
                  "shrink-0",
                  compact
                    ? "-ml-1 size-16 md:size-24"
                    : "-ml-2 size-24 md:size-28",
                  glyphHoverClassName,
                )}
              />
            ) : null}
            <div className="flex grow flex-col gap-2">
              {item.label ? (
                <span className="text-foreground text-base font-semibold md:text-lg">
                  {item.label}
                </span>
              ) : null}
              <ItemTitle
                item={item}
                className="text-[1.65rem] leading-tight md:text-3xl"
              />
              {item.aside ? (
                <span className="font-heading text-primary text-2xl leading-tight font-semibold md:text-3xl">
                  {item.aside}
                </span>
              ) : null}
              <ItemBody item={item} />
              <LinkLine item={item} className="mt-auto pt-2" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PlainText({ items, look }: { items: Item[]; look: Look }) {
  return (
    <ul className="flex max-w-3xl flex-col gap-6 md:gap-8">
      {items.map((item, index) => (
        <li
          key={index}
          className={cn(
            "group relative flex flex-col gap-1",
            item.link && linkedClassName,
          )}
        >
          {item.label ? (
            <span className={cn("text-base font-semibold", look.accent)}>
              {item.label}
            </span>
          ) : null}
          <div className="flex flex-wrap items-baseline gap-x-4">
            <ItemTitle
              item={item}
              className="text-xl leading-snug md:text-2xl"
            />
            {item.aside ? (
              <span
                className={cn(
                  "font-heading text-xl font-semibold md:text-2xl",
                  look.accent,
                )}
              >
                {item.aside}
              </span>
            ) : null}
          </div>
          <ItemBody item={item} />
          <LinkLine item={item} className="mt-1" />
        </li>
      ))}
    </ul>
  );
}
