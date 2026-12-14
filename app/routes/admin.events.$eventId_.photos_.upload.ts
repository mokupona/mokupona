import type { Route } from "./+types/admin.events.$eventId_.photos_.upload";

import {
  destroyImages,
  storeImages,
} from "~/features/images/image-storage.server";
import { parseImageFormData } from "~/features/images/image-upload.server";
import { getEventById } from "~/models/event.server";
import {
  addGuestAlbumPhotos,
  getGuestAlbumForEvent,
} from "~/models/guest-album.server";
import { requireFound } from "~/shared/http.server";
import { imageFileSchema, MAX_GALLERY_FILES } from "~/shared/image";

// One batch of photos for a guest album. The staging page shrinks the photos
// in the browser and sends them here a few at a time, so no single request
// gets near the proxy's size limit; the answer is JSON so the page can tell
// which files made it. The admin layout's middleware guards it like the page.

export interface GuestAlbumUploadResult {
  stored: number;
  /** a message per problem, for the page to list */
  errors: string[];
}

export async function action({ params, request }: Route.ActionArgs) {
  const { eventId } = params;
  await getEventById(eventId).then(requireFound);
  // before anything is stored, so no upload is stranded
  requireFound(await getGuestAlbumForEvent(eventId));

  const parsed = await parseImageFormData(request, "images", MAX_GALLERY_FILES);
  if (!parsed.success) {
    return Response.json(
      {
        stored: 0,
        errors: [parsed.uploadError],
      } satisfies GuestAlbumUploadResult,
      { status: 400 },
    );
  }

  const files = parsed.formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
  const caption = parsed.formData.get("caption");

  const fileSchema = imageFileSchema();
  const errors: string[] = [];
  const valid = files.filter((file) => {
    const result = fileSchema.safeParse(file);
    if (!result.success) {
      errors.push(`${file.name}: ${result.error.issues[0]?.message}`);
    }
    return result.success;
  });

  const results = await storeImages(valid, "guest-album");
  const stored = results.flatMap((result, index) =>
    result.status === "fulfilled"
      ? [
          {
            contentType: valid[index].type,
            caption:
              typeof caption === "string" && caption.trim()
                ? caption.trim()
                : null,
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

  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      errors.push(`${valid[index].name}: couldn't be stored, try it again`);
    }
  }

  return Response.json({
    stored: stored.length,
    errors,
  } satisfies GuestAlbumUploadResult);
}
