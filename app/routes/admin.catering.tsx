import {
  ArrowDownIcon,
  ArrowUpIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  GripVerticalIcon,
  ImagesIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  TypeIcon,
} from "lucide-react";
import { Form, Link, useFetcher } from "react-router";
import { z } from "zod";

import type { Route } from "./+types/admin.catering";

import { useSortableOrder } from "~/components/admin-sortable";
import { AdminPageHeader } from "~/components/admin-ui";
import { RouteErrorContent } from "~/components/route-error-content";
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
import { requestLoggerContext } from "~/features/auth/middleware.server";
import {
  GALLERY_LABELS,
  isCustomSection,
  LAYOUT_LABELS,
  SECTION_INFO,
  sectionLabel,
} from "~/features/catering/admin-catering";
import {
  BUILT_IN_SECTIONS,
  CATERING_GALLERIES,
  GALLERY_LOOK,
  isBuiltInSection,
  layoutOf,
  SECTION_LAYOUTS,
  type CateringGallery,
  type SectionLayout,
} from "~/features/catering/catering";
import {
  getCateringSettings,
  setCateringGalleryEnabled,
  setCateringPageEnabled,
} from "~/features/catering/catering.server";
import { destroyImages } from "~/features/images/image-storage.server";
import { Glyph } from "~/features/sitelen/sprite";
import { cn } from "~/lib/utils";
import {
  addBuiltInCateringSection,
  listCateringPhotos,
  listCateringSections,
  removeCateringSection,
  reorderCateringSections,
  setCateringSectionLayout,
  setCateringSectionVisible,
} from "~/models/catering.server";
import { redirectWithToast } from "~/utils/toast.server";

const flag = z.enum(["true", "false"]).transform((value) => value === "true");

const ActionSchema = z.discriminatedUnion("intent", [
  z.object({ intent: z.literal("page"), enabled: flag }),
  z.object({
    intent: z.literal("gallery"),
    gallery: z.enum(CATERING_GALLERIES),
    enabled: flag,
  }),
  z.object({
    intent: z.literal("visible"),
    sectionId: z.string().min(1),
    visible: flag,
  }),
  z.object({
    intent: z.literal("layout"),
    sectionId: z.string().min(1),
    layout: z.enum(SECTION_LAYOUTS),
  }),
  z.object({ intent: z.literal("add"), kind: z.enum(BUILT_IN_SECTIONS) }),
  z.object({ intent: z.literal("remove"), sectionId: z.string().min(1) }),
  z.object({ intent: z.literal("reorder"), order: z.array(z.string()) }),
]);

export async function loader() {
  const [settings, sections, photos] = await Promise.all([
    getCateringSettings(),
    listCateringSections(),
    listCateringPhotos(),
  ]);

  const count = (matches: (photo: (typeof photos)[number]) => boolean) =>
    photos.filter(matches).length;

  return {
    settings,
    sections: sections.map(
      ({ id, kind, visible, headline, layout, items }) => ({
        id,
        kind,
        visible,
        headline,
        layout: layoutOf({ kind, layout, items }),
        photoCount: count((photo) => photo.sectionId === id),
      }),
    ),
    missing: BUILT_IN_SECTIONS.filter(
      (kind) => !sections.some((section) => section.kind === kind),
    ),
    galleries: CATERING_GALLERIES.map((gallery) => ({
      gallery,
      enabled: settings.galleries[gallery],
      photoCount: count((photo) => photo.gallery === gallery),
    })),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  const logger = context.get(requestLoggerContext);
  const formData = await request.formData();
  const parsed = ActionSchema.safeParse({
    ...Object.fromEntries(formData),
    order: formData.getAll("order"),
  });
  if (!parsed.success) throw new Response("Bad request", { status: 400 });

  const change = parsed.data;
  logger.info(change, "Catering page changed");

  switch (change.intent) {
    case "page":
      await setCateringPageEnabled(change.enabled);
      return redirectWithToast("/admin/catering", {
        title: change.enabled
          ? "The catering page is on"
          : "The catering page is off",
        type: "success",
      });
    case "gallery":
      await setCateringGalleryEnabled(change.gallery, change.enabled);
      return null;
    case "visible":
      await setCateringSectionVisible(change.sectionId, change.visible);
      return null;
    case "layout":
      await setCateringSectionLayout(change.sectionId, change.layout);
      return null;
    case "add":
      await addBuiltInCateringSection(change.kind);
      return redirectWithToast("/admin/catering", {
        title: "Section added at the end of the page",
        type: "success",
      });
    case "remove":
      await destroyImages(await removeCateringSection(change.sectionId));
      return redirectWithToast("/admin/catering", {
        title: "Section removed",
        type: "success",
      });
    case "reorder":
      // a list that no longer matches (another tab added or removed one) is
      // dropped; revalidation puts the real order back on screen
      await reorderCateringSections(change.order);
      return null;
  }
}

export const meta: Route.MetaFunction = () => [{ title: "Admin - Catering" }];

type LoaderData = Route.ComponentProps["loaderData"];

export default function AdminCateringPage({
  loaderData,
}: Route.ComponentProps) {
  const { settings, sections, missing, galleries } = loaderData;

  return (
    <div className="animate-page-in flex flex-col gap-10">
      <div>
        <AdminPageHeader
          eyebrow="catering"
          title="Catering page"
          subtitle="Switch the page on or off, arrange its sections and choose every photo."
          actions={
            <>
              <Link
                to="/catering"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ExternalLinkIcon aria-hidden className="size-4" />
                View page
              </Link>
              <Link
                to="/admin/texts/catering"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <TypeIcon aria-hidden className="size-4" />
                Edit texts
              </Link>
            </>
          }
        />

        <Card className="flex flex-wrap items-center gap-4 p-4 md:p-5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">Show the catering page</h2>
              <Badge variant={settings.page ? "info" : "secondary"} pill>
                {settings.page ? "on" : "off"}
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              {settings.page
                ? "Everyone can open it, and the menu, the footer and the about page link to it."
                : "Visitors get the page-not-found page and no links to it. Moderators and admins can still look at it."}
            </p>
          </div>
          <Form method="POST" replace>
            <input type="hidden" name="intent" value="page" />
            <input
              type="hidden"
              name="enabled"
              value={settings.page ? "false" : "true"}
            />
            <Button
              type="submit"
              variant={settings.page ? "destructive-outline" : "default"}
            >
              {settings.page ? "Switch off" : "Switch on"}
            </Button>
          </Form>
        </Card>
      </div>

      <SectionList sections={sections} />
      <AddSection missing={missing} />
      <Galleries galleries={galleries} />
    </div>
  );
}

function SectionList({ sections }: { sections: LoaderData["sections"] }) {
  const fetcher = useFetcher();
  const { ordered, moveBy, drag } = useSortableOrder(sections, (order) => {
    const body = new FormData();
    body.set("intent", "reorder");
    for (const id of order) body.append("order", id);
    void fetcher.submit(body, { method: "POST" });
  });

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Sections</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Drag them, or use the arrows, to change the order on the page. The
          title at the top always comes first. “Style” sets how a section shows
          its points.
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {ordered.map((section, index) => (
          <li
            key={section.id}
            {...drag.itemProps(section.id)}
            className={cn(
              "cursor-grab active:cursor-grabbing",
              drag.draggingId === section.id && "opacity-50",
            )}
          >
            <SectionRow
              section={section}
              isFirst={index === 0}
              isLast={index === ordered.length - 1}
              onMove={(delta) => moveBy(section.id, delta)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SectionRow({
  section,
  isFirst,
  isLast,
  onMove,
}: {
  section: LoaderData["sections"][number];
  isFirst: boolean;
  isLast: boolean;
  onMove: (delta: number) => void;
}) {
  const fetcher = useFetcher();
  const label = sectionLabel(section);
  const info = isBuiltInSection(section.kind)
    ? SECTION_INFO[section.kind]
    : null;

  return (
    <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <GripVerticalIcon
          aria-hidden
          className="text-muted-foreground size-5 shrink-0"
        />
        <div className={cn("min-w-0", !section.visible && "opacity-55")}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">{label}</h3>
            {section.visible ? null : (
              <Badge variant="secondary" pill>
                hidden
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground text-sm">
            {info?.description ?? "Your own section."}
          </p>
          {section.layout ? (
            <LayoutPicker
              sectionId={section.id}
              layout={section.layout}
              label={label}
            />
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="outline"
          size="icon"
          aria-label={`Move “${label}” up`}
          disabled={isFirst}
          onClick={() => onMove(-1)}
        >
          <ArrowUpIcon className="size-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label={`Move “${label}” down`}
          disabled={isLast}
          onClick={() => onMove(1)}
        >
          <ArrowDownIcon className="size-4" />
        </Button>
        <Link
          to={
            info
              ? `/admin/texts/catering#${info.textKey}`
              : `/admin/catering/sections/${section.id}`
          }
          aria-label={`Edit the text of “${label}”`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "px-3",
          )}
        >
          <PencilIcon aria-hidden className="size-4" />
          Text
        </Link>
        <Link
          to={`/admin/catering/photos/${section.id}`}
          aria-label={`Photos of “${label}”`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "px-3",
          )}
        >
          <ImagesIcon aria-hidden className="size-4" />
          Photos ({section.photoCount})
        </Link>
        <fetcher.Form method="POST">
          <input type="hidden" name="intent" value="visible" />
          <input type="hidden" name="sectionId" value={section.id} />
          <input
            type="hidden"
            name="visible"
            value={section.visible ? "false" : "true"}
          />
          <Button
            type="submit"
            variant="outline"
            size="icon"
            aria-label={section.visible ? `Hide “${label}”` : `Show “${label}”`}
          >
            {section.visible ? (
              <EyeIcon className="size-4" />
            ) : (
              <EyeOffIcon className="size-4" />
            )}
          </Button>
        </fetcher.Form>
        <RemoveSection section={section} label={label} />
      </div>
    </Card>
  );
}

/** Numbered, plain list, cards or text; saved as soon as it's picked. */
function LayoutPicker({
  sectionId,
  layout,
  label,
}: {
  sectionId: string;
  layout: SectionLayout;
  label: string;
}) {
  const fetcher = useFetcher();
  const saving = fetcher.formData?.get("layout");

  return (
    <label className="mt-2 flex w-fit items-center gap-2 text-sm font-semibold">
      Style
      <select
        aria-label={`Style of “${label}”`}
        value={typeof saving === "string" ? saving : layout}
        onChange={(event) =>
          void fetcher.submit(
            { intent: "layout", sectionId, layout: event.target.value },
            { method: "POST" },
          )
        }
        className="border-input bg-card focus-visible:outline-ring h-9 cursor-pointer rounded-md border px-2 text-sm font-normal focus-visible:outline-2"
      >
        {SECTION_LAYOUTS.map((option) => (
          <option key={option} value={option}>
            {LAYOUT_LABELS[option]}
          </option>
        ))}
      </select>
    </label>
  );
}

function RemoveSection({
  section,
  label,
}: {
  section: LoaderData["sections"][number];
  label: string;
}) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="destructive-outline"
            size="icon"
            aria-label={`Remove “${label}”`}
          />
        }
      >
        <Trash2Icon className="size-4" />
      </DialogTrigger>
      <DialogContent showClose={false}>
        <DialogTitle>Remove “{label}”?</DialogTitle>
        <DialogDescription>
          {isCustomSection(section)
            ? "Its text is deleted. This can't be undone. To keep it for later, hide it instead."
            : "You can add it back below. Its texts stay as they are."}
          {section.photoCount > 0
            ? " Its photos are taken down too, and deleted if they aren't used anywhere else."
            : null}
        </DialogDescription>
        <Form method="POST" replace className="flex justify-end gap-3">
          <input type="hidden" name="intent" value="remove" />
          <input type="hidden" name="sectionId" value={section.id} />
          <DialogClose render={<Button type="button" variant="outline" />}>
            Cancel
          </DialogClose>
          <Button type="submit" variant="destructive-outline">
            Remove section
          </Button>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function AddSection({ missing }: { missing: LoaderData["missing"] }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Add a section</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          New sections go to the end of the page. Move them from there.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/admin/catering/sections/new" className={buttonVariants()}>
          <PlusIcon aria-hidden className="size-4" />
          Your own section
        </Link>
        {missing.map((kind) => (
          <Form key={kind} method="POST" replace>
            <input type="hidden" name="intent" value="add" />
            <input type="hidden" name="kind" value={kind} />
            <Button type="submit" variant="outline">
              <PlusIcon aria-hidden className="size-4" />
              {SECTION_INFO[kind].label}
            </Button>
          </Form>
        ))}
      </div>
    </section>
  );
}

function galleryStatus({
  enabled,
  photoCount,
}: {
  enabled: boolean;
  photoCount: number;
}) {
  if (photoCount === 0) return "Add photos to make this symbol clickable.";
  return enabled
    ? "Clickable: it opens these photos."
    : "Not clickable. The photos are kept.";
}

function Galleries({ galleries }: { galleries: LoaderData["galleries"] }) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold">Symbol galleries</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          The three symbols under “Ways to do it” each open their own gallery.
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-3">
        {galleries.map((entry) => (
          <li key={entry.gallery}>
            <GalleryCard {...entry} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function GalleryCard({
  gallery,
  enabled,
  photoCount,
}: {
  gallery: CateringGallery;
  enabled: boolean;
  photoCount: number;
}) {
  const fetcher = useFetcher();

  return (
    <Card className="flex h-full flex-col gap-3 p-4">
      <Glyph
        word={GALLERY_LOOK[gallery].glyph}
        animate={false}
        className="-ml-1 size-16"
      />
      <div>
        <h3 className="text-lg font-semibold">{GALLERY_LABELS[gallery]}</h3>
        <p className="text-muted-foreground text-sm">
          {galleryStatus({ enabled, photoCount })}
        </p>
      </div>
      <div className="mt-auto flex flex-wrap gap-2">
        <Link
          to={`/admin/catering/photos/${gallery}`}
          aria-label={`Photos behind ${GALLERY_LABELS[gallery]}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "px-3",
          )}
        >
          <ImagesIcon aria-hidden className="size-4" />
          Photos ({photoCount})
        </Link>
        {photoCount > 0 ? (
          <fetcher.Form method="POST">
            <input type="hidden" name="intent" value="gallery" />
            <input type="hidden" name="gallery" value={gallery} />
            <input
              type="hidden"
              name="enabled"
              value={enabled ? "false" : "true"}
            />
            <Button type="submit" size="sm" variant="outline" className="px-3">
              {enabled ? "Make not clickable" : "Make clickable"}
            </Button>
          </fetcher.Form>
        ) : null}
      </div>
    </Card>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorContent error={error} />;
}
