import { Link } from "react-router";

import type { GalleryImageModel } from "../view-models";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "~/components/ui/carousel";
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog";
import { formatEventMonthYear } from "~/features/events/date-format";
import { useText } from "~/features/site-text/site-text-context";
import { cn } from "~/lib/utils";
import {
  deliversFramedImage,
  getImageUrl,
  RESPONSIVE_IMAGE_WIDTHS,
} from "~/shared/image";
import { cropOf, framedImageStyle, framedSize } from "~/shared/image-crop";
import { useImageConfig } from "~/shared/root-data";

const SLIDE_WIDTH = 1280;

const FALLBACK_ASPECT = 3 / 2;

const ARROW_CLASS =
  "bg-card/90 text-foreground hover:bg-card z-10 top-1/2 -translate-y-1/2 shadow-md backdrop-blur-sm";

function GallerySlide({
  image,
  showFullSize,
}: {
  image: GalleryImageModel;
  showFullSize: boolean;
}) {
  const t = useText();
  const config = useImageConfig();
  const { width, height } = image.image;
  const size = framedSize(image.image);
  const aspect = size ? size.width / size.height : FALLBACK_ASPECT;
  const slideHeight = Math.round(SLIDE_WIDTH / aspect);
  // the local provider serves the whole file; the slide then frames it
  const crop = cropOf(image.image);
  const framing =
    crop && width && height && !deliversFramedImage(image.image, config)
      ? framedImageStyle(crop, { width, height }, aspect)
      : null;
  const event = image.event;
  const date = event ? new Date(event.date) : null;

  const src = getImageUrl(image.image, config, {
    width: SLIDE_WIDTH,
    height: slideHeight,
    fit: "contain",
  });

  const srcSet = RESPONSIVE_IMAGE_WIDTHS.map((w) => {
    const h = Math.round(w / aspect);
    const url = getImageUrl(image.image, config, {
      width: w,
      height: h,
      fit: "contain",
    });
    return `${url} ${w}w`;
  }).join(", ");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-[60dvh] items-center justify-center">
        {src && framing ? (
          // as large as the slide allows at the framing's own shape
          <div
            className="relative max-w-full overflow-hidden"
            style={{
              aspectRatio: `${aspect}`,
              width: `min(100%, calc(60dvh * ${aspect}))`,
            }}
          >
            <img src={src} alt={image.alt} style={framing} />
          </div>
        ) : src ? (
          <img
            src={src}
            srcSet={srcSet}
            sizes="(min-width: 1024px) 960px, 90vw"
            width={SLIDE_WIDTH}
            height={slideHeight}
            alt={image.alt}
            className="h-auto max-h-full w-auto max-w-full object-contain"
          />
        ) : null}
      </div>
      {showFullSize && image.image.id ? (
        // the stored file, whole: what a guest saves to keep
        <a
          href={`/file/${image.image.id}`}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring w-fit text-sm underline underline-offset-4 transition-colors focus-visible:ring-2 focus-visible:outline-hidden"
        >
          {t("gallery.lightbox.fullSize")}
        </a>
      ) : null}
      {image.caption || event ? (
        <div className="text-foreground/80 flex flex-col gap-1 text-sm">
          {image.caption ? (
            <span className="font-light">{image.caption}</span>
          ) : null}
          {event && date ? (
            <Link
              to={`/events/${event.id}`}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring w-fit transition-colors focus-visible:ring-2 focus-visible:outline-hidden"
            >
              {event.title} ·{" "}
              <time dateTime={date.toISOString()} suppressHydrationWarning>
                {formatEventMonthYear(date)}
              </time>
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function GalleryLightbox({
  images,
  startIndex,
  open,
  onOpenChange,
  showFullSize = false,
}: {
  images: GalleryImageModel[];
  startIndex: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** a link to the whole stored file under each photo, to save it */
  showFullSize?: boolean;
}) {
  const t = useText();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-5xl overflow-y-auto">
        <DialogTitle className="sr-only">
          {t("gallery.lightbox.title")}
        </DialogTitle>
        <Carousel opts={{ startIndex, loop: true }}>
          <CarouselContent>
            {images.map((image) => (
              <CarouselItem key={image.id}>
                <GallerySlide image={image} showFullSize={showFullSize} />
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className={cn(ARROW_CLASS, "left-2")} />
          <CarouselNext className={cn(ARROW_CLASS, "right-2")} />
        </Carousel>
      </DialogContent>
    </Dialog>
  );
}
