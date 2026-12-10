/**
 * Recipe photos uploaded from the admin panel. Pure helpers only (no browser or database code),
 * so the rules are tested and the screen just calls them.
 */

/** The Supabase Storage bucket the photos live in (created by migration 0009). */
export const PHOTO_BUCKET = "recipe-photos";

/** Every uploaded photo is resized to a square this many pixels wide (smaller originals are not enlarged). */
export const PHOTO_SIZE = 640;

/** The photo's file size aim, in bytes: the admin lowers the JPEG quality until it fits. The bucket refuses more than 500 KB. */
export const PHOTO_TARGET_BYTES = 150_000;

/** JPEG qualities tried in turn until the photo is small enough. */
export const PHOTO_QUALITIES = [0.84, 0.76, 0.68, 0.6, 0.5] as const;

/** The biggest file someone may pick (a phone photo is about 3-8 MB). Bigger ones are refused before any work is done. */
export const PHOTO_MAX_SOURCE_BYTES = 25 * 1024 * 1024;

/** The centred square to cut out of a picture: top-left corner and side length, in whole pixels. */
export function squareCrop(width: number, height: number): { sx: number; sy: number; size: number } {
  const size = Math.max(1, Math.floor(Math.min(width, height)));
  return { sx: Math.floor((width - size) / 2), sy: Math.floor((height - size) / 2), size };
}

/** Side of the finished photo for a square crop of the given size: never enlarged, never above PHOTO_SIZE. */
export function outputSize(cropSize: number): number {
  return Math.max(1, Math.min(PHOTO_SIZE, Math.floor(cropSize)));
}

/**
 * Where a photo goes in the bucket. Every upload gets its own file name (the token), so a new photo
 * never overwrites one that members are still looking at before the team publishes.
 */
export function photoPath(recipeId: string, token: string): string {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${clean(recipeId) || "recipe"}/${clean(token) || "photo"}.jpg`;
}

/** True when a photo link points into our own photo storage (as opposed to a link someone pasted). */
export function isUploadedPhoto(url: string): boolean {
  return url.includes(`/storage/v1/object/public/${PHOTO_BUCKET}/`);
}

/** A short random token for photoPath. */
export function photoToken(random: () => number = Math.random, now: number = Date.now()): string {
  return `${now.toString(36)}${Math.floor(random() * 36 ** 4).toString(36).padStart(4, "0")}`;
}

/** Whether a picked file looks like a picture we can try to read. The final check is whether the browser can open it. */
export function pickedFileProblem(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith("image/")) return "That is not a picture. Choose a JPG, PNG or WebP photo.";
  if (file.size > PHOTO_MAX_SOURCE_BYTES) return "That photo is very large (over 25 MB). Choose a smaller one.";
  return null;
}

/** A plain-words message for a failed upload, from the error Supabase Storage returned. */
export function uploadErrorMessage(error: { message?: string; statusCode?: string | number; status?: number } | null | undefined): string {
  const text = `${error?.message ?? ""}`.toLowerCase();
  const status = Number(error?.statusCode ?? error?.status ?? 0);
  if (/bucket not found/.test(text) || (status === 404 && /bucket/.test(text))) {
    return "Photo storage is not set up yet. Ask Rabih to run the photo setup (migration 0009) in Supabase, then try again.";
  }
  if (/row-level security|unauthori[sz]ed|not allowed|permission/.test(text) || status === 401 || status === 403) {
    return "This account is not allowed to upload photos. Sign in with a staff account, or check that the photo setup (migration 0009) has been run.";
  }
  if (/too large|exceeded|payload|size/.test(text) || status === 413) {
    return "The photo is too large to upload. Try a smaller picture.";
  }
  if (/mime|not supported|invalid_mime/.test(text)) {
    return "That picture type is not accepted. Choose a JPG, PNG or WebP photo.";
  }
  return "The upload did not work. Check your connection and try again.";
}
