import type { GalleryImageModel } from "../view-models";

/**
 * Where a layout is rendering.
 *
 * - `page` — the standalone /gallery route: every image in the app, so the
 *   layout is free to take the full width and label which event an image
 *   came from.
 * - `section` — embedded in a past event's detail page: one event's images
 *   only, sharing the page with the story column, so the layout must stay
 *   compact and drop the (redundant) event labels.
 */
export type GalleryLayoutVariant = "page" | "section";

export interface GalleryLayoutProps {
  images: GalleryImageModel[];
  variant?: GalleryLayoutVariant;
  /** offer each photo's full-size file in the viewer (the guest albums) */
  showFullSize?: boolean;
  /** round corners instead of torn paper edges (the catering galleries) */
  rounded?: boolean;
}
