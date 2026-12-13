import type { SubmissionResult } from "@conform-to/react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CopyIcon,
  ExternalLinkIcon,
  GlobeIcon,
  ImageIcon,
  LockIcon,
  Trash2Icon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Form, Link, redirect, useFetcher } from "react-router";
import { toast } from "sonner";
import { z } from "zod";

import type { Route } from "./+types/admin.events.$eventId_.photos";

import { AdminEmptyState, AdminPageHeader } from "~/components/admin-ui";
import { Field, fileFieldClassName } from "~/components/forms";
import { OptimizedImage } from "~/components/optimized-image";
import { RouteErrorContent } from "~/components/route-error-content";
import { BackLink } from "~/components/section";
import { Badge } from "~/components/ui/badge";
import { Button, buttonVariants } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import {
  GUEST_ALBUM_PASSWORD_MIN_LENGTH,
  hashGuestAlbumPassword,
} from "~/features/guest-album/access.server";
import { withParsedImageForm } from "~/features/images/image-form-action.server";
import {
  destroyImages,
  storeImages,
} from "~/features/images/image-storage.server";
import { cn } from "~/lib/utils";
import { getEventById } from "~/models/event.server";
import {
  addGuestAlbumPhotos,
  createGuestAlbum,
  getGuestAlbumForEvent,
  removeGuestAlbumPhoto,
  reorderGuestAlbumPhotos,
  setGuestAlbumOpen,
  setGuestAlbumPassword,
  setGuestAlbumPhotoPublic,
} from "~/models/guest-album.server";
import {
  getDomainUrl,
  requireFound,
  unknownIntent,
} from "~/shared/http.server";
import {
  imageFileSchema,
  MAX_GALLERY_FILES,
  VALID_IMAGE_TYPES,
} from "~/shared/image";
import { redirectWithToast } from "~/utils/toast.server";

// The staging portal of a dinner's private guest album: set the password,
// upload and arrange the photos, pick which ones also go on the public
// gallery, then open the album and send the guests the link and password.

const UploadSchema = z.object({
  intent: z.literal("upload"),
  caption: z.string().trim().optional(),
});

export async function loader({ params, request }: Route.LoaderArgs) {
  const event = await getEventById(params.eventId).then(requireFound);
  const album = await getGuestAlbumForEvent(event.id);

  return {
    event: { id: event.id, title: event.title },
    album,
    guestUrl: new URL(`/events/${event.id}/photos`, getDomainUrl(request)).href,
    maxFiles: MAX_GALLERY_FILES,
    passwordMinLength: GUEST_ALBUM_PASSWORD_MIN_LENGTH,
  };
}

function passwordError(message: string): SubmissionResult {
  return { status: "error", error: { password: [message] } };
}

function readPassword(formData: FormData): string | SubmissionResult {
  const password = formData.get("password");
  if (typeof password !== "string" || password.trim().length === 0) {
    return passwordError("Enter a password");
  }
  if (password.length < GUEST_ALBUM_PASSWORD_MIN_LENGTH) {
    return passwordError(
      `Use at least ${GUEST_ALBUM_PASSWORD_MIN_LENGTH} characters`,
    );
  }
  return password;
}

const albumList = new Intl.ListFormat("en", {
  style: "long",
  type: "conjunction",
});

export async function action({ params, request }: Route.ActionArgs) {
  const { eventId } = params;
  const event = await getEventById(eventId).then(requireFound);
  const path = `/admin/events/${eventId}/photos`;

  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    return withParsedImageForm(request, {
      fieldName: "images",
      schema: UploadSchema,
      maxFiles: MAX_GALLERY_FILES,
      async onSuccess({ value, formData }) {
        // before anything is stored, so no upload is stranded
        requireFound(await getGuestAlbumForEvent(eventId));

        const files = formData
          .getAll("images")
          .filter(
            (entry): entry is File => entry instanceof File && entry.size > 0,
          );

        const fileSchema = imageFileSchema();
        const errors = files.flatMap((file) => {
          const result = fileSchema.safeParse(file);
          return result.success
            ? []
            : result.error.issues.map((issue) => issue.message);
        });
        if (files.length === 0) errors.push("Choose at least one image");
        if (errors.length > 0) {
          const failed: SubmissionResult = {
            status: "error",
            error: { images: [...new Set(errors)] },
          };
          return failed;
        }

        const results = await storeImages(files, "guest-album");
        const stored = results.flatMap((result, index) =>
          result.status === "fulfilled"
            ? [
                {
                  contentType: files[index].type,
                  caption: value.caption || null,
                  ...result.value,
                },
              ]
            : [],
        );

        try {
          await addGuestAlbumPhotos(eventId, stored);
        } catch (error) {
          await destroyImages(stored.map((image) => image.storageKey));
          throw error;
        }

        const unstored = files
          .filter((_, index) => results[index].status === "rejected")
          .map((file) => file.name);
        if (unstored.length > 0) {
          const partial: SubmissionResult = {
            status: "error",
            error: {
              images: [
                `Uploaded ${stored.length} of ${files.length} photos — ${albumList.format(unstored)} failed. Try those again.`,
              ],
            },
          };
          return partial;
        }

        return redirect(path);
      },
    });
  }

  const formData = await request.formData();
  const intent = formData.get("intent");

  switch (intent) {
    case "create": {
      const password = readPassword(formData);
      if (typeof password !== "string") return password;
      if (await getGuestAlbumForEvent(eventId)) return redirect(path);

      await createGuestAlbum(eventId, await hashGuestAlbumPassword(password));
      return redirectWithToast(path, {
        type: "success",
        title: "Guest album created",
        description: `It stays closed to guests while you add the photos for ${event.title}.`,
      });
    }

    case "password": {
      const password = readPassword(formData);
      if (typeof password !== "string") return password;
      requireFound(await getGuestAlbumForEvent(eventId));

      await setGuestAlbumPassword(
        eventId,
        await hashGuestAlbumPassword(password),
      );
      return redirectWithToast(path, {
        type: "success",
        title: "Password changed",
        description:
          "Guests who opened the album with the old password need the new one.",
      });
    }

    case "open":
    case "close": {
      requireFound(await getGuestAlbumForEvent(eventId));
      await setGuestAlbumOpen(eventId, intent === "open");
      return redirectWithToast(path, {
        type: "success",
        title: intent === "open" ? "Album open" : "Album closed",
        description:
          intent === "open"
            ? "Guests with the link and the password can now see the photos."
            : "Guests now see that the album isn't ready, password or not.",
      });
    }

    case "public": {
      const photoId = formData.get("photoId");
      if (typeof photoId !== "string") throw unknownIntent();
      const found = await setGuestAlbumPhotoPublic(
        eventId,
        photoId,
        formData.get("public") === "true",
      );
      if (!found) requireFound(null);
      return null;
    }

    case "remove": {
      const photoId = formData.get("photoId");
      if (typeof photoId !== "string") throw unknownIntent();
      const removed = await removeGuestAlbumPhoto(eventId, photoId);
      if (removed?.deletedStorageKey) {
        await destroyImages([removed.deletedStorageKey]);
      }
      return redirect(path);
    }

    case "reorder": {
      const order = formData
        .getAll("order")
        .filter((value): value is string => typeof value === "string");
      // a stale list is dropped; the revalidation shows the real order
      await reorderGuestAlbumPhotos(eventId, order);
      return null;
    }

    default:
      throw unknownIntent();
  }
}

export const meta: Route.MetaFunction = ({ loaderData }) => [
  {
    title: loaderData
      ? `Admin - Guest photos - ${loaderData.event.title}`
      : "Admin - Guest photos",
  },
];

type LoaderData = Route.ComponentProps["loaderData"];
type ActionData = Route.ComponentProps["actionData"];
type Album = NonNullable<LoaderData["album"]>;

function errorsFor(actionData: ActionData, field: string) {
  return actionData && "error" in actionData
    ? (actionData.error?.[field] ?? undefined)
    : undefined;
}

export default function AdminGuestPhotosPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { event, album, guestUrl, maxFiles, passwordMinLength } = loaderData;

  return (
    <div className="animate-page-in flex flex-col gap-10">
      <div>
        <BackLink to={`/admin/events/${event.id}`}>{event.title}</BackLink>
        <AdminPageHeader
          eyebrow="Photos"
          title="Guest album"
          subtitle="A private album for the guests of this dinner, behind a password. Stage the photos here, choose which ones also go on the public gallery, then open the album and send the guests the link and the password."
        />
      </div>

      {album ? (
        <>
          <AlbumStatus
            album={album}
            guestUrl={guestUrl}
            passwordMinLength={passwordMinLength}
            passwordErrors={errorsFor(actionData, "password")}
          />
          <UploadPhotos
            eventTitle={event.title}
            photoCount={album.photos.length}
            maxFiles={maxFiles}
            imageErrors={errorsFor(actionData, "images")}
          />
          <AlbumPhotos album={album} eventTitle={event.title} />
        </>
      ) : (
        <CreateAlbum
          passwordMinLength={passwordMinLength}
          passwordErrors={errorsFor(actionData, "password")}
        />
      )}
    </div>
  );
}

function PasswordField({
  label,
  description,
  minLength,
  errors,
}: {
  label: string;
  description: string;
  minLength: number;
  errors: string[] | undefined;
}) {
  return (
    <Field
      labelProps={{ children: label }}
      inputProps={{
        name: "password",
        type: "text",
        autoComplete: "off",
        spellCheck: false,
        required: true,
        minLength,
      }}
      description={description}
      errors={errors}
    />
  );
}

function CreateAlbum({
  passwordMinLength,
  passwordErrors,
}: {
  passwordMinLength: number;
  passwordErrors: string[] | undefined;
}) {
  return (
    <Card className="flex max-w-xl flex-col gap-4 p-4">
      <div>
        <h2 className="text-xl font-semibold">Create the guest album</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Choose the password you&apos;ll send the guests. The album starts
          closed, so nobody sees it until you open it.
        </p>
      </div>
      <Form method="POST" className="flex flex-col gap-4">
        <input type="hidden" name="intent" value="create" />
        <PasswordField
          label="Password for the guests"
          description={`At least ${passwordMinLength} characters. Write it down: it's stored encrypted, so it can be replaced here but not shown again.`}
          minLength={passwordMinLength}
          errors={passwordErrors}
        />
        <Button type="submit" className="self-start">
          Create album
        </Button>
      </Form>
    </Card>
  );
}

function AlbumStatus({
  album,
  guestUrl,
  passwordMinLength,
  passwordErrors,
}: {
  album: Album;
  guestUrl: string;
  passwordMinLength: number;
  passwordErrors: string[] | undefined;
}) {
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(guestUrl);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link.");
    }
  }

  return (
    <Card as="section" className="flex flex-col gap-5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold">Status</h2>
          {album.open ? (
            <Badge variant="info">Open to guests</Badge>
          ) : (
            <Badge variant="secondary">Staging: closed to guests</Badge>
          )}
        </div>
        <Form method="POST">
          <Button
            type="submit"
            name="intent"
            value={album.open ? "close" : "open"}
            variant={album.open ? "outline" : "default"}
            size="sm"
          >
            {album.open ? "Close album" : "Open album to guests"}
          </Button>
        </Form>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Link for the guests</p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="bg-background min-w-0 rounded px-2 py-1 text-sm break-all">
            {guestUrl}
          </code>
          <Button type="button" variant="outline" size="sm" onClick={copyLink}>
            <CopyIcon className="size-4" /> Copy link
          </Button>
          <Link
            to={new URL(guestUrl).pathname}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            <ExternalLinkIcon className="size-4" /> Preview
          </Link>
        </div>
        <p className="text-muted-foreground text-sm">
          {album.open
            ? "Send the guests this link together with the password."
            : "Guests who open the link now are told the album isn't ready yet. You can preview it, since you're logged in."}
        </p>
      </div>

      <Form
        method="POST"
        className="flex max-w-xl flex-col gap-3"
        // a fresh form after the change is saved
        key={album.passwordVersion}
      >
        <input type="hidden" name="intent" value="password" />
        <PasswordField
          label="Change the password"
          description={`At least ${passwordMinLength} characters. Guests who already opened the album need the new one.`}
          minLength={passwordMinLength}
          errors={passwordErrors}
        />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          className="self-start"
        >
          Set new password
        </Button>
      </Form>
    </Card>
  );
}

function UploadPhotos({
  eventTitle,
  photoCount,
  maxFiles,
  imageErrors,
}: {
  eventTitle: string;
  photoCount: number;
  maxFiles: number;
  imageErrors: string[] | undefined;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const count = useRef(photoCount);

  useEffect(() => {
    if (photoCount > count.current) formRef.current?.reset();
    count.current = photoCount;
  }, [photoCount]);

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Add photos</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Uploads land in the guest album of {eventTitle}, in the order you
          choose them. They stay private until you mark them public.
        </p>
      </div>

      <Card className="p-4">
        <Form
          ref={formRef}
          method="POST"
          encType="multipart/form-data"
          replace
          className="flex flex-col gap-4"
        >
          <input type="hidden" name="intent" value="upload" />
          <Field
            labelProps={{ children: "Photos" }}
            inputProps={{
              name: "images",
              type: "file",
              multiple: true,
              tabIndex: 0,
              accept: VALID_IMAGE_TYPES.join(","),
              className: cn(
                fileFieldClassName,
                imageErrors?.length && "border-destructive-light/50",
              ),
            }}
            description={`or drop them here — up to ${maxFiles} at a time`}
            errors={imageErrors}
          />
          <Field
            labelProps={{ children: "Caption (optional)" }}
            inputProps={{ name: "caption", type: "text" }}
            description="Applies to every photo in this upload."
          />
          <Button type="submit" className="self-start">
            Upload photos
          </Button>
        </Form>
      </Card>
    </section>
  );
}

function AlbumPhotos({
  album,
  eventTitle,
}: {
  album: Album;
  eventTitle: string;
}) {
  const { photos } = album;
  const { ordered, moveBy } = useAlbumOrder(photos);
  const publicCount = photos.filter((photo) => photo.isPublic).length;

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">
          In this album{" "}
          <span className="text-muted-foreground font-normal">
            ({photos.length}, {publicCount} public)
          </span>
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Every photo here is for the guests. Mark a photo public and it also
          shows in the event&apos;s public gallery
          {photos.length > 1 ? "; use the arrows to change the order" : ""}.
        </p>
      </div>

      {photos.length === 0 ? (
        <AdminEmptyState
          icon={<ImageIcon className="size-6" />}
          title="No photos yet"
          description="Upload a few above and they show up here, newest last."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ordered.map((photo, index) => (
            <li key={photo.id}>
              <Card className="flex h-full flex-col overflow-hidden">
                <div className="relative">
                  <OptimizedImage
                    image={photo.image}
                    width={480}
                    height={320}
                    alt={photo.altText ?? eventTitle}
                  />
                  <span className="bg-background/85 text-foreground absolute top-2 left-2 px-2 py-1 text-xs font-semibold">
                    {index + 1}
                  </span>
                </div>
                <div className="flex flex-col gap-3 p-4">
                  <p className="min-w-0 truncate text-sm">
                    {photo.caption ?? (
                      <span className="text-muted-foreground">No caption</span>
                    )}
                  </p>
                  <div className="flex items-center gap-2">
                    <PublicToggle photo={photo} />
                    <span className="flex-1" />
                    {ordered.length > 1 ? (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label="Move earlier"
                          disabled={index === 0}
                          onClick={() => moveBy(photo.id, -1)}
                        >
                          <ArrowLeftIcon className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          aria-label="Move later"
                          disabled={index === ordered.length - 1}
                          onClick={() => moveBy(photo.id, 1)}
                        >
                          <ArrowRightIcon className="size-4" />
                        </Button>
                      </>
                    ) : null}
                    <DeletePhoto photo={photo} />
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type AlbumPhoto = Album["photos"][number];

/** Public on or off, shown at once and saved in the background. */
function PublicToggle({ photo }: { photo: AlbumPhoto }) {
  const fetcher = useFetcher();
  const pending = fetcher.formData?.get("public");
  const isPublic =
    typeof pending === "string" ? pending === "true" : photo.isPublic;

  return (
    <fetcher.Form method="POST">
      <input type="hidden" name="intent" value="public" />
      <input type="hidden" name="photoId" value={photo.id} />
      <input type="hidden" name="public" value={String(!isPublic)} />
      <Button
        type="submit"
        size="sm"
        variant={isPublic ? "default" : "outline"}
        aria-pressed={isPublic}
        title={
          isPublic
            ? "Shown in the public gallery. Click to keep it for the guests only."
            : "Only the guests see it. Click to show it in the public gallery too."
        }
      >
        {isPublic ? (
          <GlobeIcon className="size-4" />
        ) : (
          <LockIcon className="size-4" />
        )}
        {isPublic ? "Public" : "Guests only"}
      </Button>
    </fetcher.Form>
  );
}

function DeletePhoto({ photo }: { photo: AlbumPhoto }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="destructive-outline"
            size="icon-sm"
            aria-label="Delete photo"
          />
        }
      >
        <Trash2Icon className="size-4" />
      </DialogTrigger>
      <DialogContent
        showClose={false}
        overlayClassName="bg-background/75"
        className="gap-4 p-4 shadow-[0_24px_64px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-start gap-3">
          <OptimizedImage
            image={photo.image}
            width={96}
            height={64}
            alt=""
            className="w-24 shrink-0 rounded-lg"
          />
          <div className="flex flex-col gap-1">
            <DialogTitle className="text-xl font-semibold">
              Delete this photo?
            </DialogTitle>
            <DialogDescription>
              {photo.isPublic
                ? "It's also in the public gallery, and goes from there too. This can't be undone."
                : "It goes from the guest album. This can't be undone."}
            </DialogDescription>
          </div>
        </div>
        <Form method="POST" replace className="flex justify-end gap-3">
          <input type="hidden" name="intent" value="remove" />
          <input type="hidden" name="photoId" value={photo.id} />
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancel
          </DialogClose>
          <Button type="submit" variant="destructive-outline">
            Delete photo
          </Button>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

/** The order shown at once on every move, saved through a fetcher. */
function useAlbumOrder(photos: AlbumPhoto[]) {
  const fetcher = useFetcher();
  const serverKey = photos.map((photo) => photo.id).join(",");
  const [order, setOrder] = useState(() => photos.map((photo) => photo.id));
  const [syncedKey, setSyncedKey] = useState(serverKey);

  // whatever the server last said wins: an upload, a delete, a saved order
  if (serverKey !== syncedKey) {
    setSyncedKey(serverKey);
    setOrder(photos.map((photo) => photo.id));
  }

  function moveBy(id: string, delta: number) {
    const from = order.indexOf(id);
    const to = from + delta;
    if (from === -1 || to < 0 || to >= order.length) return;

    const next = order.filter((other) => other !== id);
    next.splice(to, 0, id);
    setOrder(next);

    const body = new FormData();
    body.set("intent", "reorder");
    for (const photoId of next) body.append("order", photoId);
    void fetcher.submit(body, { method: "POST" });
  }

  const byId = new Map(photos.map((photo) => [photo.id, photo]));
  const ordered = order.flatMap((id) => {
    const photo = byId.get(id);
    return photo ? [photo] : [];
  });

  return { ordered, moveBy };
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorContent error={error} />;
}
