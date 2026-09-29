// Demo recorder: Playwright recordVideo at 1920x1080 with a visible cursor, paced input and
// timestamped caption cues. Copy this file into a project's scripts/demo/ folder and drive it
// from a project-specific script (see example-script.mjs).
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// Playwright is loaded from DEMO_PLAYWRIGHT when set (a file URL to another install's
// playwright/index.mjs), so the demo can reuse an installed browser without a download.
const { chromium } = await import(process.env.DEMO_PLAYWRIGHT ?? 'playwright');

const SIZE = { width: 1920, height: 1080 };

// Draws a cursor and a click ring, since recordVideo captures neither. Uses the CSSOM only,
// so it also works on pages whose CSP forbids inline style attributes.
function cursorOverlay() {
  const install = () => {
    if (document.getElementById('__demo-cursor') || !document.body) return;
    const cursor = document.createElement('div');
    cursor.id = '__demo-cursor';
    Object.assign(cursor.style, {
      position: 'fixed', left: '0px', top: '0px', width: '22px', height: '22px', marginLeft: '-11px', marginTop: '-11px',
      borderRadius: '50%', background: 'rgba(20, 20, 20, 0.55)', border: '2px solid #ffffff',
      boxShadow: '0 1px 4px rgba(0, 0, 0, 0.45)', zIndex: '2147483647', pointerEvents: 'none',
      transition: 'transform 120ms ease-out', transform: 'scale(1)',
    });
    document.body.appendChild(cursor);
    const at = (e) => { cursor.style.left = `${e.clientX}px`; cursor.style.top = `${e.clientY}px`; };
    document.addEventListener('mousemove', at, true);
    document.addEventListener('mousedown', (e) => {
      at(e);
      cursor.style.transform = 'scale(0.7)';
      const ring = document.createElement('div');
      Object.assign(ring.style, {
        position: 'fixed', left: `${e.clientX}px`, top: `${e.clientY}px`, width: '40px', height: '40px', marginLeft: '-20px', marginTop: '-20px',
        borderRadius: '50%', border: '3px solid rgba(230, 120, 30, 0.9)', zIndex: '2147483646', pointerEvents: 'none',
        transition: 'transform 450ms ease-out, opacity 450ms ease-out', transform: 'scale(0.4)', opacity: '1',
      });
      document.body.appendChild(ring);
      requestAnimationFrame(() => { ring.style.transform = 'scale(1.6)'; ring.style.opacity = '0'; });
      setTimeout(() => ring.remove(), 500);
    }, true);
    document.addEventListener('mouseup', () => { cursor.style.transform = 'scale(1)'; }, true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
}

/**
 * Starts a recording session.
 * @param {{ outDir: string, colorScheme?: 'light' | 'dark', storageState?: string, extraHTTPHeaders?: Record<string, string> }} options
 */
export async function startDemo({ outDir, colorScheme = 'light', storageState, extraHTTPHeaders }) {
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: SIZE, screen: SIZE, deviceScaleFactor: 1,
    recordVideo: { dir: outDir, size: SIZE },
    locale: 'en-AU', timezoneId: 'Australia/Sydney', colorScheme, bypassCSP: true,
    storageState, extraHTTPHeaders,
  });
  await context.addInitScript(cursorOverlay);
  const page = await context.newPage();
  const videoStart = Date.now();
  const cues = [];
  let trimStart = 0;
  let mouse = { x: SIZE.width / 2, y: SIZE.height / 2 };
  const now = () => (Date.now() - videoStart) / 1000;

  const demo = {
    page, context,
    /** Marks where the edited video starts (skips blank loading frames). */
    begin() { trimStart = now(); },
    /** Shows a caption from now until the next cue (or `seconds` later). */
    say(text, seconds) {
      const start = now();
      const last = cues[cues.length - 1];
      if (last && last.end === null) last.end = start;
      cues.push({ start, end: seconds ? start + seconds : null, text });
    },
    pause(ms) { return page.waitForTimeout(ms); },
    async moveTo(locator, { steps = 28 } = {}) {
      await locator.scrollIntoViewIfNeeded();
      const box = await locator.boundingBox();
      if (!box) throw new Error('moveTo: element has no box');
      const target = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await page.mouse.move(target.x, target.y, { steps });
      mouse = target;
    },
    async click(locator, { pauseAfter = 700 } = {}) {
      await demo.moveTo(locator);
      await page.waitForTimeout(250);
      await locator.click();
      await page.waitForTimeout(pauseAfter);
    },
    async type(locator, text, { delay = 55, pauseAfter = 500 } = {}) {
      await demo.click(locator, { pauseAfter: 200 });
      await locator.pressSequentially(text, { delay });
      await page.waitForTimeout(pauseAfter);
    },
    async scrollBy(dy, { steps = 20, pauseAfter = 600 } = {}) {
      for (let i = 0; i < steps; i += 1) {
        await page.mouse.wheel(0, dy / steps);
        await page.waitForTimeout(18);
      }
      await page.waitForTimeout(pauseAfter);
    },
    get mouse() { return mouse; },
    /** Closes the browser, saves the raw video and a cues file, and returns their paths. */
    async finish(name = 'raw') {
      const end = now();
      const last = cues[cues.length - 1];
      if (last && last.end === null) last.end = end;
      const video = page.video();
      await context.close();
      const rawPath = join(outDir, `${name}.webm`);
      renameSync(await video.path(), rawPath);
      await browser.close();
      const cuesPath = join(outDir, `${name}.cues.json`);
      writeFileSync(cuesPath, JSON.stringify({ trimStart, end, cues }, null, 2));
      return { rawPath, cuesPath };
    },
  };
  return demo;
}
