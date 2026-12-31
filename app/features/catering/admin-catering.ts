import { z } from "zod";

import {
  CUSTOM_SECTION,
  CUSTOM_TONES,
  isBuiltInSection,
  isCateringGallery,
  SECTION_LAYOUTS,
  type BuiltInSection,
  type CateringGallery,
  type CateringPlace,
  type SectionLayout,
} from "./catering";

/** What the admin area calls the sections and what each one is for. */
export const SECTION_INFO: Record<
  BuiltInSection,
  {
    label: string;
    description: string;
    /** the text to jump to in the text editor */
    textKey: string;
  }
> = {
  experience: {
    label: "The experience",
    description: "Community, stories and food: what people book us for.",
    textKey: "catering.experience.eyebrow",
  },
  photos: {
    label: "Photos",
    description: "One big photo and the others in a row under it.",
    textKey: "catering.photos.heading",
  },
  workshop: {
    label: "Storytelling workshop + dinner",
    description: "The afternoon and the evening as one experience.",
    textKey: "catering.workshop.eyebrow",
  },
  dinner: {
    label: "How the dinner works",
    description: "The evening in four steps.",
    textKey: "catering.story.eyebrow",
  },
  formats: {
    label: "Ways to do it",
    description:
      "Apéro, tavolata and table service, with the symbols that open galleries.",
    textKey: "catering.formats.heading",
  },
  process: {
    label: "Planning it together",
    description: "From the first message to the evening, in five steps.",
    textKey: "catering.process.eyebrow",
  },
  menu: {
    label: "Example menu",
    description: "Five courses and their stories.",
    textKey: "catering.menu.eyebrow",
  },
  pricing: {
    label: "Prices",
    description: "The three options and what they cost.",
    textKey: "catering.pricing.eyebrow",
  },
  contact: {
    label: "Get in touch",
    description: "The green band with the button to the contact form.",
    textKey: "catering.contact.eyebrow",
  },
};

export function sectionLabel(section: {
  kind: string;
  headline?: string | null;
}): string {
  return isBuiltInSection(section.kind)
    ? SECTION_INFO[section.kind].label
    : section.headline || "Untitled section";
}

export const GALLERY_LABELS: Record<CateringGallery, string> = {
  apero: "Apéro",
  tavolata: "Tavolata",
  served: "Table service",
};

export const TONE_LABELS: Record<(typeof CUSTOM_TONES)[number], string> = {
  plain: "No background",
  sage: "Light green",
  teal: "Blue-green",
  blush: "Pink",
  ink: "Dark plum",
};

export const LAYOUT_LABELS: Record<SectionLayout, string> = {
  numbered: "Numbered list",
  lines: "List without numbers",
  cards: "Cards",
  text: "Plain text",
};

/** An admin's own section. */
export const CustomSectionSchema = z.object({
  eyebrow: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((value) => value || null),
  headline: z
    .string({ error: "Give the section a heading" })
    .trim()
    .min(1, "Give the section a heading")
    .max(160),
  body: z
    .string()
    .trim()
    .max(5000)
    .optional()
    .transform((value) => value || null),
  items: z
    .string()
    .trim()
    .max(5000)
    .optional()
    .transform((value) => value || null),
  layout: z.enum(SECTION_LAYOUTS),
  tone: z.enum(CUSTOM_TONES),
});

/**
 * The photo page's address says where the photos hang: a gallery's name, or
 * a section's id.
 */
export function placeFromParam(param: string): CateringPlace {
  return isCateringGallery(param) ? { gallery: param } : { sectionId: param };
}

export function isCustomSection(section: { kind: string }) {
  return section.kind === CUSTOM_SECTION;
}
