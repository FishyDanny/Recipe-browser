/**
 * @jest-environment node
 */
import { isAllowedStoryImageSrc, sanitiseStoryForStorage, sanitiseStoryHtml } from '../story-html';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('sanitiseStoryHtml', () => {
  it('keeps the formatting the editor produces', () => {
    const html =
      '<h2>Sunday lunch</h2><p>Nan made these <strong>every</strong> <em>Sunday</em>, <u>no</u> <s>exceptions</s>.</p>' +
      '<ul><li>one</li></ul><ol start="2"><li>two</li></ol><blockquote><p>quote</p></blockquote><hr><pre><code>x</code></pre>';
    expect(sanitiseStoryHtml(html)).toBe(html.replace('<hr>', '<hr />'));
  });

  it('removes scripts, event handlers, inline styles and frames', () => {
    const clean = sanitiseStoryHtml(
      '<p style="color:red" onclick="steal()">Hi</p><script>alert(1)</script><img src="https://example.com/a.jpg" onerror="alert(2)">' +
        '<iframe src="https://evil.example"></iframe><svg><script>alert(3)</script></svg><style>p{}</style>'
    );
    expect(clean).toBe('<p>Hi</p><img src="https://example.com/a.jpg" />');
    expect(clean).not.toMatch(/script|onerror|onclick|style|iframe|svg|alert/i);
  });

  it('drops unsafe link schemes and marks every link rel=noopener', () => {
    expect(sanitiseStoryHtml('<a href="javascript:alert(2)">link</a>')).toBe(
      '<a rel="noopener noreferrer nofollow" target="_blank">link</a>'
    );
    expect(sanitiseStoryHtml('<a href="https://example.com" rel="opener" target="_self" onclick="x()">site</a>')).toBe(
      '<a href="https://example.com" rel="noopener noreferrer nofollow" target="_blank">site</a>'
    );
    expect(sanitiseStoryHtml('<a href="mailto:nan@example.com">email</a>')).toContain('href="mailto:nan@example.com"');
    expect(sanitiseStoryHtml('<a href="data:text/html,<script>alert(1)</script>">x</a>')).not.toContain('href');
  });

  it('keeps https and raster data images only', () => {
    expect(sanitiseStoryHtml(`<img src="${PNG}" alt="scones">`)).toBe(`<img src="${PNG}" alt="scones" />`);
    expect(sanitiseStoryHtml('<img src="http://example.com/a.jpg">')).toBe('');
    expect(sanitiseStoryHtml('<img src="//example.com/a.jpg">')).toBe('');
    expect(sanitiseStoryHtml('<img src="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=">')).toBe('');
    expect(sanitiseStoryHtml('<img src="javascript:alert(1)">')).toBe('');
  });

  it('returns an empty string for nothing', () => {
    expect(sanitiseStoryHtml(null)).toBe('');
    expect(sanitiseStoryHtml(undefined)).toBe('');
    expect(sanitiseStoryHtml('')).toBe('');
  });
});

describe('isAllowedStoryImageSrc', () => {
  it('accepts https and raster data URLs', () => {
    expect(isAllowedStoryImageSrc('https://example.com/a.webp')).toBe(true);
    expect(isAllowedStoryImageSrc(PNG)).toBe(true);
    expect(isAllowedStoryImageSrc('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
  });

  it('refuses everything else', () => {
    for (const src of [undefined, '', 'http://example.com/a.png', 'data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,PHA+', 'ftp://x/a.png', 'not a url']) {
      expect(isAllowedStoryImageSrc(src)).toBe(false);
    }
  });
});

describe('sanitiseStoryForStorage', () => {
  it('stores null when nothing readable is left', () => {
    expect(sanitiseStoryForStorage('<p></p>')).toBeNull();
    expect(sanitiseStoryForStorage('<script>alert(1)</script>')).toBeNull();
    expect(sanitiseStoryForStorage(undefined)).toBeNull();
  });

  it('stores the cleaned story when it has text or an image', () => {
    expect(sanitiseStoryForStorage('<p onclick="x()">Nan made these every Sunday.</p><img src=x onerror="alert(1)">')).toBe(
      '<p>Nan made these every Sunday.</p>'
    );
    expect(sanitiseStoryForStorage(`<p><img src="${PNG}"></p>`)).toBe(`<p><img src="${PNG}" /></p>`);
  });
});
