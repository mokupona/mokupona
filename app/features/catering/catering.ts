import type { Tone } from "~/components/section";
import type { GlyphWord } from "~/features/sitelen/sprite";

/**
 * The sections the catering page comes with, in the order they start out in.
 * Admins reorder, hide, remove and add them at /admin/catering; the rows of
 * a fresh database are in the add_catering_admin migration.
 */
export const BUILT_IN_SECTIONS = [
  "experience",
  "photos",
  "workshop",
  "dinner",
  "formats",
  "process",
  "menu",
  "pricing",
  "contact",
] as const;
export type BuiltInSection = (typeof BUILT_IN_SECTIONS)[number];

export const CUSTOM_SECTION = "custom";

export function isBuiltInSection(kind: string): kind is BuiltInSection {
  return (BUILT_IN_SECTIONS as readonly string[]).includes(kind);
}

/** The backgrounds an admin's own section can have. */
export const CUSTOM_TONES = ["plain", "sage", "teal", "blush", "ink"] as const;
export type CustomTone = (typeof CUSTOM_TONES)[number];

export function toCustomTone(value: string | null): CustomTone {
  return CUSTOM_TONES.find((tone) => tone === value) ?? "plain";
}

/** The ways a section can show its points. */
export const SECTION_LAYOUTS = ["numbered", "lines", "cards", "text"] as const;
export type SectionLayout = (typeof SECTION_LAYOUTS)[number];

/** Until an admin picks one. Kinds that aren't here have no points to show. */
const DEFAULT_LAYOUTS: Record<string, SectionLayout> = {
  experience: "cards",
  workshop: "cards",
  dinner: "cards",
  formats: "cards",
  process: "numbered",
  menu: "lines",
  pricing: "cards",
  custom: "cards",
} satisfies Partial<
  Record<BuiltInSection | typeof CUSTOM_SECTION, SectionLayout>
>;

/** The layout a section shows its points in, or null when it has none. */
export function layoutOf(section: {
  kind: string;
  layout: string | null;
  items: string | null;
}): SectionLayout | null {
  if (!Object.hasOwn(DEFAULT_LAYOUTS, section.kind)) return null;
  if (
    section.kind === CUSTOM_SECTION &&
    parseItems(section.items).length === 0
  ) {
    return null;
  }
  return (
    SECTION_LAYOUTS.find((layout) => layout === section.layout) ??
    DEFAULT_LAYOUTS[section.kind]
  );
}

/**
 * The points of an admin's own section: set apart by empty lines, the first
 * line of each is its title and the rest its text.
 */
export function parseItems(
  text: string | null,
): { title: string; body: string }[] {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const [title, ...rest] = block.split("\n");
      return { title: title.trim(), body: rest.join("\n").trim() };
    });
}

/** The three ways to do it; each symbol can open a gallery of its own. */
export const CATERING_GALLERIES = ["apero", "tavolata", "served"] as const;
export type CateringGallery = (typeof CATERING_GALLERIES)[number];

export function isCateringGallery(value: string): value is CateringGallery {
  return (CATERING_GALLERIES as readonly string[]).includes(value);
}

/** a drink, a crowd, a plate */
export const GALLERY_LOOK: Record<
  CateringGallery,
  { glyph: GlyphWord; tone: Tone }
> = {
  apero: { glyph: "telo", tone: "sage" },
  tavolata: { glyph: "kulupu", tone: "teal" },
  served: { glyph: "pan", tone: "blush" },
};

/** Where a photo hangs: in a section of the page, or in a symbol's gallery. */
export type CateringPlace =
  { sectionId: string } | { gallery: CateringGallery };

/** Where requests from the contact form land. */
export const CATERING_INBOX = "contact@mokupona.ch";
