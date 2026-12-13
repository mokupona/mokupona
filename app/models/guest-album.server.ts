import type { Prisma } from "#prisma/generated/client";

import { prisma } from "~/db.server";
import {
  IMAGE_METADATA_SELECT,
  releaseImagesIfUnreferenced,
  type ImageCreateData,
  type ImageMetadata,
} from "~/models/image.server";

// A dinner's private guest album (see GuestAlbum in prisma/schema.prisma).
// Every function here is scoped by the event, which owns at most one album:
// an id from another event's album reads as not found.

export interface GuestAlbumPhoto {
  /** the album membership, never the image id */
  id: string;
  caption: string | null;
  position: number;
  altText: string | null;
  image: ImageMetadata;
  /** whether the same image also hangs in the event's public gallery */
  isPublic: boolean;
}

export interface GuestAlbumSummary {
  id: string;
  open: boolean;
  passwordVersion: number;
}

export interface GuestAlbumWithPhotos extends GuestAlbumSummary {
  photos: GuestAlbumPhoto[];
}

export type GuestAlbumPhotoCreateData = ImageCreateData & {
  caption?: string | null;
};

const ALBUM_SUMMARY_SELECT = {
  id: true,
  open: true,
  passwordVersion: true,
} satisfies Prisma.GuestAlbumSelect;

function photoSelect(eventId: string) {
  return {
    id: true,
    caption: true,
    position: true,
    image: {
      select: {
        ...IMAGE_METADATA_SELECT,
        altText: true,
        galleryLinks: { where: { eventId }, select: { id: true } },
      },
    },
  } satisfies Prisma.GuestAlbumImageSelect;
}

/** The album of one event, its photos in display order; null if none. */
export async function getGuestAlbumForEvent(
  eventId: string,
): Promise<GuestAlbumWithPhotos | null> {
  const album = await prisma.guestAlbum.findUnique({
    where: { eventId },
    select: {
      ...ALBUM_SUMMARY_SELECT,
      photos: { select: photoSelect(eventId), orderBy: { position: "asc" } },
    },
  });
  if (!album) return null;

  return {
    id: album.id,
    open: album.open,
    passwordVersion: album.passwordVersion,
    photos: album.photos.map((photo) => {
      const { altText, galleryLinks, ...image } = photo.image;
      return {
        id: photo.id,
        caption: photo.caption,
        position: photo.position,
        altText,
        image,
        isPublic: galleryLinks.length > 0,
      };
    }),
  };
}

/** What the password check needs, and nothing a page would show. */
export async function getGuestAlbumCredentials(eventId: string) {
  return prisma.guestAlbum.findUnique({
    where: { eventId },
    select: { ...ALBUM_SUMMARY_SELECT, passwordHash: true },
  });
}

/** Creates the event's album, closed, with its first password. */
export async function createGuestAlbum(
  eventId: string,
  passwordHash: string,
): Promise<GuestAlbumSummary> {
  return prisma.guestAlbum.create({
    data: { eventId, passwordHash },
    select: ALBUM_SUMMARY_SELECT,
  });
}

/**
 * Replaces the album's password. The version moves on with it, so every
 * guest who unlocked the album with the old password is locked out again.
 */
export async function setGuestAlbumPassword(
  eventId: string,
  passwordHash: string,
): Promise<GuestAlbumSummary> {
  return prisma.guestAlbum.update({
    where: { eventId },
    data: { passwordHash, passwordVersion: { increment: 1 } },
    select: ALBUM_SUMMARY_SELECT,
  });
}

/** Opens the album to guests with the password, or closes it again. */
export async function setGuestAlbumOpen(
  eventId: string,
  open: boolean,
): Promise<GuestAlbumSummary> {
  return prisma.guestAlbum.update({
    where: { eventId },
    data: { open },
    select: ALBUM_SUMMARY_SELECT,
  });
}

/**
 * Upload path: persists freshly stored images and appends each one to the
 * album, in one transaction so a failed write leaves no image row behind.
 */
export async function addGuestAlbumPhotos(
  eventId: string,
  images: GuestAlbumPhotoCreateData[],
): Promise<number> {
  if (images.length === 0) return 0;

  return prisma.$transaction(async (tx) => {
    const album = await tx.guestAlbum.findUniqueOrThrow({
      where: { eventId },
      select: { id: true },
    });
    const { _max } = await tx.guestAlbumImage.aggregate({
      where: { albumId: album.id },
      _max: { position: true },
    });
    let position = (_max.position ?? -1) + 1;

    for (const { caption, ...image } of images) {
      const created = await tx.image.create({ data: image });
      await tx.guestAlbumImage.create({
        data: {
          albumId: album.id,
          imageId: created.id,
          caption: caption ?? null,
          position: position++,
        },
      });
    }

    return images.length;
  });
}

async function findPhotoInTx(
  tx: Prisma.TransactionClient,
  eventId: string,
  photoId: string,
) {
  return tx.guestAlbumImage.findFirst({
    where: { id: photoId, album: { eventId } },
    select: { id: true, imageId: true, caption: true },
  });
}

/**
 * Shows the photo in the event's public gallery too, or takes it out of it.
 * Public means the very same image is linked into the gallery, appended at
 * its end; taking it out unlinks it there and leaves the album alone. Returns
 * false when the photo isn't in this event's album.
 */
export async function setGuestAlbumPhotoPublic(
  eventId: string,
  photoId: string,
  isPublic: boolean,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const photo = await findPhotoInTx(tx, eventId, photoId);
    if (!photo) return false;

    const link = { eventId, imageId: photo.imageId };

    if (!isPublic) {
      await tx.eventGalleryImage.deleteMany({ where: link });
      return true;
    }

    const existing = await tx.eventGalleryImage.findUnique({
      where: { eventId_imageId: link },
      select: { id: true },
    });
    if (existing) return true;

    const { _max } = await tx.eventGalleryImage.aggregate({
      where: { eventId },
      _max: { position: true },
    });
    await tx.eventGalleryImage.create({
      data: {
        ...link,
        caption: photo.caption,
        position: (_max.position ?? -1) + 1,
      },
    });
    return true;
  });
}

/**
 * Deletes a photo from the album, and from the event's public gallery when
 * it was public there: the album is where its photos are managed. The image
 * survives only if something else (another event's gallery, a cover) still
 * points at it; otherwise its storageKey comes back for the caller to destroy
 * at the provider after commit.
 */
export async function removeGuestAlbumPhoto(
  eventId: string,
  photoId: string,
): Promise<{ deletedStorageKey: string | null } | null> {
  return prisma.$transaction(async (tx) => {
    const photo = await findPhotoInTx(tx, eventId, photoId);
    if (!photo) return null;

    await tx.guestAlbumImage.delete({ where: { id: photo.id } });
    await tx.eventGalleryImage.deleteMany({
      where: { eventId, imageId: photo.imageId },
    });
    const { storageKeys } = await releaseImagesIfUnreferenced(tx, [
      photo.imageId,
    ]);

    return { deletedStorageKey: storageKeys[0] ?? null };
  });
}

/**
 * Rewrites the album's display order. The list must name exactly the album's
 * current photos, once each; anything else (a stale tab) changes nothing and
 * returns false.
 */
export async function reorderGuestAlbumPhotos(
  eventId: string,
  orderedIds: string[],
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const current = await tx.guestAlbumImage.findMany({
      where: { album: { eventId } },
      select: { id: true },
    });

    const requested = new Set(orderedIds);
    const matches =
      requested.size === orderedIds.length &&
      current.length === orderedIds.length &&
      current.every((photo) => requested.has(photo.id));
    if (!matches) return false;

    for (const [position, id] of orderedIds.entries()) {
      await tx.guestAlbumImage.update({ where: { id }, data: { position } });
    }

    return true;
  });
}
