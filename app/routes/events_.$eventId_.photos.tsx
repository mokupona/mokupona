import { LockIcon } from "lucide-react";
import { data, Form, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/events_.$eventId_.photos";

import { Field } from "~/components/forms";
import { RouteErrorContent } from "~/components/route-error-content";
import {
  Eyebrow,
  PageContainer,
  pageTitleClassName,
} from "~/components/section";
import { Button } from "~/components/ui/button";
import { optionalUserContext } from "~/features/auth/middleware.server";
import { ADMIN_ROLE_NAMES } from "~/features/auth/roles";
import { formatEventDateLine } from "~/features/events/date-format";
import { MosaicGallery } from "~/features/gallery/layouts/mosaic";
import type { GalleryImageModel } from "~/features/gallery/view-models";
import {
  clearFailedGuestAlbumAttempts,
  hasUnlockedGuestAlbum,
  isGuestAlbumLockedOut,
  recordFailedGuestAlbumAttempt,
  unlockGuestAlbumCookie,
  verifyGuestAlbumPassword,
} from "~/features/guest-album/access.server";
import { textFromMatches } from "~/features/site-text/meta";
import { useText } from "~/features/site-text/site-text-context";
import { getEventById } from "~/models/event.server";
import {
  getGuestAlbumCredentials,
  getGuestAlbumForEvent,
} from "~/models/guest-album.server";
import { requireFound } from "~/shared/http.server";

// The private album of one dinner, for its guests: they get the link and the
// password in a message from the admins. Nothing on the site links here.

type AlbumState = "closed" | "locked" | "open";

export async function loader({ params, request, context }: Route.LoaderArgs) {
  const event = requireFound(await getEventById(params.eventId));
  const album = requireFound(await getGuestAlbumForEvent(event.id));

  const user = await context.get(optionalUserContext)();
  const isStaff = Boolean(
    user && ADMIN_ROLE_NAMES.some((role) => role === user.role.name),
  );

  // staff always see the album, so they can check it before sending it out
  const state: AlbumState = isStaff
    ? "open"
    : !album.open
      ? "closed"
      : (await hasUnlockedGuestAlbum(request, album))
        ? "open"
        : "locked";

  const images: GalleryImageModel[] =
    state === "open"
      ? album.photos.map((photo) => ({
          id: photo.id,
          image: photo.image,
          alt: photo.altText?.trim() || event.title,
          caption: photo.caption,
          // the album is one evening, so no tile needs the event label
          event: null,
        }))
      : [];

  return data(
    {
      event: { id: event.id, title: event.title, date: event.date },
      state,
      isStaff,
      images,
    },
    // the photos are for the guests' eyes only, whatever caches sit between
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function action({ params, request }: Route.ActionArgs) {
  const album = requireFound(await getGuestAlbumCredentials(params.eventId));
  // built from the id: request.url is the data request's own URL
  const albumPath = `/events/${params.eventId}/photos`;
  // a closed album lets nobody in; the page already says so
  if (!album.open) return redirect(albumPath);

  if (isGuestAlbumLockedOut(request, album.id)) {
    return data({ error: "tooManyAttempts" as const }, { status: 429 });
  }

  const formData = await request.formData();
  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) {
    return data({ error: "passwordRequired" as const }, { status: 400 });
  }

  if (!(await verifyGuestAlbumPassword(album.passwordHash, password))) {
    recordFailedGuestAlbumAttempt(request, album.id);
    return data({ error: "wrongPassword" as const }, { status: 400 });
  }

  clearFailedGuestAlbumAttempts(request, album.id);
  return redirect(albumPath, {
    headers: { "Set-Cookie": await unlockGuestAlbumCookie(request, album) },
  });
}

export const meta: Route.MetaFunction = ({ loaderData, matches }) => {
  const t = textFromMatches(matches);
  return [
    {
      title: loaderData
        ? t("gallery.private.metaTitle", { title: loaderData.event.title })
        : t("gallery.meta.title"),
    },
    // never in a search engine, even if a guest posts the link somewhere
    // eslint-disable-next-line site-text/no-hardcoded-text -- a directive for crawlers, not copy
    { name: "robots", content: "noindex, nofollow" },
  ];
};

export default function GuestAlbumPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { event, state, isStaff, images } = loaderData;
  const t = useText();
  const date = new Date(event.date);

  return (
    <PageContainer className="grow pt-14 pb-32 md:pt-20">
      <div className="mb-14 flex flex-col gap-4 md:mb-20">
        <Eyebrow variant="tracked" tone="primary">
          {t("gallery.private.eyebrow")}{" "}
          <time dateTime={date.toISOString()} suppressHydrationWarning>
            {formatEventDateLine(date, "long")}
          </time>
        </Eyebrow>
        <h1 className={pageTitleClassName}>{event.title}</h1>
        {state === "open" ? (
          <p className="text-muted-foreground max-w-2xl text-base font-light md:text-lg">
            {t("gallery.private.intro")}
          </p>
        ) : null}
      </div>

      {isStaff ? (
        <p className="bg-card text-muted-foreground mb-10 max-w-2xl rounded-lg p-4 text-sm">
          {t("gallery.private.staffPreview")}
        </p>
      ) : null}

      {state === "closed" ? (
        <Notice
          title={t("gallery.private.notReadyTitle")}
          body={t("gallery.private.notReadyBody")}
        />
      ) : state === "locked" ? (
        <UnlockForm error={actionData?.error ?? null} />
      ) : images.length === 0 ? (
        <p className="text-muted-foreground text-sm font-light">
          {t("gallery.private.empty")}
        </p>
      ) : (
        <MosaicGallery images={images} showFullSize />
      )}
    </PageContainer>
  );
}

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex max-w-md flex-col gap-2">
      <h2 className="text-xl font-light">{title}</h2>
      <p className="text-muted-foreground text-sm font-light">{body}</p>
    </div>
  );
}

function UnlockForm({
  error,
}: {
  error: "passwordRequired" | "wrongPassword" | "tooManyAttempts" | null;
}) {
  const t = useText();
  const navigation = useNavigation();
  const submitting = navigation.state === "submitting";

  const message =
    error === "passwordRequired"
      ? t("gallery.private.passwordRequired")
      : error === "wrongPassword"
        ? t("gallery.private.wrongPassword")
        : error === "tooManyAttempts"
          ? t("gallery.private.tooManyAttempts")
          : null;

  return (
    <div className="flex max-w-md flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="flex items-center gap-2 text-xl font-light">
          <LockIcon aria-hidden className="size-5" />
          {t("gallery.private.lockedTitle")}
        </h2>
        <p className="text-muted-foreground text-sm font-light">
          {t("gallery.private.lockedBody")}
        </p>
      </div>

      <Form method="post" className="flex flex-col gap-4">
        <Field
          labelProps={{ children: t("gallery.private.password") }}
          inputProps={{
            name: "password",
            type: "password",
            autoComplete: "current-password",
            required: true,
            autoFocus: true,
          }}
          errors={message ? [message] : undefined}
        />
        <Button type="submit" className="self-start" disabled={submitting}>
          {t("gallery.private.submit")}
        </Button>
      </Form>
    </div>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <PageContainer className="grow pt-14 pb-32 md:pt-20">
      <RouteErrorContent error={error} />
    </PageContainer>
  );
}
