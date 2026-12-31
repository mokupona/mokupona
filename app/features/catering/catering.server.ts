import {
  CATERING_GALLERIES,
  isCateringGallery,
  layoutOf,
  parseItems,
  type CateringGallery,
} from "./catering";

import { ADMIN_ROLE_NAMES } from "~/features/auth/roles";
import { listGalleryImages } from "~/features/gallery/gallery.server";
import {
  listCateringPhotos,
  listCateringSections,
  listCateringSettingRows,
  saveCateringSettingRow,
  type CateringPhotoRow,
} from "~/models/catering.server";
import { isStagingSite } from "~/shared/site-environment.server";

export interface CateringSettings {
  /** the page is open to visitors */
  page: boolean;
  /** the symbol opens its gallery (once that has photos) */
  galleries: Record<CateringGallery, boolean>;
}

const PAGE_TOGGLE = "page";
const galleryToggle = (gallery: CateringGallery) => `gallery:${gallery}`;

/**
 * What the switches at /admin/catering say. Until an admin first uses them,
 * the page is off (on staging, where we work on it, on) and the galleries on.
 */
export async function getCateringSettings(): Promise<CateringSettings> {
  const rows = await listCateringSettingRows();
  const switches = new Map(rows.map((row) => [row.toggle, row.enabled]));
  const galleryOn = (gallery: CateringGallery) =>
    switches.get(galleryToggle(gallery)) ?? true;
  return {
    page: switches.get(PAGE_TOGGLE) ?? isStagingSite(),
    galleries: {
      apero: galleryOn("apero"),
      tavolata: galleryOn("tavolata"),
      served: galleryOn("served"),
    },
  };
}

export function setCateringPageEnabled(enabled: boolean) {
  return saveCateringSettingRow(PAGE_TOGGLE, enabled);
}

export function setCateringGalleryEnabled(
  gallery: CateringGallery,
  enabled: boolean,
) {
  return saveCateringSettingRow(galleryToggle(gallery), enabled);
}

export function isStaff(user: { role: { name: string } } | null | undefined) {
  return (ADMIN_ROLE_NAMES as readonly string[]).includes(
    user?.role.name ?? "",
  );
}

/**
 * Lets a request through to the catering pages: everyone while the page is
 * on, only moderators and admins (who get a note saying so) while it's off.
 */
export async function requireCateringPage(
  user: Parameters<typeof isStaff>[0],
): Promise<{ settings: CateringSettings; hidden: boolean }> {
  const settings = await getCateringSettings();
  if (!settings.page && !isStaff(user)) {
    throw new Response("Not found", { status: 404 });
  }
  return { settings, hidden: !settings.page };
}

/** How many of the newest gallery photos stand in for an empty section. */
const STAND_IN_PHOTOS = 4;

function toPhoto({ id, image, altText, caption }: CateringPhotoRow) {
  return { id, image, alt: altText?.trim() || caption || null };
}

export type CateringPhotoModel = ReturnType<typeof toPhoto>;

/** The visible sections with their photos, and which symbols are links. */
export async function getCateringPage(settings: CateringSettings) {
  const [rows, photos] = await Promise.all([
    listCateringSections(),
    listCateringPhotos(),
  ]);

  const sections = rows
    .filter((section) => section.visible)
    .map(({ id, kind, eyebrow, headline, body, tone, layout, items }) => ({
      id,
      kind,
      eyebrow,
      headline,
      body,
      tone,
      layout: layoutOf({ kind, layout, items }),
      items: parseItems(items),
      photos: photos.filter((photo) => photo.sectionId === id).map(toPhoto),
    }));

  // until someone picks photos for the page, it shows the latest dinners
  for (const section of sections) {
    if (section.kind !== "photos" || section.photos.length > 0) continue;
    section.photos = (await listGalleryImages())
      .slice(0, STAND_IN_PHOTOS)
      .map(({ id, image, alt }) => ({ id, image, alt }));
  }

  const withPhotos = new Set(photos.map((photo) => photo.gallery));
  return {
    sections,
    openGalleries: CATERING_GALLERIES.filter(
      (gallery) => settings.galleries[gallery] && withPhotos.has(gallery),
    ),
  };
}

export type CateringSectionModel = Awaited<
  ReturnType<typeof getCateringPage>
>["sections"][number];

/** A symbol's gallery, or null while it's switched off or empty. */
export async function getOpenCateringGallery(
  settings: CateringSettings,
  slug: string,
) {
  if (!isCateringGallery(slug) || !settings.galleries[slug]) return null;
  const photos = await listCateringPhotos({ gallery: slug });
  return photos.length > 0 ? { gallery: slug, photos } : null;
}
