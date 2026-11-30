// Deterministic frame-by-frame renderer for Three.js scene pages.
// Usage:
//   node render.mjs scene.html <seconds> out.mp4 [audio.wav]
//   node render.mjs scene.html <seconds> --stills 1.5,10,22 [--outdir stills]
//   node render.mjs videos/<id>/scene.html --sheet   (kit scenes: ONE sheet.png = frame 0 + the end of every
//                                                    scene + the cover; also writes thumbnail.jpg)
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
const sheet = args.includes('--sheet'); if (sheet) args.splice(args.indexOf('--sheet'), 1);
const stills = flag('--stills');
const outdir = flag('--outdir') || 'stills';
const [sceneFile, secondsStr, outFile, audioFile] = args;
if (!sceneFile || (!sheet && (!secondsStr || (!outFile && !stills)))) {
  console.error('Usage: node render.mjs scene.html <seconds> out.mp4 [audio.wav] | --stills t1,t2 [--outdir dir] | scene.html --sheet');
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

if (sheet) {
  // One image for the visual check: frame 0, the last moment of every scene (all its elements on screen), the cover.
  const { ends, total, coverAt } = await page.evaluate(() => ({ ends: window.sceneEnds, total: window.kitTotal, coverAt: window.kitCoverAt }));
  if (!ends) { console.error('--sheet needs a kit scene (window.sceneEnds)'); process.exit(1); }
  const dir = path.dirname(sceneFile), tmp = path.join(dir, '_sheet');
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const ts = [0, ...ends.map((e, i) => (i === ends.length - 1 ? total - 0.3 : e - 0.25))];
  for (const [i, t] of ts.entries()) fs.writeFileSync(path.join(tmp, `${String(i).padStart(3, '0')}.png`), await shoot(t, 'png'));
  await page.goto(`http://127.0.0.1:${port}/${sceneFile}?thumb`, { waitUntil: 'load' });
  await page.evaluate(() => window.sceneReady);
  const cover = await shoot(coverAt, 'jpeg');
  fs.writeFileSync(path.join(dir, 'thumbnail.jpg'), cover);
  fs.writeFileSync(path.join(tmp, `${String(ts.length).padStart(3, '0')}.png`), await shoot(coverAt, 'png'));
  const n = ts.length + 1, cols = Math.min(n, 4), rows = Math.ceil(n / cols);
  const { spawnSync } = await import('node:child_process');
  const lst = path.join(tmp, 'list.txt');
  fs.writeFileSync(lst, fs.readdirSync(tmp).filter((f) => /^\d{3}\.(png|jpg)$/.test(f)).sort().map((f) => `file '${f}'`).join('\n'));
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst,
    '-vf', `scale=360:640,setsar=1,tile=${cols}x${rows}:color=0x202020`, '-frames:v', '1', path.join(dir, 'sheet.png')], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (r.status) process.exit(1);
  console.log(`sheet: ${path.join(dir, 'sheet.png')}  (${ts.length} frames: ${ts.map((t) => t.toFixed(1)).join(', ')} s + cover at ${coverAt}s; ${total.toFixed(1)} s total). Also wrote thumbnail.jpg`);
} else if (stills) {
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
  const code = await new Promise((r) => proc.on('close', r));
  const { spawnSync } = await import('node:child_process');
  const dur = parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', outFile]).stdout?.toString() || '0');
  if (code !== 0 || !(dur >= seconds - 0.5)) { console.error(`RENDER INCOMPLETE: ${dur.toFixed(2)} s of ${seconds} s (ffmpeg exit ${code}). Render again.`); process.exit(1); }
  console.log('done:', outFile, `(${dur.toFixed(2)} s)`);
}
await browser.close();
server.close();
