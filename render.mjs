// Deterministic frame-by-frame renderer for Three.js scene pages.
// Usage:
//   node render.mjs scene.html <seconds> out.mp4 [audio.wav]
//   node render.mjs scene.html <seconds> --stills 1.5,10,22 [--outdir stills]
// The page must expose window.sceneReady (Promise) and window.renderAt(t) (may be async).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const GPU_ARGS = process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const W = 1080, H = 1920, FPS = 30;

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const stills = flag('--stills');
const outdir = flag('--outdir') || 'stills';
const [sceneFile, secondsStr, outFile, audioFile] = args;
if (!sceneFile || !secondsStr || (!outFile && !stills)) {
  console.error('Usage: node render.mjs scene.html <seconds> out.mp4 [audio.wav] | --stills t1,t2 [--outdir dir]');
  process.exit(1);
}
const seconds = parseFloat(secondsStr);
const root = process.cwd();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.wav': 'audio/wav', '.css': 'text/css', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: [...GPU_ARGS, '--enable-webgl',
         '--hide-scrollbars', '--mute-audio', `--window-size=${W},${H}`],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('console', (m) => { if (['error', 'warn'].includes(m.type())) console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/${sceneFile}`, { waitUntil: 'load' });
await page.evaluate(() => window.sceneReady);
const renderer = await page.evaluate(() => window.rendererInfo || '');
console.log('GPU:', renderer);

const shoot = async (t, type = 'jpeg') => {
  await page.evaluate((tt) => window.renderAt(tt), t);
  return page.screenshot({ type, quality: type === 'jpeg' ? 95 : undefined, optimizeForSpeed: true });
};

if (stills) {
  fs.mkdirSync(outdir, { recursive: true });
  for (const s of stills.split(',').map(Number)) {
    const buf = await shoot(s, 'png');
    const f = path.join(outdir, `still_${s.toFixed(2)}.png`);
    fs.writeFileSync(f, buf);
    console.log('wrote', f);
  }
} else {
  const ff = ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-'];
  if (audioFile) ff.push('-i', audioFile);
  ff.push('-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-r', String(FPS));
  if (audioFile) ff.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest');
  ff.push('-movflags', '+faststart', outFile);
  const proc = spawn('ffmpeg', ff, { stdio: ['pipe', 'ignore', 'inherit'] });
  const total = Math.round(seconds * FPS);
  const t0 = Date.now();
  for (let i = 0; i < total; i++) {
    const buf = await shoot(i / FPS);
    if (!proc.stdin.write(buf)) await new Promise((r) => proc.stdin.once('drain', r));
    if (i % 60 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${i}/${total}  ${(el).toFixed(0)}s elapsed, ~${((total - i) * el / Math.max(i, 1)).toFixed(0)}s left`);
    }
  }
  proc.stdin.end();
  await new Promise((r) => proc.on('close', r));
  console.log('done:', outFile);
}
await browser.close();
server.close();
