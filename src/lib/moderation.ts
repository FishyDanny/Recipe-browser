import { Filter } from 'bad-words';

// Initialize singleton to parse memory efficiently
const filter = new Filter();

/**
 * Checks text for profanity or banned words. Returns true if blocked.
 */
export function isProfane(text: string): boolean {
  if (!text) return false;
  return filter.isProfane(text);
}

/**
 * Ensures embedded links are simple HTTP/HTTPS references to prevent JS code execution.
 */
export function isSafeUrl(urlPattern: string): boolean {
  try {
    const url = new URL(urlPattern);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false; // If it fails URL parsing, it's blocked.
  }
}

/**
 * Mocks image moderation. In production at scale, this would ping AWS Rekognition
 * or Sightengine to verify visual safety.
 */
export async function isSafeImage(imageUrl: string): Promise<boolean> {
  // A simple block for obviously malicious extensions
  if (imageUrl.includes('.exe') || imageUrl.includes('.js')) return false;

  // Returning true by default to maintain free tier Vercel boundaries
  // Future production scaling hook -> await awsRekognition.detectModerationLabels()
  return true;
}
