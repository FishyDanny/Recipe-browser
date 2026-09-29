import {
  IMAGE_QUALITY,
  IMAGE_TOO_LARGE_MESSAGE,
  MAX_IMAGE_DATA_URL_LENGTH,
  MAX_IMAGE_DIMENSION,
  MAX_SOURCE_FILE_BYTES,
} from './image-limits';

export class ImageUploadError extends Error {}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new ImageUploadError("Couldn't read that file as a photo."));
    image.src = src;
  });
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ImageUploadError("Couldn't read that file."));
    reader.readAsDataURL(file);
  });
}

/**
 * Reads a photo the cook picked or pasted, shrinks it so the longest side is
 * at most MAX_IMAGE_DIMENSION pixels, and returns a JPEG data URL under the
 * server's size cap. Throws ImageUploadError with a message people can act on.
 */
export async function prepareImageFile(file: File | Blob): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new ImageUploadError('Choose a photo file (JPEG, PNG, WebP or HEIC).');
  }
  if (file.size > MAX_SOURCE_FILE_BYTES) {
    throw new ImageUploadError(IMAGE_TOO_LARGE_MESSAGE);
  }

  const original = await readAsDataUrl(file);
  const image = await loadImage(original);
  const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new ImageUploadError("Your browser couldn't process that photo.");
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const result = canvas.toDataURL('image/jpeg', IMAGE_QUALITY);
  if (result.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new ImageUploadError(IMAGE_TOO_LARGE_MESSAGE);
  }
  return result;
}
