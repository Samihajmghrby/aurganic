import type { SupabaseClient } from "@supabase/supabase-js";
import { PHOTO_BUCKET, PHOTO_QUALITIES, PHOTO_TARGET_BYTES, outputSize, photoPath, photoToken, squareCrop, uploadErrorMessage } from "@/lib/planner";

/** Thrown with a message that is safe to show to the team as it is. */
export class PhotoError extends Error {}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/**
 * Cut the middle square out of a picture, shrink it to the standard size and save it as a JPEG,
 * lowering the quality a step at a time until the file is small enough for a phone connection.
 * The picture is turned the right way up using the camera's own orientation.
 */
export async function resizeToSquareJpeg(file: Blob): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError("This picture could not be opened. Try saving it as a JPG or PNG and choose it again.");
  }
  try {
    const { sx, sy, size } = squareCrop(bitmap.width, bitmap.height);
    const side = outputSize(size);
    const canvas = document.createElement("canvas");
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new PhotoError("This browser cannot prepare the picture. Try Chrome or Safari.");
    // A transparent PNG would turn black as a JPEG: put it on white first.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, side, side);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, sx, sy, size, size, 0, 0, side, side);

    let best: Blob | null = null;
    for (const quality of PHOTO_QUALITIES) {
      const blob = await toJpeg(canvas, quality);
      if (!blob) break;
      best = blob;
      if (blob.size <= PHOTO_TARGET_BYTES) break;
    }
    if (!best) throw new PhotoError("This browser could not prepare the picture. Try Chrome or Safari.");
    return best;
  } finally {
    bitmap.close();
  }
}

/** Upload the prepared photo under a new file name and return its public https link. */
export async function uploadRecipePhoto(supabase: SupabaseClient, recipeId: string, photo: Blob): Promise<string> {
  const path = photoPath(recipeId, photoToken());
  // A new name every time and a long cache life: the file at a link never changes.
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, photo, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error) throw new PhotoError(uploadErrorMessage(error as { message?: string; statusCode?: string }));
  const url = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
  if (!/^https:\/\/\S+$/.test(url)) throw new PhotoError("The photo was uploaded, but its link does not start with https://. Paste a link instead.");
  return url;
}
