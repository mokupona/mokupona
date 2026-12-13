import { faker } from "@faker-js/faker";
import { afterEach, describe, expect, it } from "vitest";

import { buildEventData } from "../../test/factories";

import { createEvent, deleteEvent, deleteEventsInTx } from "./event.server";
import {
  getGalleryEntriesForEvent,
  removeGalleryEntry,
} from "./gallery.server";
import {
  addGuestAlbumPhotos,
  createGuestAlbum,
  getGuestAlbumCredentials,
  getGuestAlbumForEvent,
  removeGuestAlbumPhoto,
  reorderGuestAlbumPhotos,
  setGuestAlbumOpen,
  setGuestAlbumPassword,
  setGuestAlbumPhotoPublic,
} from "./guest-album.server";

import { prisma } from "~/db.server";

const KEY_PREFIX = "test/guest-album/";
const eventIds: string[] = [];

async function createAlbumEvent() {
  const event = await createEvent(await buildEventData());
  eventIds.push(event.id);
  await createGuestAlbum(event.id, "hash");
  return event;
}

function photo(caption?: string) {
  return {
    contentType: "image/jpeg",
    storageKey: `${KEY_PREFIX}${faker.string.uuid()}`,
    caption: caption ?? null,
  };
}

async function photosOf(eventId: string) {
  const album = await getGuestAlbumForEvent(eventId);
  if (!album) throw new Error("no album");
  return album.photos;
}

afterEach(async () => {
  const ids = eventIds.splice(0);
  if (ids.length > 0) {
    await prisma.$transaction((tx) =>
      deleteEventsInTx(tx, { id: { in: ids } }),
    );
  }
  await prisma.image.deleteMany({
    where: { storageKey: { startsWith: KEY_PREFIX } },
  });
});

describe("guest albums", () => {
  it("starts closed, and opens and closes", async () => {
    const event = await createAlbumEvent();
    expect((await getGuestAlbumForEvent(event.id))?.open).toBe(false);

    await setGuestAlbumOpen(event.id, true);
    expect((await getGuestAlbumForEvent(event.id))?.open).toBe(true);
  });

  it("moves the password version on with a new password", async () => {
    const event = await createAlbumEvent();
    const before = await getGuestAlbumCredentials(event.id);

    await setGuestAlbumPassword(event.id, "new-hash");
    const after = await getGuestAlbumCredentials(event.id);

    expect(after?.passwordHash).toBe("new-hash");
    expect(after?.passwordVersion).toBe((before?.passwordVersion ?? 0) + 1);
  });

  it("appends uploads in order, private by default", async () => {
    const event = await createAlbumEvent();
    await addGuestAlbumPhotos(event.id, [photo("one"), photo("two")]);
    await addGuestAlbumPhotos(event.id, [photo("three")]);

    const photos = await photosOf(event.id);
    expect(photos.map((p) => [p.caption, p.position, p.isPublic])).toEqual([
      ["one", 0, false],
      ["two", 1, false],
      ["three", 2, false],
    ]);
    expect(await getGalleryEntriesForEvent(event.id)).toEqual([]);
  });

  it("puts a public photo in the event's gallery, and takes it out again", async () => {
    const event = await createAlbumEvent();
    await addGuestAlbumPhotos(event.id, [photo("the table")]);
    const [first] = await photosOf(event.id);

    expect(await setGuestAlbumPhotoPublic(event.id, first.id, true)).toBe(true);
    // twice is the same as once
    await setGuestAlbumPhotoPublic(event.id, first.id, true);

    const gallery = await getGalleryEntriesForEvent(event.id);
    expect(gallery).toHaveLength(1);
    expect(gallery[0].image.id).toBe(first.image.id);
    expect(gallery[0].caption).toBe("the table");
    expect((await photosOf(event.id))[0].isPublic).toBe(true);

    await setGuestAlbumPhotoPublic(event.id, first.id, false);
    expect(await getGalleryEntriesForEvent(event.id)).toEqual([]);
    // the image itself stays, in the album
    expect(await photosOf(event.id)).toHaveLength(1);
  });

  it("keeps another event's photo out of reach", async () => {
    const event = await createAlbumEvent();
    const other = await createAlbumEvent();
    await addGuestAlbumPhotos(other.id, [photo()]);
    const [foreign] = await photosOf(other.id);

    expect(await setGuestAlbumPhotoPublic(event.id, foreign.id, true)).toBe(
      false,
    );
    expect(await removeGuestAlbumPhoto(event.id, foreign.id)).toBeNull();
    expect(await photosOf(other.id)).toHaveLength(1);
  });

  it("deletes a photo from the album and the public gallery, and releases the image", async () => {
    const event = await createAlbumEvent();
    await addGuestAlbumPhotos(event.id, [photo()]);
    const [first] = await photosOf(event.id);
    await setGuestAlbumPhotoPublic(event.id, first.id, true);

    const removed = await removeGuestAlbumPhoto(event.id, first.id);

    expect(removed?.deletedStorageKey).toBe(first.image.storageKey);
    expect(await photosOf(event.id)).toEqual([]);
    expect(await getGalleryEntriesForEvent(event.id)).toEqual([]);
    expect(
      await prisma.image.findUnique({ where: { id: first.image.id } }),
    ).toBeNull();
  });

  it("keeps the image when the public gallery unlinks it", async () => {
    const event = await createAlbumEvent();
    await addGuestAlbumPhotos(event.id, [photo()]);
    const [first] = await photosOf(event.id);
    await setGuestAlbumPhotoPublic(event.id, first.id, true);
    const [entry] = await getGalleryEntriesForEvent(event.id);

    const removed = await removeGalleryEntry(event.id, entry.id);

    expect(removed?.deletedStorageKey).toBeNull();
    expect((await photosOf(event.id))[0].isPublic).toBe(false);
  });

  it("reorders only with the album's exact photos", async () => {
    const event = await createAlbumEvent();
    await addGuestAlbumPhotos(event.id, [photo("a"), photo("b"), photo("c")]);
    const [a, b, c] = await photosOf(event.id);

    expect(await reorderGuestAlbumPhotos(event.id, [c.id, a.id])).toBe(false);
    expect(await reorderGuestAlbumPhotos(event.id, [c.id, a.id, b.id])).toBe(
      true,
    );
    expect((await photosOf(event.id)).map((p) => p.caption)).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("goes with its event, images included", async () => {
    const event = await createAlbumEvent();
    await addGuestAlbumPhotos(event.id, [photo()]);
    const [first] = await photosOf(event.id);

    const { imageKeys } = await deleteEvent(event.id);
    eventIds.splice(eventIds.indexOf(event.id), 1);

    expect(imageKeys).toContain(first.image.storageKey);
    expect(
      await prisma.guestAlbum.count({ where: { eventId: event.id } }),
    ).toBe(0);
  });
});
