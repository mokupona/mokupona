import { useState } from "react";

import type { CateringPhotoModel } from "./catering.server";

import { OptimizedImage } from "~/components/optimized-image";
import { useText } from "~/features/site-text/site-text-context";
import { cn } from "~/lib/utils";

/**
 * A section's photos: the first one wide, the rest in a row under it. A photo
 * whose file is gone drops out and the others close ranks.
 */
export function SectionPhotos({
  photos,
  priority = false,
  className,
}: {
  photos: CateringPhotoModel[];
  /** near the top of the page, so the first photo loads right away */
  priority?: boolean;
  className?: string;
}) {
  const t = useText();
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());
  const shown = photos.filter((photo) => !broken.has(photo.id));
  if (shown.length === 0) return null;

  // an even pair reads better side by side than one big and one small
  const [wide, rest] =
    shown.length === 2 ? [null, shown] : [shown[0], shown.slice(1)];
  const markBroken = (id: string) =>
    setBroken((current) => new Set(current).add(id));

  return (
    <div className={cn("flex flex-col gap-3 md:gap-4", className)}>
      {wide ? (
        <OptimizedImage
          key={wide.id}
          image={wide.image}
          alt={wide.alt ?? t("catering.photos.alt")}
          width={1600}
          height={900}
          sizes="(min-width: 1152px) 1072px, 100vw"
          loading={priority ? "eager" : "lazy"}
          onBroken={() => markBroken(wide.id)}
          className="rounded-page"
        />
      ) : null}
      {rest.length > 0 ? (
        <div
          className={cn(
            "grid gap-3 md:gap-4",
            rest.length % 3 === 0 ? "grid-cols-3" : "grid-cols-2",
            rest.length % 4 === 0 && "md:grid-cols-4",
          )}
        >
          {rest.map((photo) => (
            <OptimizedImage
              key={photo.id}
              image={photo.image}
              alt={photo.alt ?? t("catering.photos.alt")}
              width={640}
              height={640}
              sizes="(min-width: 1152px) 540px, 50vw"
              loading="lazy"
              onBroken={() => markBroken(photo.id)}
              className="md:rounded-page rounded-lg"
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
