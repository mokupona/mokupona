import type { Address, Event, Prisma } from "#prisma/generated/client";

import { prisma } from "~/db.server";
import { DEFAULT_CHECKLIST_ITEMS } from "~/features/events/checklist";
import { FormSchema, type FieldDescriptor } from "~/features/forms/fields";
import { DEFAULT_FORM } from "~/features/signup-form/default-form";
import type { TwintFees } from "~/features/signup-form/payments";
import { addChecklistItemsInTx } from "~/models/event-checklist.server";
import {
  CURRENT_FORM_VERSION_ORDER_BY,
  saveFormSchemaInTx,
  type FormVersion,
} from "~/models/form.server";
import {
  IMAGE_METADATA_SELECT,
  releaseImagesIfUnreferenced,
  type ImageCreateData,
  type ImageMetadata,
} from "~/models/image.server";

export type { Address, Event } from "#prisma/generated/client";

export type EventWithImage = Event & { image: ImageMetadata | null };

const EVENT_IMAGE_INCLUDE = {
  image: { select: IMAGE_METADATA_SELECT },
} satisfies Prisma.EventInclude;

export interface EventCreateData {
  title: string;
  description: string;
  menuDescription?: string | null;
  donationDescription?: string | null;
  /** What the page says once the dinner is over, instead of the description. */
  recap?: string | null;
  date: Date;
  slots: number;
  /** true tells guests how many seats are still free; false (the default) doesn't. */
  showSeatsLeft?: boolean;
  price: number;
  studentDiscount?: number | null;
  vegetarianDiscount?: number | null;
  /** false saves a draft that only the admin area shows. */
  published?: boolean;
  discounts?: string | null;
  confirmedMailSubject?: string | null;
  confirmedMailMessage?: string | null;
  waitlistMailSubject?: string | null;
  waitlistMailMessage?: string | null;
  /** Written on the signup sheet; null uses the site-wide reminder. */
  paymentReminderMailSubject?: string | null;
  paymentReminderMailMessage?: string | null;
  addressId: string;
  image: ImageCreateData;
  createdById: string;
}

export type EventUpdateData = Partial<EventCreateData>;

export async function countEvents(): Promise<number> {
  return prisma.event.count();
}

/**
 * Events with their address, oldest first. Drafts are left out unless the
 * caller is the admin area and asks for them.
 */
export async function getEventsWithAddress({
  includeDrafts = false,
}: { includeDrafts?: boolean } = {}): Promise<
  (EventWithImage & { address: Address; galleryImageCount: number })[]
> {
  const events = await prisma.event.findMany({
    where: includeDrafts ? {} : { published: true },
    orderBy: {
      date: "asc",
    },
    include: {
      address: true,
      ...EVENT_IMAGE_INCLUDE,
      // decides whether a past dinner points at its gallery or its detail page
      _count: { select: { galleryImages: true } },
    },
  });

  return events.map(({ _count, ...event }) => ({
    ...event,
    galleryImageCount: _count.galleryImages,
  }));
}

function nextEventArgs(now: Date) {
  return {
    where: { date: { gte: now } },
    orderBy: { date: "asc" },
  } satisfies Prisma.EventFindFirstArgs;
}

export async function getNextEvent(
  now = new Date(),
): Promise<(EventWithImage & { address: Address }) | null> {
  return prisma.event.findFirst({
    ...nextEventArgs(now),
    include: { address: true, ...EVENT_IMAGE_INCLUDE },
  });
}

/** What TWINT keeps of each payment for this event's money received. */
export async function setEventTwintFees(
  id: string,
  fees: TwintFees,
): Promise<void> {
  await prisma.event.update({
    where: { id },
    data: {
      twintFeePercent: fees.percent,
      twintFeeFixedRappen: fees.fixedRappen,
    },
  });
}

/**
 * The event's own payment reminder, as an admin wrote it on the signup
 * sheet; null for a part that should follow the site-wide reminder.
 */
export async function setEventPaymentReminderCopy(
  id: string,
  copy: { subject: string | null; message: string | null },
): Promise<void> {
  await prisma.event.update({
    where: { id },
    data: {
      paymentReminderMailSubject: copy.subject,
      paymentReminderMailMessage: copy.message,
    },
  });
}

/** Shows a draft on the public site, or takes a published event back down. */
export async function setEventPublished(
  id: string,
  published: boolean,
): Promise<Event> {
  return prisma.event.update({ where: { id }, data: { published } });
}

/**
 * Closes an event's signups, or opens them again. Closing an event that's
 * already closed keeps the time it was first closed.
 */
export async function setEventSignupsClosed(
  id: string,
  closed: boolean,
): Promise<void> {
  await prisma.event.updateMany({
    where: closed ? { id, signupsClosedAt: null } : { id },
    data: { signupsClosedAt: closed ? new Date() : null },
  });
}

/**
 * Lets the public pages treat a draft exactly like a missing event, so its
 * existence doesn't leak. The admin area reads drafts without this.
 */
export function publishedOrNull<T extends { published: boolean }>(
  event: T | null,
): T | null {
  return event?.published ? event : null;
}

export async function getEventById(
  id: string,
): Promise<(EventWithImage & { address: Address }) | null> {
  return prisma.event.findUnique({
    where: { id },
    include: {
      address: true,
      ...EVENT_IMAGE_INCLUDE,
    },
  });
}

export async function getEventWithCurrentFormVersion(id: string): Promise<{
  event: EventWithImage & { address: Address };
  version: FormVersion;
} | null> {
  const record = await prisma.event.findUnique({
    where: { id },
    include: {
      address: true,
      ...EVENT_IMAGE_INCLUDE,
      form: {
        select: {
          versions: { orderBy: CURRENT_FORM_VERSION_ORDER_BY, take: 1 },
        },
      },
    },
  });

  if (!record) return null;

  const [version] = record.form.versions;
  if (!version) return null;

  const { form: _form, ...event } = record;
  return { event, version };
}

export async function createEvent(
  data: EventCreateData,
  formFields: FieldDescriptor[] = DEFAULT_FORM,
): Promise<Event> {
  const schema = FormSchema.parse(formFields);
  const { image, ...eventData } = data;

  return prisma.$transaction(async (tx) => {
    const form = await tx.form.create({
      data: {
        versions: {
          create: {
            version: 1,
            schema: schema as Prisma.InputJsonValue,
          },
        },
      },
    });

    const cover = await tx.image.create({ data: image });

    const event = await tx.event.create({
      data: { ...eventData, formId: form.id, imageId: cover.id },
    });

    // every dinner starts with the usual to-dos on its admin checklist
    await addChecklistItemsInTx(tx, event.id, DEFAULT_CHECKLIST_ITEMS);

    return event;
  });
}

export async function updateEvent(
  id: string,
  data: EventUpdateData,
  formFields?: FieldDescriptor[],
): Promise<{ event: Event; replacedImageKey: string | null }> {
  const { image, ...eventData } = data;

  if (!image && !formFields) {
    const event = await prisma.event.update({ where: { id }, data: eventData });
    return { event, replacedImageKey: null };
  }

  return prisma.$transaction(async (tx) => {
    let previousImageId: string | null = null;

    if (image) {
      const current = await tx.event.findUnique({
        where: { id },
        select: { imageId: true },
      });
      previousImageId = current?.imageId ?? null;
    }

    const cover = image ? await tx.image.create({ data: image }) : null;

    const event = await tx.event.update({
      where: { id },
      data: { ...eventData, ...(cover && { imageId: cover.id }) },
    });

    if (formFields) {
      await saveFormSchemaInTx(tx, event.formId, formFields);
    }

    // released only after the slot moved on, so the old cover survives when
    // a gallery still shows it
    let replacedImageKey: string | null = null;
    if (previousImageId) {
      const { storageKeys } = await releaseImagesIfUnreferenced(tx, [
        previousImageId,
      ]);
      replacedImageKey = storageKeys[0] ?? null;
    }

    return { event, replacedImageKey };
  });
}

/**
 * Deletes the matched events with their forms, then releases every image the
 * events referenced — cover slots and gallery links alike. An image another
 * event or a slot still references survives; the storageKeys of those that
 * fell come back for the caller's post-commit provider destroy.
 */
export async function deleteEventsInTx(
  tx: Prisma.TransactionClient,
  where: Prisma.EventWhereInput,
): Promise<string[]> {
  const events = await tx.event.findMany({
    where,
    select: {
      id: true,
      formId: true,
      imageId: true,
      galleryImages: { select: { imageId: true } },
      guestAlbum: { select: { photos: { select: { imageId: true } } } },
    },
  });
  if (events.length === 0) return [];

  const eventIds = events.map((event) => event.id);
  const formIds = events.map((event) => event.formId);
  const imageIds = events.flatMap((event) => [
    ...(event.imageId ? [event.imageId] : []),
    ...event.galleryImages.map((link) => link.imageId),
    // the guest album goes with the event (the relation cascades)
    ...(event.guestAlbum?.photos.map((photo) => photo.imageId) ?? []),
  ]);

  await tx.formSubmission.deleteMany({
    where: { formVersion: { formId: { in: formIds } } },
  });
  await tx.formVersion.deleteMany({ where: { formId: { in: formIds } } });
  await tx.event.deleteMany({ where: { id: { in: eventIds } } });
  await tx.form.deleteMany({ where: { id: { in: formIds } } });
  const { storageKeys } = await releaseImagesIfUnreferenced(tx, imageIds);

  return storageKeys;
}

export async function deleteEvent(
  id: string,
): Promise<{ event: Event; imageKeys: string[] }> {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUniqueOrThrow({ where: { id } });
    const imageKeys = await deleteEventsInTx(tx, { id });

    return { event, imageKeys };
  });
}
