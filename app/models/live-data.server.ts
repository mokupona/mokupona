import type { Prisma } from "#prisma/generated/client";

import { prisma } from "~/db.server";
import type { LiveDataTables } from "~/features/live-data/snapshot";
import type { LiveDataCounts } from "~/features/live-data/tables";
import { toPaymentMethod, toPriceShare } from "~/features/signup-form/payments";
import { toSignupStatus } from "~/features/signup-form/signup-status";

const INSERT_CHUNK_SIZE = 200;
const REPLACE_TIMEOUT_MS = 120_000;

const TIMESTAMPS = { createdAt: true, updatedAt: true } as const;

/**
 * Migrations applied to this database, oldest first. Compared across the two
 * sites so a copy never lands in a schema older than the one it came from.
 */
export async function listAppliedMigrations(): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ migration_name: string }[]>`
    SELECT migration_name FROM _prisma_migrations
    WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL
    ORDER BY migration_name
  `;
  return rows.map((row) => row.migration_name);
}

export async function countLiveDataTables(): Promise<LiveDataCounts> {
  const [
    addresses,
    images,
    forms,
    formVersions,
    formSubmissions,
    signupGuests,
    events,
    eventResponses,
    eventGalleryImages,
    boardMembers,
    volunteers,
    eventVolunteers,
    siteTexts,
  ] = await prisma.$transaction([
    prisma.address.count(),
    prisma.image.count(),
    prisma.form.count(),
    prisma.formVersion.count(),
    prisma.formSubmission.count(),
    prisma.signupGuest.count(),
    prisma.event.count(),
    prisma.eventResponse.count(),
    prisma.eventGalleryImage.count(),
    prisma.boardMember.count(),
    prisma.volunteer.count(),
    // the implicit join has no model of its own; each credit is one event
    // seen from one volunteer
    prisma.event.count({ where: { volunteers: { some: {} } } }),
    prisma.siteText.count(),
  ]);

  return {
    addresses,
    images,
    forms,
    formVersions,
    formSubmissions,
    signupGuests,
    events,
    eventResponses,
    eventGalleryImages,
    boardMembers,
    volunteers,
    eventVolunteers,
    siteTexts,
  };
}

/**
 * Every content row, read in one transaction so the copy is a consistent
 * point-in-time view. Each select is an explicit allowlist: a column added to
 * the schema later stays on this site until someone decides it should travel.
 */
export async function readLiveDataTables({
  includeSignups,
}: {
  includeSignups: boolean;
}): Promise<LiveDataTables> {
  const byId = { id: "asc" } as const;

  const [
    addresses,
    images,
    forms,
    formVersions,
    formSubmissions,
    signupGuests,
    events,
    eventResponses,
    eventGalleryImages,
    boardMembers,
    volunteers,
    siteTexts,
  ] = await prisma.$transaction([
    prisma.address.findMany({
      orderBy: byId,
      select: {
        id: true,
        streetName: true,
        houseNumber: true,
        zip: true,
        city: true,
      },
    }),
    prisma.image.findMany({
      orderBy: byId,
      select: {
        id: true,
        altText: true,
        contentType: true,
        storageKey: true,
        version: true,
        width: true,
        height: true,
        blurDataUrl: true,
        cropX: true,
        cropY: true,
        cropWidth: true,
        cropHeight: true,
        ...TIMESTAMPS,
      },
    }),
    prisma.form.findMany({
      orderBy: byId,
      select: { id: true, ...TIMESTAMPS },
    }),
    prisma.formVersion.findMany({
      orderBy: byId,
      select: {
        id: true,
        formId: true,
        version: true,
        schema: true,
        ...TIMESTAMPS,
      },
    }),
    prisma.formSubmission.findMany({
      orderBy: byId,
      // `take: 0` keeps the batch shape when signups stay behind
      ...(includeSignups ? {} : { take: 0 }),
      select: {
        id: true,
        formVersionId: true,
        answers: true,
        status: true,
        seats: true,
        email: true,
        firstHalfPaid: true,
        secondHalfPaid: true,
        adminNote: true,
        firstHalfMethod: true,
        secondHalfMethod: true,
        confirmationMarkedSent: true,
        paymentReminderSent: true,
        singlePayment: true,
        firstHalfReceivedRappen: true,
        secondHalfReceivedRappen: true,
        createdAt: true,
      },
    }),
    prisma.signupGuest.findMany({
      orderBy: byId,
      ...(includeSignups ? {} : { take: 0 }),
      select: {
        id: true,
        submissionId: true,
        guestIndex: true,
        arrivedAt: true,
        donationRappen: true,
        donationMethod: true,
        priceShare: true,
        customPriceRappen: true,
        helper: true,
        cancelledAt: true,
        ...TIMESTAMPS,
      },
    }),
    prisma.event.findMany({
      orderBy: byId,
      select: {
        id: true,
        title: true,
        description: true,
        menuDescription: true,
        donationDescription: true,
        recap: true,
        date: true,
        slots: true,
        showSeatsLeft: true,
        signupsClosedAt: true,
        published: true,
        price: true,
        studentDiscount: true,
        vegetarianDiscount: true,
        discounts: true,
        confirmedMailSubject: true,
        confirmedMailMessage: true,
        waitlistMailSubject: true,
        waitlistMailMessage: true,
        paymentReminderMailSubject: true,
        paymentReminderMailMessage: true,
        twintFeePercent: true,
        twintFeeFixedRappen: true,
        imageId: true,
        addressId: true,
        formId: true,
        createdBy: { select: { email: true } },
      },
    }),
    prisma.eventResponse.findMany({
      orderBy: byId,
      ...(includeSignups ? {} : { take: 0 }),
      select: {
        id: true,
        eventId: true,
        name: true,
        email: true,
        phone: true,
        vegetarian: true,
        student: true,
        restrictions: true,
        comment: true,
        ...TIMESTAMPS,
      },
    }),
    prisma.eventGalleryImage.findMany({
      orderBy: byId,
      select: {
        id: true,
        eventId: true,
        imageId: true,
        caption: true,
        position: true,
        ...TIMESTAMPS,
      },
    }),
    prisma.boardMember.findMany({
      orderBy: byId,
      select: {
        id: true,
        name: true,
        position: true,
        bio: true,
        imageId: true,
        ...TIMESTAMPS,
      },
    }),
    prisma.volunteer.findMany({
      orderBy: byId,
      select: {
        id: true,
        name: true,
        role: true,
        bio: true,
        imageId: true,
        ...TIMESTAMPS,
        events: { orderBy: byId, select: { id: true } },
      },
    }),
    prisma.siteText.findMany({
      orderBy: { key: "asc" },
      select: { key: true, value: true, defaultAtEdit: true, ...TIMESTAMPS },
    }),
  ]);

  return {
    addresses,
    images,
    forms,
    formVersions: formVersions.map((row) => ({
      ...row,
      schema: row.schema as LiveDataTables["formVersions"][number]["schema"],
    })),
    formSubmissions: formSubmissions.map((row) => ({
      ...row,
      status: toSignupStatus(row.status),
      firstHalfMethod: toPaymentMethod(row.firstHalfMethod),
      secondHalfMethod: toPaymentMethod(row.secondHalfMethod),
      answers:
        row.answers as LiveDataTables["formSubmissions"][number]["answers"],
    })),
    signupGuests: signupGuests.map((row) => ({
      ...row,
      donationMethod: toPaymentMethod(row.donationMethod),
      priceShare: toPriceShare(row.priceShare),
    })),
    events: events.map(({ createdBy, ...event }) => ({
      ...event,
      createdByEmail: createdBy?.email ?? null,
    })),
    eventResponses,
    eventGalleryImages,
    boardMembers,
    volunteers: volunteers.map(
      ({ events: _events, ...volunteer }) => volunteer,
    ),
    eventVolunteers: volunteers.flatMap((volunteer) =>
      volunteer.events.map((event) => ({
        eventId: event.id,
        volunteerId: volunteer.id,
      })),
    ),
    siteTexts,
  };
}

/** Current image rows by id — the copy target's record of earlier copies. */
export async function getImageCopiesByIds(ids: string[]): Promise<
  {
    id: string;
    storageKey: string;
    contentType: string;
    version: number | null;
    width: number | null;
    height: number | null;
    blurDataUrl: string | null;
  }[]
> {
  if (ids.length === 0) return [];
  return prisma.image.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      storageKey: true,
      contentType: true,
      version: true,
      width: true,
      height: true,
      blurDataUrl: true,
    },
  });
}

function chunk<T>(rows: T[]): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < rows.length; start += INSERT_CHUNK_SIZE) {
    chunks.push(rows.slice(start, start + INSERT_CHUNK_SIZE));
  }
  return chunks;
}

async function insertAll<T>(
  rows: T[],
  createMany: (data: T[]) => Promise<unknown>,
) {
  for (const part of chunk(rows)) {
    await createMany(part);
  }
}

/**
 * Swap every content table for the given rows in one transaction: either the
 * whole copy lands or this database is left exactly as it was. Users,
 * sessions, accounts, invites and roles are not touched. Edited site texts
 * count as content: the target ends up worded like the live site.
 *
 * Returns the storageKeys of the images that were here before, for the
 * caller's post-commit provider cleanup.
 */
export async function replaceLiveDataTables(
  tables: LiveDataTables,
): Promise<{ previousStorageKeys: string[] }> {
  return prisma.$transaction(
    async (tx) => {
      const previous = await tx.image.findMany({
        select: { id: true, storageKey: true },
      });
      // The catering page is set up on this site and isn't part of the copy,
      // so the photos it shows stay; one the copy also has is updated.
      const cateringImageIds = new Set(
        (await tx.cateringPhoto.findMany({ select: { imageId: true } })).map(
          (photo) => photo.imageId,
        ),
      );
      const copiedImageIds = new Set(tables.images.map((image) => image.id));

      const creatorEmails = [
        ...new Set(
          tables.events
            .map((event) => event.createdByEmail?.toLowerCase())
            .filter((email): email is string => Boolean(email)),
        ),
      ];
      const creators = await tx.user.findMany({
        where: { email: { in: creatorEmails } },
        select: { id: true, email: true },
      });
      const userIdByEmail = new Map(
        creators.map((user) => [user.email.toLowerCase(), user.id]),
      );

      // children before parents, so no Restrict relation can object.
      // The guest albums aren't part of the copy (their photos are for the
      // guests of this site's dinners), but they hang off the events and
      // images being replaced, so they go too.
      await tx.guestAlbumImage.deleteMany();
      await tx.guestAlbum.deleteMany();
      await tx.eventGalleryImage.deleteMany();
      await tx.eventResponse.deleteMany();
      await tx.event.deleteMany();
      await tx.signupGuest.deleteMany();
      await tx.formSubmission.deleteMany();
      await tx.formVersion.deleteMany();
      await tx.form.deleteMany();
      await tx.boardMember.deleteMany();
      await tx.siteText.deleteMany();
      // takes the event credits with it (the join cascades)
      await tx.volunteer.deleteMany();
      await tx.image.deleteMany({
        where: { id: { notIn: [...cateringImageIds] } },
      });
      await tx.address.deleteMany();

      await insertAll(tables.addresses, (data) =>
        tx.address.createMany({ data }),
      );
      await insertAll(
        tables.images.filter((image) => !cateringImageIds.has(image.id)),
        (data) => tx.image.createMany({ data }),
      );
      for (const { id, ...data } of tables.images) {
        if (cateringImageIds.has(id)) {
          await tx.image.update({ where: { id }, data });
        }
      }
      await insertAll(tables.forms, (data) => tx.form.createMany({ data }));
      await insertAll(tables.formVersions, (data) =>
        tx.formVersion.createMany({
          data: data.map((row) => ({
            ...row,
            schema: row.schema as Prisma.InputJsonValue,
          })),
        }),
      );
      await insertAll(tables.formSubmissions, (data) =>
        tx.formSubmission.createMany({
          data: data.map((row) => ({
            ...row,
            answers: row.answers as Prisma.InputJsonValue,
            // the record of what the source site mailed stays there, so
            // this site can't tell who got their confirmation
            mailsTracked: false,
          })),
        }),
      );
      await insertAll(tables.signupGuests, (data) =>
        tx.signupGuest.createMany({ data }),
      );
      await insertAll(tables.events, (data) =>
        tx.event.createMany({
          data: data.map(({ createdByEmail, ...event }) => ({
            ...event,
            createdById: createdByEmail
              ? (userIdByEmail.get(createdByEmail.toLowerCase()) ?? null)
              : null,
          })),
        }),
      );
      await insertAll(tables.eventResponses, (data) =>
        tx.eventResponse.createMany({ data }),
      );
      await insertAll(tables.eventGalleryImages, (data) =>
        tx.eventGalleryImage.createMany({ data }),
      );
      await insertAll(tables.boardMembers, (data) =>
        tx.boardMember.createMany({ data }),
      );
      await insertAll(tables.volunteers, (data) =>
        tx.volunteer.createMany({ data }),
      );
      for (const [volunteerId, eventIds] of groupEventIdsByVolunteer(
        tables.eventVolunteers,
      )) {
        await tx.volunteer.update({
          where: { id: volunteerId },
          data: { events: { connect: eventIds.map((id) => ({ id })) } },
        });
      }
      await insertAll(tables.siteTexts, (data) =>
        tx.siteText.createMany({ data }),
      );

      return {
        previousStorageKeys: previous
          .filter(
            (image) =>
              !cateringImageIds.has(image.id) || copiedImageIds.has(image.id),
          )
          .map((image) => image.storageKey),
      };
    },
    { timeout: REPLACE_TIMEOUT_MS, maxWait: 10_000 },
  );
}

function groupEventIdsByVolunteer(
  rows: LiveDataTables["eventVolunteers"],
): Map<string, string[]> {
  const grouped = new Map<string, string[]>();
  for (const { eventId, volunteerId } of rows) {
    const eventIds = grouped.get(volunteerId) ?? [];
    eventIds.push(eventId);
    grouped.set(volunteerId, eventIds);
  }
  return grouped;
}
