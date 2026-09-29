import parse from 'html-react-parser';
import { sanitiseStoryHtml } from '@/lib/server/story-html';

/**
 * Renders a recipe story on the server. The HTML is sanitised again here, so
 * stories saved before sanitising moved to the server are safe as well, and
 * the text is in the page's HTML rather than filled in after hydration.
 */
export function StoryHtml({ html }: { html: string }) {
  const clean = sanitiseStoryHtml(html);
  if (!clean) return null;
  return <>{parse(clean)}</>;
}
