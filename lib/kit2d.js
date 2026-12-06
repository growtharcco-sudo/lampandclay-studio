// Lamp & Clay Reel kit, 2D edition: the same briefs, timings, captions and pills as lib/kit.js, drawn as flat
// illustration (soft gradients, rim light, film grain) on a 2D canvas instead of 3D clay.
// Kinds: night_room, phone_screen, verse_card, end_card. Page contract: window.sceneReady + window.renderAt(t).
import * as C from '/lib/clay3d.js';
const { clamp, lerp, ramp, smooth, backOut } = C;
const W = 1080, H = 1920, TAU = Math.PI * 2;
let ctx;

// ---------------------------------------------------------------- drawing helpers
const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const ell = (x, y, rx, ry, rot = 0) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); };
const lin = (x0, y0, x1, y1, st) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rad = (x, y, r0, r1, st) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const fill = (style) => { ctx.fillStyle = style; ctx.fill(); };
function glowAt(x, y, r, rgb, a, op = 'lighter') {
  if (a <= 0.001) return;
  ctx.save(); ctx.globalCompositeOperation = op; ctx.globalAlpha = clamp(a);
  ctx.fillStyle = rad(x, y, 0, r, [[0, `rgba(${rgb},1)`], [0.35, `rgba(${rgb},0.45)`], [1, `rgba(${rgb},0)`]]);
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
function camera(z, fx, fy) { ctx.setTransform(z, 0, 0, z, W / 2 - z * fx, H / 2 - z * fy); }
let grain;
function makeGrain() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = C.rng(7);
  const im = g.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 120; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
function finish(vig = 0.5) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = rad(540, 900, 420, 1350, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${vig})`]]); ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.07;
  ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
}
function flame(x, y, s, t, seed = 0) {
  const f = 1 + 0.08 * Math.sin(t * 13 + seed) + 0.05 * Math.sin(t * 23.7 + seed * 2);
  const sway = 3 * Math.sin(t * 7.3 + seed);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s * f);
  const drop = (w, h, col) => { ctx.beginPath(); ctx.moveTo(sway, -h); ctx.bezierCurveTo(w * 0.9 + sway * 0.5, -h * 0.45, w, 0, 0, 0); ctx.bezierCurveTo(-w, 0, -w * 0.9 + sway * 0.5, -h * 0.45, sway, -h); fill(col); };
  drop(16, 52, '#ff9a3c'); ctx.translate(0, -2); drop(9, 30, '#ffe6a0');
  ctx.restore(); return f;
}

// ---------------------------------------------------------------- characters
// Mateo (cast): Brazilian teen, short dark hair with a fringe, navy hoodie. Local origin = base of the neck.
function drawMateo(o) {
  const { worry = 0, calm = 0, blink = 1, phone = 0, t = 0 } = o;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s);
  const br = 1 + 0.008 * Math.sin(t * 1.7);
  // hood (behind), torso
  ell(0, 18, 165, 70); fill('#22345a');
  ctx.save(); ctx.scale(1, br);
  ctx.beginPath(); ctx.moveTo(-150, 30); ctx.bezierCurveTo(-218, 40, -238, 110, -240, 210); ctx.lineTo(-250, 470); ctx.lineTo(250, 470); ctx.lineTo(240, 210); ctx.bezierCurveTo(238, 110, 218, 40, 150, 30); ctx.closePath();
  fill(lin(-200, 0, 200, 400, [[0, '#45619a'], [0.55, '#33497c'], [1, '#243659']]));
  ctx.restore();
  rr(-40, -60, 80, 95, 30); fill('#8f5430');                 // neck (in shadow under the chin)
  ctx.lineCap = 'round'; ctx.strokeStyle = '#2b406e'; ctx.lineWidth = 38;
  ctx.beginPath(); ctx.moveTo(-112, 22); ctx.quadraticCurveTo(0, 118, 112, 22); ctx.stroke(); // hood collar
  ctx.strokeStyle = '#e9e3d8'; ctx.lineWidth = 7;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 30, 82); ctx.lineTo(sx * 35, 175); ctx.stroke(); rr(sx * 35 - 6, 172, 12, 20, 4); fill('#c9c2b4'); }
  // head
  ctx.save(); ctx.translate(0, -190); ctx.rotate(o.tilt || 0); ctx.translate(0, o.nod || 0);
  for (const sx of [-1, 1]) { ell(sx * 121, 12, 25, 33); fill('#b2713f'); ell(sx * 121, 12, 12, 18); fill('#94562c'); }
  ell(0, 0, 123, 143); fill(lin(-110, -130, 110, 140, [[0, '#dba071'], [1, '#b77548']]));
  ctx.save(); ell(0, 0, 123, 143); ctx.clip(); ctx.fillStyle = rad(-50, -50, 60, 230, [[0, 'rgba(110,45,15,0)'], [1, 'rgba(110,45,15,0.22)']]); ctx.fillRect(-130, -150, 260, 300); ctx.restore();
  // hair
  ctx.beginPath(); ctx.moveTo(-130, 14); ctx.bezierCurveTo(-155, -112, -72, -178, 5, -174); ctx.bezierCurveTo(98, -172, 154, -106, 130, 14);
  ctx.bezierCurveTo(122, -40, 108, -70, 74, -84); ctx.bezierCurveTo(46, -64, 2, -74, -30, -92); ctx.bezierCurveTo(-62, -72, -102, -52, -130, 14); ctx.closePath();
  fill(lin(0, -175, 0, 0, [[0, '#2c201b'], [1, '#17100d']]));
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-60, -140); ctx.quadraticCurveTo(0, -160, 60, -142); ctx.stroke();
  // brows (inner ends lift when worried)
  for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * 50, -36 - 4 * worry); ctx.rotate(sx * (0.26 * worry - 0.06 * calm)); rr(-31, -7, 62, 14, 7); fill('#1d1410'); ctx.restore(); }
  // eyes
  const op = clamp(blink), ly = lerp(9, -5, calm), lx = 0;
  for (const sx of [-1, 1]) {
    const ex = sx * 48, ey = 14;
    if (op < 0.18) { ctx.strokeStyle = '#2a1a12'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ex - 22, ey + 2); ctx.quadraticCurveTo(ex, ey + 10, ex + 22, ey + 2); ctx.stroke(); continue; }
    ell(ex, ey, 25, 29 * op); fill('#fbf7f2');
    ctx.save(); ell(ex, ey, 25, 29 * op); ctx.clip();
    ell(ex + lx, ey + ly, 16, 18); fill('#3a2416'); ell(ex + lx, ey + ly, 9, 10); fill('#140c08');
    ell(ex + lx + 6, ey + ly - 7, 5, 5); fill('#ffffff');
    ctx.restore();
  }
  ctx.strokeStyle = '#94562c'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-4, 48); ctx.quadraticCurveTo(4, 66, 14, 58); ctx.stroke(); // nose
  const mw = lerp(20, 34, calm), my = lerp(94, 90, calm), mc = lerp(86, 118, calm);
  ctx.strokeStyle = '#6b2b20'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-mw, my); ctx.quadraticCurveTo(0, mc, mw, my); ctx.stroke(); // mouth
  for (const sx of [-1, 1]) { ell(sx * 80, 62, 26, 15); fill(`rgba(230,110,95,${0.28 * calm})`); }
  ctx.restore();
  // arms + phone (phone 1 = held up, lit; 0 = lowered into the lap, behind the duvet)
  const hy = lerp(420, 180, phone);
  ctx.strokeStyle = '#34497a'; ctx.lineWidth = 84; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 200, 90); ctx.quadraticCurveTo(sx * 225, hy + 80, sx * 80, hy + 30); ctx.stroke(); }
  if (phone > 0.02) { rr(-64, hy - 115, 128, 205, 22); fill('#222327'); ell(-38, hy - 92, 8, 8); fill('#3b3d44'); }
  for (const sx of [-1, 1]) { ell(sx * 62, hy + 28, 36, 30); fill('#c4824f'); }
  ctx.restore();
}

// Lumi (cast mascot): curly hair, big eyes, teal sweater, yellow scarf, lantern. Origin = feet centre.
function drawLumi(o) {
  const { t = 0, wave = 0, blink = 1, mouth = 0 } = o;
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s, o.s);
  ell(0, 6, 190, 30); fill('rgba(120,70,20,0.22)');                       // shadow
  for (const sx of [-1, 1]) { rr(sx * 55 - 32, -250, 64, 240, 26); fill('#3b2c3f'); ell(sx * 60, -12, 52, 26); fill('#6a3b22'); } // legs + shoes
  ctx.beginPath(); ctx.moveTo(-120, -600); ctx.bezierCurveTo(-170, -590, -185, -520, -180, -430); ctx.lineTo(-170, -230); ctx.quadraticCurveTo(0, -200, 170, -230);
  ctx.lineTo(180, -430); ctx.bezierCurveTo(185, -520, 170, -590, 120, -600); ctx.closePath();
  fill(lin(-150, -600, 150, -220, [[0, '#2aa492'], [1, '#17705f']]));                       // sweater
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 6; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-150, -300 + i * 22); ctx.quadraticCurveTo(0, -280 + i * 22, 150, -300 + i * 22); ctx.stroke(); }
  // left arm down holding the lantern
  ctx.strokeStyle = '#146556'; ctx.lineWidth = 62; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-160, -540); ctx.quadraticCurveTo(-215, -420, -200, -330); ctx.stroke();
  ell(-200, -320, 34, 32); fill('#7a4a2e');
  lantern(-200, -300, t);
  // right arm: waves at wave_at
  const a = lerp(0.15, -2.35, wave) + wave * 0.25 * Math.sin(t * 9);
  ctx.save(); ctx.translate(160, -540); ctx.rotate(a);
  ctx.strokeStyle = '#146556'; ctx.lineWidth = 62; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(18, 190); ctx.stroke();
  ell(20, 215, 34, 32); fill('#7a4a2e'); ctx.restore();
  // scarf
  ell(0, -600, 120, 40); fill('#f2b33d'); rr(40, -610, 52, 170, 22); fill('#e5a22e');
  // head
  ctx.save(); ctx.translate(0, -770); ctx.rotate(0.03 * Math.sin(t * 1.3));
  const r = C.rng(3);
  for (let i = 0; i < 34; i++) { const an = -Math.PI * (0.02 + 0.96 * r()), d = 150 + r() * 30; ell(Math.cos(an) * d, Math.sin(an) * d * 0.95 + 10, 42 + r() * 12, 42 + r() * 12); fill(i % 3 ? '#1d1411' : '#2a1d18'); }
  for (const sx of [-1, 1]) { ell(sx * 142, 30, 24, 30); fill('#6e4128'); }
  ell(0, 20, 148, 150); fill(lin(-120, -120, 120, 160, [[0, '#8a5634'], [1, '#6a3d22']]));
  for (let i = 0; i < 9; i++) { ell(-120 + i * 30, -105 + 12 * Math.sin(i * 1.7), 36, 30); fill('#1d1411'); } // curls over the forehead
  for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * 56, -30); ctx.rotate(sx * -0.1); rr(-26, -6, 52, 12, 6); fill('#1d1411'); ctx.restore(); }
  const op = clamp(blink);
  for (const sx of [-1, 1]) {
    const ex = sx * 56, ey = 22;
    if (op < 0.18) { ctx.strokeStyle = '#1d1411'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex - 26, ey); ctx.quadraticCurveTo(ex, ey + 12, ex + 26, ey); ctx.stroke(); continue; }
    ell(ex, ey, 32, 38 * op); fill('#fdfaf5');
    ctx.save(); ell(ex, ey, 32, 38 * op); ctx.clip();
    ell(ex, ey + 4, 22, 25); fill('#3a2014'); ell(ex, ey + 4, 12, 14); fill('#120a06');
    ell(ex + 8, ey - 6, 7, 7); fill('#fff'); ell(ex - 8, ey + 12, 3.5, 3.5); fill('#fff'); ctx.restore();
  }
  for (const sx of [-1, 1]) { ell(sx * 92, 82, 30, 18); fill('rgba(232,110,100,0.45)'); }
  ell(0, 70, 15, 11); fill('#5a321c');
  ctx.beginPath(); ctx.moveTo(-34, 102); ctx.quadraticCurveTo(0, 136 + 18 * mouth, 34, 102); ctx.closePath(); fill('#5e2018');
  ctx.restore();
  ctx.restore();
}
function lantern(x, y, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = '#6b4a22'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 18, 26, Math.PI, 0); ctx.stroke();
  rr(-58, 40, 116, 22, 8); fill('#b8893a');
  rr(-48, 60, 96, 120, 14); fill('rgba(255,226,160,0.85)');
  const f = flame(0, 150, 0.9, t, 1.3);
  ctx.strokeStyle = '#8a6228'; ctx.lineWidth = 8; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 48, 60); ctx.lineTo(sx * 48, 180); ctx.stroke(); }
  rr(-62, 176, 124, 24, 8); fill('#b8893a');
  ctx.restore();
  glowAt(x, y + 120, 300, '255,190,100', 0.55 * f);
}

// ---------------------------------------------------------------- night bedroom
function stickyNotes() {
  const N = [[790, 640, -0.08, '#d9c45a'], [905, 670, 0.06, '#d98aa6'], [830, 770, 0.1, '#8ccaa8'], [940, 800, -0.05, '#d9c45a']];
  for (const [x, y, a, c] of N) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); rr(-50, -50, 100, 100, 6); fill(c);
    ctx.strokeStyle = 'rgba(40,30,60,0.45)'; ctx.lineWidth = 5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-32, -18 + i * 20); ctx.lineTo(28 - i * 10, -18 + i * 20); ctx.stroke(); }
    ell(0, -42, 7, 7); fill('#b8463a'); ctx.restore();
  }
}
function windowNight(x, y, w, h, t, calm) {
  ctx.save(); rr(x, y, w, h, 14); ctx.clip();
  ctx.fillStyle = lin(0, y, 0, y + h, [[0, '#26387e'], [1, '#121a48']]); ctx.fillRect(x, y, w, h);
  const r = C.rng(11);
  for (let i = 0; i < 26; i++) { const sx = x + r() * w, sy = y + r() * h, tw = 0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i); ell(sx, sy, 2.5, 2.5); fill(`rgba(255,250,230,${(0.35 + 0.6 * tw) * (1 - calm)})`); }
  ctx.globalAlpha = 1 - calm; ell(x + w * 0.7, y + h * 0.27, 36, 36); fill('#fff3d4'); ell(x + w * 0.7 + 15, y + h * 0.27 - 9, 31, 31); fill('#22337a'); ctx.globalAlpha = 1;
  ctx.globalAlpha = calm; ctx.fillStyle = lin(0, y, 0, y + h, [[0, '#ffd890'], [0.55, '#f7a560'], [1, '#d0705a']]); ctx.fillRect(x, y, w, h);
  ell(x + w * 0.5, y + h, 90, 90); fill('#fff2c8'); ctx.globalAlpha = 1;
  ctx.restore();
  ctx.strokeStyle = '#e8ddcb'; ctx.lineWidth = 22; rr(x, y, w, h, 14); ctx.stroke();
  ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  rr(x - 34, y + h + 6, w + 68, 30, 10); fill('#d6c8b0');
  rr(x - 110, y - 70, w + 220, 16, 8); fill('#c9a46a');
  for (const [cx, d] of [[x - 50, -1], [x + w + 50, 1]]) {
    ctx.beginPath(); ctx.moveTo(cx - 60, y - 62); ctx.lineTo(cx + 60, y - 62); ctx.quadraticCurveTo(cx + 10 * d + 30, y + h * 0.5, cx + 40 * d + 20, y + h + 90);
    ctx.lineTo(cx + 40 * d - 70, y + h + 96); ctx.quadraticCurveTo(cx - 30, y + h * 0.5, cx - 60, y - 62); ctx.closePath();
    fill(lin(cx - 60, 0, cx + 60, 0, [[0, '#4d3470'], [0.5, '#6a4a92'], [1, '#4d3470']]));
  }
}
function bedroomBack(t, calm, clock, dawn = calm, lamp = null) {
  ctx.fillStyle = lin(0, 0, 0, 1320, [[0, '#161b48'], [1, '#2b2763']]); ctx.fillRect(-200, -200, W + 400, 1520);
  ctx.fillStyle = lin(0, 1300, 0, H, [[0, '#2b2142'], [1, '#160f28']]); ctx.fillRect(-200, 1300, W + 400, H);
  ctx.fillStyle = '#1c1840'; ctx.fillRect(-200, 1292, W + 400, 18);
  windowNight(110, 330, 330, 420, t, dawn);
  stickyNotes();
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
  rr(200, 760, 680, 560, 64); fill(lin(0, 760, 0, 1300, [[0, '#7c5038'], [1, '#573423']])); ctx.restore();
  rr(240, 800, 600, 460, 44); fill('rgba(0,0,0,0.13)');
  rr(270, 975, 540, 175, 85); fill(lin(0, 975, 0, 1150, [[0, '#ece7f2'], [1, '#aea8c4']]));
  // bedside table + clock (inside the frame)
  rr(860, 1150, 160, 320, 18); fill(lin(0, 1150, 0, 1470, [[0, '#6a4532'], [1, '#4a2e20']])); rr(850, 1140, 180, 26, 10); fill('#7d5440');
  if (lamp != null) { // bedside lamp standing behind the clock; the shade lights up with `lamp` (0..1)
    rr(939, 985, 12, 100, 6); fill('#3b2b22');
    const shade = () => { ctx.beginPath(); ctx.moveTo(918, 925); ctx.lineTo(972, 925); ctx.lineTo(995, 1000); ctx.lineTo(895, 1000); ctx.closePath(); };
    shade(); fill('#8c6c52');
    ctx.globalAlpha = lamp; shade(); fill(lin(0, 925, 0, 1000, [[0, '#ffeec4'], [1, '#ffc477']])); ctx.globalAlpha = 1;
    rr(895, 994, 100, 8, 4); fill('#6a4c38');
  }
  rr(870, 1068, 140, 74, 14); fill('#141218');
  ctx.font = 'bold 44px "Arial Rounded MT Bold", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff7a48'; ctx.fillText(dawn > 0.5 ? '6:40' : clock, 940, 1122); // morning by the dawn beat (not with lamp: true)
  glowAt(940, 1105, 120, '255,110,60', 0.35 * (1 - calm));
}
function duvet() {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = -6;
  ctx.beginPath(); ctx.moveTo(140, 1200); ctx.bezierCurveTo(300, 1165, 420, 1190, 540, 1175); ctx.bezierCurveTo(680, 1160, 800, 1185, 940, 1200);
  ctx.lineTo(985, 1640); ctx.lineTo(95, 1640); ctx.closePath(); fill(lin(0, 1170, 0, 1640, [[0, '#a03e55'], [1, '#5f2132']])); ctx.restore();
  ctx.strokeStyle = 'rgba(255,190,200,0.16)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (const [a, b, c] of [[250, 1280, 520], [420, 1380, 760], [600, 1300, 860], [200, 1480, 430]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2, b + 40, c, b + 10); ctx.stroke(); }
  rr(110, 1600, 860, 130, 34); fill('#563322'); rr(110, 1600, 860, 22, 11); fill('#6e4430');
}
function night_room(f) {
  const close = f.shot === 'close';
  return {
    captionTop: f.captionTop ?? (close ? 1560 : 1290),
    draw(t, k) {
      const calm = f.calm_at != null ? ramp(t, k.at(f.calm_at) - 0.3, k.at(f.calm_at) + 1.2) : 0;
      const u = smooth(clamp((t - k.start) / Math.max(0.1, k.end - k.start)));
      if (close) camera(lerp(1.72, 1.82, u), 540, 905); else camera(lerp(1.08, 1.12, u), 540, 1030);
      const dawn = f.lamp ? 0 : calm; // lamp: true = warm lamp light at night instead of sunrise
      bedroomBack(t, calm, f.clock || '1:00', dawn, f.lamp ? calm : null);
      if (f.lamp) { glowAt(945, 965, 760, '255,175,95', 0.55 * calm); glowAt(945, 965, 170, '255,225,160', 0.45 * calm); }
      glowAt(275, 560, 650, dawn > 0 ? '255,185,110' : '120,150,255', 0.10 + 0.28 * dawn);
      const phone = 1 - calm;
      drawMateo({ x: 540, y: 1000, s: 0.78, t, worry: 1 - calm, calm, phone, blink: C.blink(t, 6, 3.6), tilt: lerp(0, -0.06, calm) + 0.02 * Math.sin(t * 0.7), nod: lerp(10, -4, calm) });
      glowAt(540, 1090, 300, '150,190,255', 0.28 * phone);
      duvet();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.3 * (1 - calm); ctx.fillStyle = '#5a64b0'; ctx.fillRect(0, 0, W, H); ctx.restore();
      if (close) camera(lerp(1.72, 1.82, u), 540, 905); else camera(lerp(1.08, 1.12, u), 540, 1030);
      glowAt(540, 1070, 260, '170,205,255', 0.16 * phone);
      glowAt(f.lamp ? 945 : 300, f.lamp ? 965 : 600, 1000, '255,180,100', 0.22 * calm);
      finish(0.45 - 0.1 * calm);
    },
  };
}

// ---------------------------------------------------------------- phone close-up
function phone_screen(f) {
  return {
    captionTop: f.captionTop ?? 1560,
    draw(t, k) {
      const u = smooth(clamp((t - k.start) / Math.max(0.1, k.end - k.start)));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = f.bg === 'table' ? lin(0, 0, 1080, 1920, [[0, '#8a5a3a'], [1, '#4a2e1e']]) : f.bg === 'street' ? lin(0, 0, 1080, 1920, [[0, '#8a93a6'], [1, '#4c5466']]) : lin(0, 0, 1080, 1920, [[0, '#6e2438'], [1, '#3a1220']]); ctx.fillRect(0, 0, W, H); // bg: duvet (default) | street
      ctx.strokeStyle = 'rgba(255,170,190,0.10)'; ctx.lineWidth = 60; ctx.lineCap = 'round';
      for (const [a, b] of [[-100, 300], [-80, 1300], [600, 1700]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.bezierCurveTo(a + 400, b - 200, a + 700, b + 300, a + 1300, b + 100); ctx.stroke(); }
      camera(lerp(1.0, 1.05, u), 540, 960);
      ctx.save(); ctx.translate(540, 975); ctx.rotate(-0.05);
      // sleeves + hands behind the phone
      ctx.strokeStyle = '#34497a'; ctx.lineWidth = 150; ctx.beginPath(); ctx.moveTo(-520, 1100); ctx.quadraticCurveTo(-400, 600, -296, 300); ctx.moveTo(520, 1100); ctx.quadraticCurveTo(400, 560, 300, 190); ctx.stroke();
      ctx.strokeStyle = '#2a3c66'; ctx.lineWidth = 40; ctx.beginPath(); ctx.moveTo(-340, 330); ctx.lineTo(-250, 318); ctx.moveTo(255, 222); ctx.lineTo(345, 214); ctx.stroke(); // cuffs
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 25; rr(-290, -580, 580, 1160, 74); fill('#16171b'); ctx.restore();
      ctx.save(); rr(-268, -558, 536, 1116, 58); ctx.clip();
      ctx.fillStyle = lin(0, -560, 0, 560, [[0, '#2c2b5a'], [1, '#5d3b6c']]); ctx.fillRect(-270, -560, 540, 1120);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '190px "Arial Rounded MT Bold", sans-serif'; ctx.fillText(f.clock || '1:00', 0, -300);
      (f.notes || []).forEach(([who, txt], i) => {
        const a = ramp(t, k.start + 0.35 + i * 0.7, k.start + 0.75 + i * 0.7); if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = a; ctx.translate(0, -170 + i * 190 + (1 - a) * 40);
        rr(-240, 0, 480, 160, 32); fill('rgba(255,255,255,0.93)');
        ell(-182, 80, 34, 34); fill(i ? '#5cc48a' : '#6a7cf0');
        ctx.textAlign = 'left'; ctx.fillStyle = '#2e1f40'; ctx.font = '38px "Arial Rounded MT Bold", sans-serif'; ctx.fillText(who, -130, 66);
        ctx.fillStyle = '#55556a'; ctx.font = '32px "Arial Rounded MT Bold", sans-serif'; ctx.fillText(txt, -130, 116); ctx.restore();
      });
      ctx.restore();
      rr(-60, -540, 120, 30, 15); fill('#0c0c0e');
      for (const [x, y, rx, ry] of [[-292, 260, 52, 95], [296, 140, 52, 95]]) { ell(x, y, rx, ry); fill('#c4824f'); }
      ctx.restore();
      glowAt(540, 900, 760, '140,150,255', 0.22);
      finish(0.5);
    },
  };
}

// ---------------------------------------------------------------- verse on a clay tablet, lit by a clay oil lamp
function verse_card(f) {
  const dom = document.createElement('div'); dom.className = 'verse tablet';
  dom.innerHTML = `<div class="vt">${f.text}</div><div class="vr">${f.ref}</div>`; document.getElementById('overlay').appendChild(dom);
  const r = C.rng(9); const dust = Array.from({ length: 34 }, () => [r() * W, r() * H, 2 + r() * 3, 20 + r() * 40, r() * 6]);
  return {
    captionTop: 1500, hideCaption: true, dom,
    draw(t, k) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = rad(540, 820, 60, 1250, [[0, '#4a2c16'], [1, '#0d0604']]); ctx.fillRect(0, 0, W, H);
      for (const [x, y, s, v, p] of dust) { const yy = ((y - t * v) % H + H) % H; ell(x + 10 * Math.sin(t * 0.5 + p), yy, s, s); fill(`rgba(255,210,140,${0.25 + 0.25 * Math.sin(t + p)})`); }
      const u = smooth(clamp((t - k.start) / Math.max(0.1, k.end - k.start)));
      camera(lerp(1.0, 1.03, u), 540, 900);
      rr(-40, 1290, 1160, 90, 24); fill(lin(0, 1290, 0, 1380, [[0, '#6a4430'], [1, '#3a2214']]));
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 70; ctx.shadowOffsetY = 30;
      rr(140, 350, 800, 950, 60); fill(lin(140, 350, 940, 1300, [[0, '#e2b088'], [1, '#c08258']])); ctx.restore();
      ctx.save(); rr(140, 350, 800, 950, 60); ctx.clip();
      ctx.strokeStyle = 'rgba(120,60,30,0.10)'; ctx.lineWidth = 5; const q = C.rng(5);
      for (let i = 0; i < 22; i++) { const x = 160 + q() * 760, y = 370 + q() * 910; ctx.beginPath(); ctx.arc(x, y, 18 + q() * 40, q() * 6, q() * 6 + 1.4); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255,232,200,0.45)'; ctx.lineWidth = 10; rr(150, 360, 780, 930, 54); ctx.stroke();
      ctx.restore();
      // oil lamp
      ctx.save(); ctx.translate(790, 1275);
      ell(0, 18, 120, 18); fill('rgba(0,0,0,0.35)');
      ctx.beginPath(); ctx.moveTo(-95, -20); ctx.quadraticCurveTo(-150, -34, -168, -46); ctx.quadraticCurveTo(-150, -10, -80, 10); ctx.closePath(); fill('#a8582f');
      ell(0, -10, 100, 38); fill(lin(0, -48, 0, 28, [[0, '#d07a44'], [1, '#8e4824']]));
      ell(0, -36, 36, 10); fill('#5a2a14');
      ctx.strokeStyle = '#a8582f'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(108, -14, 24, -1.6, 1.6); ctx.stroke();
      const fl = flame(-168, -46, 1.1, t, 2.3); ctx.restore();
      glowAt(622, 1200, 420, '255,170,80', 0.55 * fl);
      glowAt(600, 1100, 900, '255,170,90', 0.16 * fl);
      finish(0.5);
    },
  };
}

// ---------------------------------------------------------------- end card
function end_card(f) {
  return {
    captionTop: 1120, ctaTop: 1500, logo: true,
    draw(t, k) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = lin(0, 0, 0, H, [[0, '#fbf2e2'], [0.6, '#f6dcae'], [1, '#e9b874']]); ctx.fillRect(0, 0, W, H);
      glowAt(540, 1100, 800, '255,214,150', 0.5, 'source-over');
      ell(540, 1450, 620, 110); fill('rgba(214,150,80,0.45)');
      const wave = f.wave_at != null ? ramp(t, k.at(f.wave_at) - 0.2, k.at(f.wave_at) + 0.3) : 0;
      drawLumi({ x: 540, y: 1450, s: 0.92, t, wave, blink: C.blink(t, 2, 3.1), mouth: k.lumiMouth(t) });
      finish(0.25);
    },
  };
}

// ---------------------------------------------------------------- bus stop, early morning (first day at a job)
// shot: wide | close. calm_at (ref): the sun comes up warm, he lowers the phone and smiles; a bus pulls in.
function cityBack(t, calm, busX) {
  ctx.fillStyle = lin(0, 0, 0, 1150, [[0, calm > 0 ? `rgb(${lerp(150, 255, calm) | 0},${lerp(180, 214, calm) | 0},${lerp(220, 170, calm) | 0})` : '#96b4dc'], [1, '#f3d2b4']]);
  ctx.fillRect(-200, -200, W + 400, 1360);
  const sy = lerp(1000, 760, calm); ell(860, sy, 70, 70); fill('#fff1c8'); glowAt(860, sy, 420, '255,205,130', 0.35 + 0.35 * calm);
  const r = C.rng(21);
  for (const [y0, col] of [[760, '#a7b3cf'], [880, '#8996b6']]) {
    let x = -160;
    while (x < W + 160) {
      const w = 110 + r() * 120, h = 180 + r() * 260; rr(x, y0 + 300 - h, w, h + 200, 10); fill(col);
      ctx.fillStyle = 'rgba(255,240,200,0.35)';
      for (let wy = y0 + 330 - h; wy < y0 + 420; wy += 46) for (let wx = x + 18; wx < x + w - 24; wx += 36) if (r() > 0.45) ctx.fillRect(wx, wy, 16, 22);
      x += w + 14;
    }
  }
  ctx.fillStyle = '#6f7688'; ctx.fillRect(-200, 1150, W + 400, 200);
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let x = -120; x < W + 160; x += 140) ctx.fillRect(x, 1244, 80, 12);
  ctx.fillStyle = '#cfc6b8'; ctx.fillRect(-200, 1340, W + 400, 700);
  // tree
  rr(80, 820, 40, 420, 16); fill('#6b4a34');
  for (const [x, y, rr_] of [[100, 760, 120], [30, 840, 90], [175, 845, 95], [100, 880, 100]]) { ell(x, y, rr_, rr_ * 0.9); fill(calm > 0.5 ? '#5f9a5a' : '#4f7f58'); }
  // bus (arrives during the calm beat)
  if (busX > -1000) {
    ctx.save(); ctx.translate(busX, 1000);
    rr(0, 0, 760, 250, 40); fill('#f2b33d'); rr(0, 170, 760, 40, 0); fill('#d9962a');
    for (let i = 0; i < 5; i++) { rr(40 + i * 140, 36, 110, 90, 14); fill('#bfe0f0'); }
    ell(140, 252, 46, 46); fill('#2a2a30'); ell(620, 252, 46, 46); fill('#2a2a30'); ell(140, 252, 18, 18); fill('#9aa0aa'); ell(620, 252, 18, 18); fill('#9aa0aa');
    ctx.restore();
  }
  // bus stop sign
  rr(905, 700, 18, 660, 9); fill('#5b6070');
  ell(914, 680, 66, 66); fill('#2e7d6b'); ell(914, 680, 54, 54); fill('#fbf6ec');
  rr(884, 650, 60, 46, 10); fill('#2e7d6b'); ell(896, 702, 8, 8); fill('#2e7d6b'); ell(932, 702, 8, 8); fill('#2e7d6b');
}
function frontWall() {
  const T = 1490;
  rr(-40, T + 14, 1160, 600, 0); fill(lin(0, T, 0, 1950, [[0, '#b86a4e'], [1, '#8a4a36']]));
  ctx.strokeStyle = 'rgba(70,30,20,0.35)'; ctx.lineWidth = 5;
  for (let y = T + 84, row = 0; y < 1990; y += 70, row++) { ctx.beginPath(); ctx.moveTo(-40, y); ctx.lineTo(W + 40, y); ctx.stroke(); for (let x = (row % 2) * 80; x < W; x += 160) { ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.lineTo(x, y); ctx.stroke(); } }
  rr(-40, T, 1160, 44, 14); fill('#ddd5c9');
  for (const [x, c] of [[30, '#5f9a5a'], [110, '#4f8a52'], [980, '#5f9a5a'], [1060, '#4f8a52']]) { ell(x, T - 16, 70, 60); fill(c); }
}
function bus_stop(f) {
  const close = f.shot === 'close';
  return {
    captionTop: f.captionTop ?? 1470, // 2-line captions still end above the app's bottom strip
    draw(t, k) {
      const c0 = f.calm_at != null ? k.at(f.calm_at) : 1e9;
      const calm = f.calm_at != null ? ramp(t, c0 - 0.3, c0 + 1.2) : 0;
      const busX = f.calm_at != null ? lerp(-1100, -60, smooth(clamp((t - c0 - 3) / 3))) : -2000;
      const u = smooth(clamp((t - k.start) / Math.max(0.1, k.end - k.start)));
      if (close) camera(lerp(1.62, 1.72, u), 540, 1030); else camera(lerp(1.02, 1.06, u), 540, 990);
      cityBack(t, calm, busX);
      drawMateo({ x: 540, y: 1160, s: 0.95, t, worry: 1 - calm, calm, phone: 1 - calm, blink: C.blink(t, 4, 3.3), tilt: lerp(0, -0.06, calm) + 0.02 * Math.sin(t * 0.8), nod: lerp(10, -4, calm) });
      frontWall();
      glowAt(860, 900, 900, '255,190,120', 0.12 + 0.2 * calm);
      finish(0.35);
    },
  };
}

// ---------------------------------------------------------------- small flat at night, far from home (December)
// shot: wide | close. Mateo at a small table, phone in hand; snow and city lights outside; fairy lights on the wall.
// calm_at (ref): the warm lamp comes up, he lowers the phone and smiles.
function flatBack(t, calm) {
  ctx.fillStyle = lin(0, 0, 0, 1400, [[0, '#2a2140'], [1, '#3d2c48']]); ctx.fillRect(-200, -200, W + 400, 1700);
  // window: night city + snow
  const x = 300, y = 300, w = 480, h = 560;
  ctx.save(); rr(x, y, w, h, 16); ctx.clip();
  ctx.fillStyle = lin(0, y, 0, y + h, [[0, '#1a2550'], [1, '#2c3566']]); ctx.fillRect(x, y, w, h);
  const r = C.rng(31);
  for (let i = 0; i < 9; i++) { const bx = x - 20 + i * 62, bh = 160 + r() * 240; rr(bx, y + h - bh, 56, bh + 20, 6); fill('#141b3a');
    for (let wy = y + h - bh + 16; wy < y + h - 10; wy += 34) for (let wx = bx + 8; wx < bx + 50; wx += 18) if (r() > 0.55) { ctx.fillStyle = 'rgba(255,214,140,0.8)'; ctx.fillRect(wx, wy, 8, 12); } }
  for (let i = 0; i < 60; i++) { const sx = x + ((r() * w + 12 * Math.sin(t * 0.8 + i)) % w), sy = y + ((r() * h + t * (30 + r() * 30)) % h); ell(sx, sy, 3 + r() * 2, 3 + r() * 2); fill('rgba(255,255,255,0.85)'); }
  ctx.restore();
  ctx.strokeStyle = '#e6dccb'; ctx.lineWidth = 20; rr(x, y, w, h, 16); ctx.stroke();
  ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  rr(x - 30, y + h + 6, w + 60, 26, 10); fill('#d6c8b0');
  // fairy lights along the top of the wall
  ctx.strokeStyle = '#3a2a30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, 180); ctx.quadraticCurveTo(270, 260, 540, 200); ctx.quadraticCurveTo(810, 140, 1100, 220); ctx.stroke();
  for (let i = 0; i <= 18; i++) { const u = i / 18, bx = -20 + u * 1120, by = u < 0.5 ? 180 + 60 * Math.sin(u * 2 * Math.PI) * 0.6 + 20 * u : 200 - 20 * Math.sin((u - 0.5) * 2 * Math.PI) + 40 * (u - 0.5);
    const c = ['255,200,120', '255,140,120', '160,220,170', '255,230,150'][i % 4], a = 0.6 + 0.4 * Math.sin(t * 2 + i);
    ell(bx, by + 10, 9, 12); fill(`rgba(${c},${0.9})`); glowAt(bx, by + 10, 40, c, 0.25 * a); }
  // shelf with a small plant and a framed family photo
  rr(800, 600, 220, 18, 6); fill('#7a5236');
  rr(830, 500, 80, 100, 8); fill('#e8dcc8'); rr(840, 510, 60, 80, 4); fill('#c98a5e'); ell(855, 545, 9, 9); fill('#6b4a34'); ell(885, 548, 10, 10); fill('#6b4a34');
  rr(940, 540, 50, 60, 10); fill('#b86a4e'); ell(965, 520, 34, 30); fill('#4f8a52');
}
function flatTable() {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = -6;
  rr(60, 1300, 960, 70, 24); fill(lin(0, 1300, 0, 1370, [[0, '#a8744e'], [1, '#7a5236']])); ctx.restore();
  rr(60, 1360, 960, 600, 0); fill('#5a3a26');
  ell(330, 1300, 120, 30); fill('#f2ece2'); ell(330, 1296, 80, 18); fill('#e2a35a');            // plate, food
  rr(700, 1225, 80, 84, 18); fill('#c9584a'); ctx.strokeStyle = '#c9584a'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(784, 1262, 20, -1.3, 1.3); ctx.stroke(); // mug
}
function small_flat(f) {
  const close = f.shot === 'close';
  return {
    captionTop: f.captionTop ?? 1470,
    draw(t, k) {
      const calm = f.calm_at != null ? ramp(t, k.at(f.calm_at) - 0.3, k.at(f.calm_at) + 1.2) : 0;
      const u = smooth(clamp((t - k.start) / Math.max(0.1, k.end - k.start)));
      if (close) camera(lerp(1.62, 1.72, u), 540, 1010); else camera(lerp(1.02, 1.06, u), 540, 960);
      flatBack(t, calm);
      glowAt(540, 1000, 700, '255,180,110', 0.08 + 0.3 * calm);
      const phone = 1 - calm;
      drawMateo({ x: 540, y: 1150, s: 1.0, t, worry: 0.75 * (1 - calm), calm, phone, blink: C.blink(t, 7, 3.5), tilt: lerp(0.03, -0.05, calm) + 0.02 * Math.sin(t * 0.6), nod: lerp(12, -4, calm) });
      glowAt(540, 1180, 300, '150,190,255', 0.25 * phone);
      flatTable();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.28 * (1 - calm); ctx.fillStyle = '#6a6ab0'; ctx.fillRect(0, 0, W, H); ctx.restore();
      if (close) camera(lerp(1.62, 1.72, u), 540, 1010); else camera(lerp(1.02, 1.06, u), 540, 960);
      glowAt(200, 900, 900, '255,180,100', 0.2 * calm);
      finish(0.45 - 0.1 * calm);
    },
  };
}

export const KINDS2D = { night_room, phone_screen, verse_card, end_card, bus_stop, small_flat };

// ---------------------------------------------------------------- the page (same timing rules as lib/kit.js)
export async function runKit2D() {
  let ready; window.sceneReady = new Promise((r) => (ready = r));
  const kit = await (await fetch('kit.json')).json();
  const timings = await (await fetch('timings.json')).json();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.insertBefore(cv, document.body.firstChild);
  ctx = cv.getContext('2d'); grain = makeGrain();
  const OV = C.setupOverlay(timings);
  const envL = timings.envelope_lumi || [0];
  const lumiMouth = (t) => envL[Math.min(envL.length - 1, Math.max(0, Math.floor(t * 30)))] || 0;
  const TOTAL = timings.duration, seg = (id) => OV.seg(id);
  const fadeEl = document.getElementById('fade'), logoEl = document.getElementById('logo'), capEl = document.querySelector('.caption');
  const endSc = kit.scenes.find((s) => s.kind === 'end_card');
  logoEl.querySelector('.sub').textContent = (endSc && endSc.f.sub) || '';
  const B = kit.scenes.map((s, i) => (i === 0 ? 0 : (seg(kit.scenes[i - 1].beats.at(-1)).end + seg(s.beats[0]).start) / 2));
  const E = kit.scenes.map((s, i) => (i + 1 < kit.scenes.length ? B[i + 1] : TOTAL));
  const scenes = kit.scenes.map((s, i) => {
    const at = (ref) => {
      if (typeof ref === 'number') return seg(s.beats[Math.min(ref, s.beats.length - 1)]).start;
      for (const id of s.beats) { const c = seg(id).chunks.find((x) => x.text.toLowerCase().includes(String(ref).toLowerCase())); if (c) return c.start; }
      throw new Error(`kit2d: "${ref}" is not spoken in scene ${i} (${s.kind})`);
    };
    const endOf = (ref) => (typeof ref === 'number' ? seg(s.beats[Math.min(ref, s.beats.length - 1)]).end + 0.3 : at(ref));
    if (!KINDS2D[s.kind]) throw new Error(`kit2d: no 2D version of "${s.kind}" yet`);
    const obj = KINDS2D[s.kind](s.f);
    const k = { start: B[i], end: E[i], at, lumiMouth };
    const pills = (s.f.pills || []).map((p) => {
      const el = C.pill(p.text, p.place === 'bottom' ? 'cta' : p.place === 'headline' ? 'headline' : ''); el.dataset.base = 'translateX(-50%)';
      if (p.place === 'bottom' && obj.ctaTop) el.style.top = obj.ctaTop + 'px';
      const a = i === 0 && p.from == null ? -1 : p.from == null ? B[i] + 0.1 : at(p.from) - 0.2;
      const b = p.to != null ? endOf(p.to) : E[i] - 0.15;
      return { el, a, b };
    });
    return { obj, k, pills };
  });
  window.sceneEnds = E.slice(); window.kitTotal = TOTAL; window.kitCoverAt = (kit.cover && kit.cover.t) ?? 1.4;
  window.renderAt = (t) => {
    let i = 0; for (let j = 1; j < B.length; j++) if (t >= B[j]) i = j;
    const sc = scenes[i];
    ctx.save(); sc.obj.draw(t, sc.k); ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    let fade = 0; for (let j = 1; j < B.length; j++) fade = Math.max(fade, 1 - Math.abs(t - B[j]) / 0.22);
    fadeEl.style.opacity = String(clamp(fade));
    const lg = sc.obj.logo ? ramp(t, B[i] + 0.2, B[i] + 0.8) : 0;
    logoEl.style.opacity = String(lg);
    logoEl.style.transform = `translateX(-50%) scale(${0.9 + 0.1 * backOut(clamp((t - B[i] - 0.2) / 0.5))})`;
    OV.update(t);
    capEl.style.top = sc.obj.captionTop + 'px';
    capEl.style.visibility = sc.obj.hideCaption ? 'hidden' : 'visible';
    scenes.forEach((s) => { if (s.obj.dom) C.show(s.obj.dom, t, s.k.start + 0.25, s.k.end - 0.1, 0.4); });
    scenes.forEach((s) => s.pills.forEach((p) => C.show(p.el, t, p.a, p.b)));
  };
  if (location.search.includes('thumb')) {
    document.getElementById('overlay').style.display = 'none';
    const [l1, l2] = (kit.cover && kit.cover.lines) || ['', ''];
    const th = document.createElement('div');
    th.innerHTML = `<div style="font-size:150px;color:#fff">${l1}</div><div style="font-size:150px;color:#f2b84b">${l2 || ''}</div>`;
    th.style.cssText = "position:absolute;top:1400px;left:490px;transform:translateX(-50%);text-align:center;line-height:1.02;white-space:nowrap;font-family:'Arial Rounded MT Bold';-webkit-text-stroke:22px #2e1c3d;paint-order:stroke fill;text-shadow:0 10px 24px rgba(0,0,0,.5)";
    document.body.appendChild(th);
  }
  window.renderAt(0.5);
  ready();
}
