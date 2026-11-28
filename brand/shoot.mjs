// Render brand art (logo / banner) from brand/brand.html to PNG.
// Usage (from the project root): node brand/shoot.mjs <mode> <w> <h> <out.png> [guide]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const [mode = 'logo', w = '1600', h = '1600', out = `brand/${mode}.png`, guide] = process.argv.slice(2);
const root = process.cwd();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
  defaultViewport: { width: +w, height: +h, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
const url = `http://127.0.0.1:${server.address().port}/brand/brand.html?mode=${mode}&w=${w}&h=${h}${guide ? '&guide=1' : ''}`;
await page.goto(url, { waitUntil: 'load' });
await page.waitForFunction('window.done === true', { timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: 'png' });
console.log('wrote', out);
await browser.close(); server.close();
