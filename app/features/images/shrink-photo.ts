// Client-side: a photo straight off a phone or camera is often 5–15 MB, more
// than the server takes per file (3 MB) and, a dozen at once, more than the
// proxy in front of the site lets through at all. So big photos are scaled
// down and re-encoded as JPEG in the browser before they're sent.

import { VALID_IMAGE_TYPES } from "~/shared/image";

/** Longest side kept: sharp on any screen, and still fine to save. */
export const MAX_PHOTO_SIDE = 2560;
/** The server's per-file limit (MAX_IMAGE_BYTES in app/shared/image.ts). */
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  close(): void;
}

async function decode(file: File): Promise<Decoded> {
  // createImageBitmap turns the photo upright by its EXIF orientation
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      // fall through to an <img>, which some browsers decode more formats with
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function toJpeg(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/jpeg",
      quality,
    );
  });
}

/**
 * The photo as it should be uploaded: untouched when it is already small
 * enough in a format the server takes, otherwise scaled to MAX_PHOTO_SIDE and
 * saved as a JPEG under the server's limit. Throws when the browser can't
 * read the file as an image.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  const decoded = await decode(file);

  try {
    const { width, height } = decoded;
    const fits =
      VALID_IMAGE_TYPES.includes(file.type) &&
      file.size <= MAX_PHOTO_BYTES &&
      Math.max(width, height) <= MAX_PHOTO_SIDE;
    if (fits) return file;

    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unsupported");
    // JPEG has no transparency: paint white under a transparent PNG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);

    let blob = await toJpeg(canvas, 0.88);
    for (const quality of [0.8, 0.7, 0.6]) {
      if (blob.size <= MAX_PHOTO_BYTES) break;
      blob = await toJpeg(canvas, quality);
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: file.lastModified,
    });
  } finally {
    decoded.close();
  }
}
