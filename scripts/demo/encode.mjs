// Turns a raw Playwright recording plus its cues file into the portfolio's demo set:
//   <name>.mp4 (H.264), <name>.webm (VP9), <name>-poster.jpg, <name>.vtt, <name>-contact.jpg (for review only)
// Usage: node encode.mjs <raw.webm> <cues.json> <outDir> <name> [posterSeconds]
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 8 * 1024 * 1024;
const [raw, cuesFile, outDir, name, posterArg] = process.argv.slice(2);
if (!raw || !cuesFile || !outDir || !name) {
  console.error('usage: node encode.mjs <raw.webm> <cues.json> <outDir> <name> [posterSeconds]');
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });

const { trimStart, end, cues } = JSON.parse(readFileSync(cuesFile, 'utf8'));
const duration = Math.max(1, end - trimStart);
const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const trim = ['-ss', trimStart.toFixed(3), '-i', raw, '-t', duration.toFixed(3)];
const out = (ext) => join(outDir, `${name}${ext}`);

// Screen recordings are mostly flat colour, so a high CRF stays sharp and small. If a file still
// comes out over the cap, it is re-encoded at a higher CRF (at most three times).
const TARGET_BYTES = 7.5 * 1024 * 1024;
function encodeUnderCap(ext, argsFor, crf) {
  for (let attempt = 0; attempt < 4; attempt += 1, crf += 3) {
    ff([...trim, ...argsFor(crf), out(ext)]);
    if (statSync(out(ext)).size <= TARGET_BYTES) return crf;
  }
  return crf - 3;
}
const mp4Crf = encodeUnderCap('.mp4', (crf) => ['-an', '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow',
  '-crf', String(crf), '-tune', 'stillimage', '-movflags', '+faststart'], 27);
const webmCrf = encodeUnderCap('.webm', (crf) => ['-an', '-vf', 'fps=30', '-c:v', 'libvpx-vp9', '-b:v', '700k', '-crf', String(crf),
  '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2'], 40);

const posterAt = posterArg ? Number(posterArg) : Math.min(duration - 0.5, duration * 0.6);
ff(['-ss', (trimStart + posterAt).toFixed(3), '-i', raw, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4', out('-poster.jpg')]);
ff([...trim, '-vf', 'fps=1/5,scale=480:-2,tile=4x5', '-frames:v', '1', '-q:v', '5', out('-contact.jpg')]);

const stamp = (s) => {
  const t = Math.max(0, s);
  const h = String(Math.floor(t / 3600)).padStart(2, '0');
  const m = String(Math.floor((t % 3600) / 60)).padStart(2, '0');
  const sec = (t % 60).toFixed(3).padStart(6, '0');
  return `${h}:${m}:${sec}`;
};
const vtt = ['WEBVTT', ''];
cues.forEach((cue, i) => {
  const start = cue.start - trimStart;
  const stop = Math.min((cue.end ?? end) - trimStart, duration);
  if (stop <= 0 || start >= duration) return;
  vtt.push(String(i + 1), `${stamp(start)} --> ${stamp(stop)}`, cue.text, '');
});
writeFileSync(out('.vtt'), vtt.join('\n'));

const report = {};
for (const ext of ['.mp4', '.webm', '-poster.jpg', '.vtt']) report[ext] = statSync(out(ext)).size;
console.log(JSON.stringify({ duration: Number(duration.toFixed(1)), mp4Crf, webmCrf, bytes: report }, null, 2));
if (duration < 55 || duration > 95) console.warn(`warning: duration ${duration.toFixed(1)}s is outside 60-90s`);
for (const ext of ['.mp4', '.webm']) if (report[ext] > MAX_BYTES) console.warn(`warning: ${name}${ext} is over 8 MB`);
