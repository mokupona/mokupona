import type { CateringSection, Prisma } from "#prisma/generated/client";

import {
  IMAGE_METADATA_SELECT,
  releaseImagesIfUnreferenced,
  type ImageCreateData,
  type ImageMetadata,
} from "./image.server";

import { prisma } from "~/db.server";

export type { CateringSection };

/** One of these is set, see the CateringPhoto model. */
type Place = { sectionId: string } | { gallery: string };

export interface CateringPhotoRow {
  id: string;
  caption: string | null;
  altText: string | null;
  sectionId: string | null;
  gallery: string | null;
  image: ImageMetadata;
}

const PHOTO_SELECT = {
  id: true,
  caption: true,
  sectionId: true,
  gallery: true,
  image: { select: { ...IMAGE_METADATA_SELECT, altText: true } },
} satisfies Prisma.CateringPhotoSelect;

const IN_ORDER = [
  { position: "asc" },
  { createdAt: "asc" },
] satisfies Prisma.CateringPhotoOrderByWithRelationInput[];

export async function listCateringSettingRows(): Promise<
  { toggle: string; enabled: boolean }[]
> {
  return prisma.cateringSetting.findMany({
    select: { toggle: true, enabled: true },
  });
}

export async function saveCateringSettingRow(toggle: string, enabled: boolean) {
  await prisma.cateringSetting.upsert({
    where: { toggle },
    create: { toggle, enabled },
    update: { enabled },
  });
}

export async function listCateringSections(): Promise<CateringSection[]> {
  return prisma.cateringSection.findMany({
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
}

export async function getCateringSection(id: string) {
  return prisma.cateringSection.findUnique({ where: { id } });
}

/** Every catering photo, or those of one place, in display order. */
export async function listCateringPhotos(
  place?: Place,
): Promise<CateringPhotoRow[]> {
  const rows = await prisma.cateringPhoto.findMany({
    where: place,
    select: PHOTO_SELECT,
    orderBy: IN_ORDER,
  });
  return rows.map(({ image: { altText, ...image }, ...row }) => ({
    ...row,
    altText,
    image,
  }));
}

export interface CustomSectionData {
  eyebrow: string | null;
  headline: string;
  body: string | null;
  items: string | null;
  layout: string | null;
  tone: string;
}

async function addSection(
  tx: Prisma.TransactionClient,
  data: { kind: string } & Partial<CustomSectionData>,
) {
  const { _max } = await tx.cateringSection.aggregate({
    _max: { position: true },
  });
  return tx.cateringSection.create({
    data: { ...data, position: (_max.position ?? -1) + 1 },
  });
}

/** Puts a built-in section on the page, once: null when it's already there. */
export async function addBuiltInCateringSection(kind: string) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.cateringSection.findFirst({ where: { kind } });
    return existing ? null : addSection(tx, { kind });
  });
}

export async function createCustomCateringSection(data: CustomSectionData) {
  return prisma.$transaction((tx) =>
    addSection(tx, { kind: "custom", ...data }),
  );
}

export async function updateCustomCateringSection(
  id: string,
  data: CustomSectionData,
): Promise<boolean> {
  const { count } = await prisma.cateringSection.updateMany({
    where: { id, kind: "custom" },
    data,
  });
  return count > 0;
}

export async function setCateringSectionVisible(id: string, visible: boolean) {
  await prisma.cateringSection.updateMany({ where: { id }, data: { visible } });
}

export async function setCateringSectionLayout(id: string, layout: string) {
  await prisma.cateringSection.updateMany({ where: { id }, data: { layout } });
}

/**
 * Takes a section off the page with its photos. Returns the storage keys of
 * the files nothing shows anymore, for the caller to destroy after commit.
 */
export async function removeCateringSection(id: string): Promise<string[]> {
  return prisma.$transaction(async (tx) => {
    const photos = await tx.cateringPhoto.findMany({
      where: { sectionId: id },
      select: { imageId: true },
    });
    // the photos cascade
    await tx.cateringSection.deleteMany({ where: { id } });
    const { storageKeys } = await releaseImagesIfUnreferenced(
      tx,
      photos.map((photo) => photo.imageId),
    );
    return storageKeys;
  });
}

function namesExactly(current: { id: string }[], orderedIds: string[]) {
  const requested = new Set(orderedIds);
  return (
    requested.size === orderedIds.length &&
    current.length === orderedIds.length &&
    current.every(({ id }) => requested.has(id))
  );
}

/** False, changing nothing, unless the list names every section once. */
export async function reorderCateringSections(
  orderedIds: string[],
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const current = await tx.cateringSection.findMany({ select: { id: true } });
    if (!namesExactly(current, orderedIds)) return false;
    for (const [position, id] of orderedIds.entries()) {
      await tx.cateringSection.update({ where: { id }, data: { position } });
    }
    return true;
  });
}

async function nextPhotoPosition(tx: Prisma.TransactionClient, place: Place) {
  const { _max } = await tx.cateringPhoto.aggregate({
    where: place,
    _max: { position: true },
  });
  return (_max.position ?? -1) + 1;
}

/** Hangs freshly stored files after the photos already there. */
export async function addUploadedCateringPhotos(
  place: Place,
  images: (ImageCreateData & { caption: string | null })[],
) {
  await prisma.$transaction(async (tx) => {
    let position = await nextPhotoPosition(tx, place);
    for (const { caption, ...image } of images) {
      const { id: imageId } = await tx.image.create({ data: image });
      await tx.cateringPhoto.create({
        data: { ...place, imageId, caption, position: position++ },
      });
    }
  });
}

/**
 * Hangs photos of the event galleries here too: the same image, so its
 * framing is shared. Ones already here, or not in any event's gallery, are
 * skipped.
 */
export async function linkGalleryPhotosToCatering(
  place: Place,
  imageIds: string[],
) {
  await prisma.$transaction(async (tx) => {
    const usable = await tx.image.findMany({
      where: {
        id: { in: imageIds },
        galleryLinks: { some: {} },
        cateringPhotos: { none: place },
      },
      select: { id: true },
    });
    const usableIds = new Set(usable.map(({ id }) => id));
    let position = await nextPhotoPosition(tx, place);
    for (const imageId of new Set(imageIds)) {
      if (!usableIds.has(imageId)) continue;
      await tx.cateringPhoto.create({
        data: { ...place, imageId, position: position++ },
      });
    }
  });
}

/** Returns the storage key to destroy when nothing else shows the file. */
export async function removeCateringPhoto(
  place: Place,
  id: string,
): Promise<string | null> {
  return prisma.$transaction(async (tx) => {
    const photo = await tx.cateringPhoto.findFirst({
      where: { id, ...place },
      select: { imageId: true },
    });
    if (!photo) return null;
    await tx.cateringPhoto.delete({ where: { id } });
    const { storageKeys } = await releaseImagesIfUnreferenced(tx, [
      photo.imageId,
    ]);
    return storageKeys[0] ?? null;
  });
}

/** False, changing nothing, unless the list names every photo here once. */
export async function reorderCateringPhotos(
  place: Place,
  orderedIds: string[],
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const current = await tx.cateringPhoto.findMany({
      where: place,
      select: { id: true },
    });
    if (!namesExactly(current, orderedIds)) return false;
    for (const [position, id] of orderedIds.entries()) {
      await tx.cateringPhoto.update({ where: { id }, data: { position } });
    }
    return true;
  });
}
