'use client';

import { useEffect, useState } from 'react';
import parse from 'html-react-parser';
import DOMPurify from 'dompurify';

export function SafeHTML({ html }: { html: string }) {
  const [sanitized, setSanitized] = useState<string>('');

  useEffect(() => {
    // Only sanitize on the client to avoid Vercel Serverless SSR jsdom crashes
    setSanitized(DOMPurify.sanitize(html));
  }, [html]);

  if (!sanitized) return null;

  return <>{parse(sanitized)}</>;
}
