import type { SubmissionResult } from "@conform-to/react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  GripVerticalIcon,
  ImageIcon,
  Trash2Icon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Form, redirect, useFetcher } from "react-router";
import { z } from "zod";

import type { Route } from "./+types/admin.catering_.photos.$place";

import {
  GALLERY_SHAPES,
  ImageFramingDialog,
} from "~/components/admin-image-framer";
import { useSortableOrder } from "~/components/admin-sortable";
import { AdminEmptyState, AdminPageHeader } from "~/components/admin-ui";
import { Field, fileFieldClassName } from "~/components/forms";
import { OptimizedImage } from "~/components/optimized-image";
import { RouteErrorContent } from "~/components/route-error-content";
import { BackLink } from "~/components/section";
import { Button } from "~/components/ui/button";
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
  GALLERY_LABELS,
  placeFromParam,
  sectionLabel,
} from "~/features/catering/admin-catering";
import type { CateringPlace } from "~/features/catering/catering";
import { listGalleryImages } from "~/features/gallery/gallery.server";
import { withParsedImageForm } from "~/features/images/image-form-action.server";
import {
  destroyImages,
  storeImages,
} from "~/features/images/image-storage.server";
import { cn } from "~/lib/utils";
import {
  addUploadedCateringPhotos,
  getCateringSection,
  linkGalleryPhotosToCatering,
  listCateringPhotos,
  removeCateringPhoto,
  reorderCateringPhotos,
} from "~/models/catering.server";
import { requireFound, unknownIntent } from "~/shared/http.server";
import {
  imageFileSchema,
  MAX_GALLERY_FILES,
  VALID_IMAGE_TYPES,
} from "~/shared/image";

// The files are validated one by one against imageFileSchema() below.
const UploadSchema = z.object({
  intent: z.literal("upload"),
  caption: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((value) => value || null),
});

/** The place in the address and its name; 404 for a section that's gone. */
async function requirePlace(
  param: string,
): Promise<{ place: CateringPlace; title: string; kind: string }> {
  const place = placeFromParam(param);
  if ("gallery" in place) {
    return { place, title: GALLERY_LABELS[place.gallery], kind: "gallery" };
  }
  const section = requireFound(await getCateringSection(place.sectionId));
  return { place, title: sectionLabel(section), kind: section.kind };
}

export async function loader({ params }: Route.LoaderArgs) {
  const { place, title, kind } = await requirePlace(params.place);
  const [photos, galleryImages] = await Promise.all([
    listCateringPhotos(place),
    listGalleryImages(),
  ]);

  // the event galleries' photos that aren't here yet, each one once
  const seen = new Set(photos.map((photo) => photo.image.id));
  const pickable = galleryImages.flatMap(({ image, alt, event }) => {
    if (seen.has(image.id)) return [];
    seen.add(image.id);
    return [{ image, alt, event: event?.title ?? "Other" }];
  });

  return { title, kind, photos, pickable, maxFiles: MAX_GALLERY_FILES };
}

function uploadError(message: string): SubmissionResult {
  return { status: "error", error: { images: [message] } };
}

export async function action({ request, params }: Route.ActionArgs) {
  // before any upload is stored: a section removed in another tab must yield
  // a 404, not stranded files
  const { place } = await requirePlace(params.place);
  const here = `/admin/catering/photos/${params.place}`;

  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    return withParsedImageForm(request, {
      fieldName: "images",
      schema: UploadSchema,
      maxFiles: MAX_GALLERY_FILES,
      async onSuccess({ value, formData }) {
        const files = formData
          .getAll("images")
          .filter(
            (entry): entry is File => entry instanceof File && entry.size > 0,
          );
        if (files.length === 0) return uploadError("Choose at least one photo");
        for (const file of files) {
          const checked = imageFileSchema().safeParse(file);
          if (!checked.success) {
            return uploadError(
              `${file.name}: ${checked.error.issues[0].message}`,
            );
          }
        }

        const results = await storeImages(files, "catering");
        const stored = results.flatMap((result, index) =>
          result.status === "fulfilled"
            ? [
                {
                  contentType: files[index].type,
                  caption: value.caption,
                  ...result.value,
                },
              ]
            : [],
        );
        try {
          await addUploadedCateringPhotos(place, stored);
        } catch (error) {
          await destroyImages(stored.map((image) => image.storageKey));
          throw error;
        }

        const failed = files.filter(
          (_, index) => results[index].status === "rejected",
        );
        if (failed.length > 0) {
          return uploadError(
            `These could not be stored, try them again: ${failed.map((file) => file.name).join(", ")}`,
          );
        }
        return redirect(here);
      },
    });
  }

  const formData = await request.formData();
  const strings = (name: string) =>
    formData
      .getAll(name)
      .filter((value): value is string => typeof value === "string");

  switch (formData.get("intent")) {
    case "pick":
      await linkGalleryPhotosToCatering(place, strings("imageId"));
      return redirect(here);
    case "remove": {
      const [photoId = ""] = strings("photoId");
      await destroyImages([await removeCateringPhoto(place, photoId)]);
      return redirect(here);
    }
    case "reorder":
      await reorderCateringPhotos(place, strings("order"));
      return null;
    default:
      throw unknownIntent();
  }
}

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: `Admin - Catering photos - ${loaderData?.title ?? ""}` },
];

function subtitleFor(kind: string, photoCount: number) {
  if (kind === "gallery") {
    return "The photos people see when they click this symbol on the catering page.";
  }
  if (kind === "photos" && photoCount === 0) {
    return "Right now the page shows the four newest gallery photos. As soon as you add one here, it shows yours instead.";
  }
  return "The first photo is shown big, the others in rows under it. Two photos stand side by side.";
}

export default function AdminCateringPhotosPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { title, kind, photos, pickable, maxFiles } = loaderData;
  const uploadForm = useRef<HTMLFormElement>(null);
  const photoCount = useRef(photos.length);
  useEffect(() => {
    if (photos.length > photoCount.current) uploadForm.current?.reset();
    photoCount.current = photos.length;
  }, [photos.length]);

  const imageErrors = actionData?.error?.images;

  return (
    <div className="animate-page-in">
      <BackLink to="/admin/catering">Catering page</BackLink>
      <AdminPageHeader
        eyebrow="catering photos"
        title={title}
        subtitle={subtitleFor(kind, photos.length)}
      />

      <div className="flex flex-col gap-10">
        <Card className="flex flex-col gap-5 p-4 md:p-5">
          <Form
            ref={uploadForm}
            method="POST"
            encType="multipart/form-data"
            replace
            className="flex flex-col gap-4"
          >
            <input type="hidden" name="intent" value="upload" />
            <Field
              labelProps={{ children: "Upload photos" }}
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
              description={`Up to ${maxFiles} at a time, 3 MB each.`}
              errors={imageErrors}
            />
            <Field
              labelProps={{ children: "Caption (optional)" }}
              inputProps={{ name: "caption", type: "text", maxLength: 300 }}
              description="For every photo in this upload. Galleries show it, and screen readers read it out."
              errors={actionData?.error?.caption}
            />
            <div className="flex flex-wrap gap-3">
              <Button type="submit">Upload photos</Button>
              {pickable.length > 0 ? (
                <GalleryPicker pickable={pickable} />
              ) : null}
            </div>
          </Form>
        </Card>

        <PhotoList photos={photos} />
      </div>
    </div>
  );
}

type LoaderData = Route.ComponentProps["loaderData"];

/** Choose photos that already hang in an event's gallery. */
function GalleryPicker({ pickable }: { pickable: LoaderData["pickable"] }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const fetcher = useFetcher();

  function toggle(id: string) {
    setPicked((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  function add() {
    const body = new FormData();
    body.set("intent", "pick");
    for (const id of picked) body.append("imageId", id);
    void fetcher.submit(body, { method: "POST" });
    setPicked(new Set());
    setOpen(false);
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Choose from our gallery
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-1.5rem)] max-w-3xl">
          <div className="flex flex-col gap-1">
            <DialogTitle className="pr-8">Choose from our gallery</DialogTitle>
            <DialogDescription>
              Photos from past events, newest first. They stay in the
              event&apos;s gallery too.
            </DialogDescription>
          </div>
          <ul className="grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto p-1 sm:grid-cols-4">
            {pickable.map(({ image, alt, event }) => {
              const selected = picked.has(image.id);
              return (
                <li key={image.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggle(image.id)}
                    className={cn(
                      "focus-visible:outline-ring block w-full rounded-lg p-1 text-left focus-visible:outline-2",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-foreground/5",
                    )}
                  >
                    <OptimizedImage
                      image={image}
                      alt={alt}
                      width={320}
                      height={240}
                      loading="lazy"
                      className="rounded-md"
                    />
                    <span className="block truncate px-1 pt-1 text-xs">
                      {event}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={picked.size === 0} onClick={add}>
              {picked.size === 1 ? "Add 1 photo" : `Add ${picked.size} photos`}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PhotoList({ photos }: { photos: LoaderData["photos"] }) {
  const fetcher = useFetcher();
  const { ordered, moveBy, drag } = useSortableOrder(photos, (order) => {
    const body = new FormData();
    body.set("intent", "reorder");
    for (const id of order) body.append("order", id);
    void fetcher.submit(body, { method: "POST" });
  });

  if (photos.length === 0) {
    return (
      <AdminEmptyState
        icon={<ImageIcon className="size-6" />}
        title="No photos chosen yet"
        description="Upload some above, or choose from our gallery."
      />
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">
          Photos here{" "}
          <span className="text-muted-foreground font-normal">
            ({photos.length})
          </span>
        </h2>
        {photos.length > 1 ? (
          <p className="text-muted-foreground mt-1 text-sm">
            Drag them, or use the arrows, to change their order.
          </p>
        ) : null}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ordered.map((photo, index) => (
          <li
            key={photo.id}
            {...drag.itemProps(photo.id)}
            className={cn(
              "cursor-grab active:cursor-grabbing [&_img]:pointer-events-none",
              drag.draggingId === photo.id && "opacity-50",
            )}
          >
            <PhotoCard
              photo={photo}
              number={index + 1}
              isFirst={index === 0}
              isLast={index === ordered.length - 1}
              onMove={(delta) => moveBy(photo.id, delta)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PhotoCard({
  photo,
  number,
  isFirst,
  isLast,
  onMove,
}: {
  photo: LoaderData["photos"][number];
  number: number;
  isFirst: boolean;
  isLast: boolean;
  onMove: (delta: number) => void;
}) {
  const [broken, setBroken] = useState(false);

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <div className="relative">
        <OptimizedImage
          image={photo.image}
          width={480}
          height={320}
          alt={photo.altText ?? photo.caption ?? `Photo ${number}`}
          onBroken={() => setBroken(true)}
        />
        <span className="bg-background/85 text-foreground absolute top-2 left-2 inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-semibold">
          <GripVerticalIcon
            aria-hidden
            className="text-muted-foreground size-3.5"
          />
          {number}
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <p className={cn("text-sm", broken && "text-destructive-light")}>
          {broken
            ? "The file of this photo is gone, so visitors don't see it. Remove it."
            : (photo.caption ?? (
                <span className="text-muted-foreground">No caption</span>
              ))}
        </p>
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label={`Move photo ${number} earlier`}
            disabled={isFirst}
            onClick={() => onMove(-1)}
          >
            <ArrowLeftIcon className="size-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={`Move photo ${number} later`}
            disabled={isLast}
            onClick={() => onMove(1)}
          >
            <ArrowRightIcon className="size-4" />
          </Button>
          <ImageFramingDialog
            image={photo.image}
            shapes={GALLERY_SHAPES}
            title="Adjust this photo"
            iconOnly
          />
          <Dialog>
            <DialogTrigger
              render={
                <Button
                  type="button"
                  variant="destructive-outline"
                  size="icon"
                  className="ml-auto"
                  aria-label={`Remove photo ${number}`}
                />
              }
            >
              <Trash2Icon className="size-4" />
            </DialogTrigger>
            <DialogContent showClose={false}>
              <DialogTitle>Remove this photo?</DialogTitle>
              <DialogDescription>
                It disappears from here. If it isn&apos;t used anywhere else on
                the site, the file is deleted too, which can&apos;t be undone.
              </DialogDescription>
              <Form method="POST" replace className="flex justify-end gap-3">
                <input type="hidden" name="intent" value="remove" />
                <input type="hidden" name="photoId" value={photo.id} />
                <DialogClose
                  render={<Button type="button" variant="outline" />}
                >
                  Cancel
                </DialogClose>
                <Button type="submit" variant="destructive-outline">
                  Remove photo
                </Button>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </Card>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorContent error={error} />;
}
