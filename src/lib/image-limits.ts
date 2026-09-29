/**
 * Photo limits. Photos are stored inline as data URLs for now, so these caps
 * keep one upload from bloating the database and every page that lists it.
 * The client shrinks photos to MAX_IMAGE_DIMENSION before upload, which
 * normally lands well under the cap.
 */
export const MAX_IMAGE_DIMENSION = 1600;
export const IMAGE_QUALITY = 0.82;
/** About 1.1 MB of image once base64 overhead is removed. */
export const MAX_IMAGE_DATA_URL_LENGTH = 1_500_000;
/** Refuse to even try to read files bigger than this in the browser. */
export const MAX_SOURCE_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_RECIPE_PHOTOS = 6;
export const MAX_COMMENT_PHOTOS = 4;

export const IMAGE_TOO_LARGE_MESSAGE =
  'That photo is too large. Try a smaller photo, or take a screenshot of it and upload that.';
