// Reusable claymation toolkit for Lamp & Clay videos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';

export { THREE, RoundedBoxGeometry };

// Load the channel font before any scene draws text (captions, pills, canvas textures), on Mac and in the cloud.
if (typeof document !== 'undefined' && !document.getElementById('lc-fonts')) {
  const l = document.createElement('link'); l.id = 'lc-fonts'; l.rel = 'stylesheet'; l.href = '/lib/fonts.css';
  document.head.appendChild(l);
  await new Promise((r) => { l.onload = r; l.onerror = r; });
  await document.fonts.load('80px "Arial Rounded MT Bold"');
}
export const W = 1080, H = 1920;

// ---------- deterministic helpers ----------
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const easeInOut = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const ramp = (t, a, b) => smooth((t - a) / (b - a));
export const backOut = (u) => { u = clamp(u); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };

// ---------- renderer ----------
export function createRenderer(canvasParent = document.body) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasParent.appendChild(renderer.domElement);
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.55, 0.92);
  const bokeh = new BokehPass(new THREE.Scene(), new THREE.PerspectiveCamera(), { focus: 3, aperture: 0.002, maxblur: 0.006 }); bokeh.enabled = false;
  composer.addPass(renderPass); composer.addPass(bokeh); composer.addPass(bloom); composer.addPass(new OutputPass());
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  window.rendererInfo = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';
  return {
    renderer, composer, bloom,
    render(scene, camera, opts = {}) {
      renderPass.scene = scene; renderPass.camera = camera;
      bloom.strength = opts.bloom ?? 0.35;
      bokeh.enabled = !!opts.dof; // soft 'real camera' depth of field: opts.dof = { target: Vector3, aperture, maxblur }
      if (opts.dof) { bokeh.scene = scene; bokeh.camera = camera; const u = bokeh.uniforms; u.focus.value = camera.position.distanceTo(opts.dof.target); u.aperture.value = opts.dof.aperture ?? 0.0025; u.maxblur.value = opts.dof.maxblur ?? 0.007; u.nearClip.value = camera.near; u.farClip.value = camera.far; u.aspect.value = camera.aspect; }
      renderer.toneMappingExposure = opts.exposure ?? 1.0;
      composer.render();
    },
  };
}

// ---------- clay materials ----------
let _fp = null;
export function fingerprintTexture() {
  if (_fp) return _fp;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); const r = rng(42);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { // soft lumps
    const x = r() * 512, y = r() * 512, rad = 6 + r() * 26, v = 110 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${v},${v},${v},0.25)`); gr.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 22; i++) { // thumb presses: concentric ridges
    const x = r() * 512, y = r() * 512, rx = 20 + r() * 26, ry = rx * (0.6 + r() * 0.3), rot = r() * Math.PI;
    g.save(); g.translate(x, y); g.rotate(rot);
    for (let k = 1; k < 9; k++) {
      g.beginPath(); g.ellipse(0, 0, rx * k / 8, ry * k / 8, 0, r() * 0.5, Math.PI * (1.4 + r() * 0.5));
      g.strokeStyle = `rgba(${k % 2 ? 100 : 156},${k % 2 ? 100 : 156},${k % 2 ? 100 : 156},0.35)`; g.lineWidth = 1.6; g.stroke();
    }
    g.restore();
  }
  for (let i = 0; i < 3000; i++) { const v = r() > 0.5 ? 170 : 90; g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  _fp = new THREE.CanvasTexture(c);
  _fp.wrapS = _fp.wrapT = THREE.RepeatWrapping; _fp.repeat.set(2, 2);
  return _fp;
}
const _mats = new Map();
export function clay(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (_mats.has(key) && !o.unique) return _mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.roughness ?? 0.78, metalness: 0,
    bumpMap: fingerprintTexture(), bumpScale: o.bump ?? 1.2,
    side: o.side ?? THREE.FrontSide, map: o.map ?? null,
    emissive: o.emissive ?? 0x000000, emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: o.transparent ?? false, opacity: o.opacity ?? 1,
  });
  _mats.set(key, m); return m;
}
// HDR glowing material (blooms). rgb may exceed 1.
export function glow(r, g, b) { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(r, g, b); return m; }

export function mesh(geo, mat, { pos, rot, scale, shadow = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale);
  m.castShadow = shadow; m.receiveShadow = shadow;
  return m;
}
export const sphere = (r = 1, seg = 32) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
export const rbox = (w, h, d, rad = 0.05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(rad, w / 2.01, h / 2.01, d / 2.01));
export const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 16);
export const lathe = (pts, seg = 40, phiStart = 0, phiLen = Math.PI * 2) =>
  new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, phiStart, phiLen);

export function gradientTexture(stops, w = 16, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function radialTexture(inner = 'rgba(255,240,200,1)', outer = 'rgba(255,200,120,0)', size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function halo(size, inner, outer, opacity = 1) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(inner, outer), transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false }));
  m.scale.set(size, size, 1); return m;
}
export function stars(count = 500, radius = 60, seed = 3, minY = 0.05) {
  const r = rng(seed); const pos = [];
  while (pos.length < count * 3) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2; const s = Math.sqrt(1 - u * u);
    const y = Math.abs(u); if (y < minY) continue;
    pos.push(s * Math.cos(th) * radius, y * radius, s * Math.sin(th) * radius);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xfff6e0, size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false });
  return new THREE.Points(g, m);
}

// ---------- flame ----------
export function flame(scale = 1) {
  const g = new THREE.Group();
  const outer = mesh(sphere(1, 20), glow(4.0, 2.0, 0.6), { scale: [0.035 * scale, 0.075 * scale, 0.035 * scale], shadow: false });
  const core = mesh(sphere(1, 16), glow(6, 5, 3), { scale: [0.016 * scale, 0.035 * scale, 0.016 * scale], pos: [0, -0.015 * scale, 0], shadow: false });
  outer.position.y = 0.05 * scale; core.position.y = 0.035 * scale;
  const h = halo(0.5 * scale, 'rgba(255,200,110,0.55)', 'rgba(255,150,60,0)');
  h.position.y = 0.05 * scale;
  g.add(outer, core, h);
  g.userData = { outer, core, halo: h, phase: Math.random() * 0 + scale * 7.3 };
  return g;
}
export function flicker(fl, t, seed = 0) {
  const s = 1 + 0.07 * Math.sin(t * 13.1 + seed) + 0.05 * Math.sin(t * 23.7 + seed * 2.1) + 0.03 * Math.sin(t * 41.3 + seed * 0.7);
  fl.userData.outer.scale.y = fl.userData.outer.userData.base ?? (fl.userData.outer.userData.base = fl.userData.outer.scale.y);
  fl.userData.outer.scale.y = fl.userData.outer.userData.base * s;
  fl.rotation.z = 0.05 * Math.sin(t * 7.3 + seed);
  return s;
}

// ---------- characters ----------
// One-piece head covering: closed crown down to brow level, face opening (gap, radians) at the front,
// drape to the shoulders. Lining is lifted slightly so the inside never reads as a black hole.
function headCovering(head, r, mat, { band = null, drapePts = null } = {}) {
  // Robust design: NOTHING exists in front of the ear line, so fabric can never cross the face from any angle.
  const front = 0.95;                 // cap ends at the hairline (forehead fully visible)
  const sc = [1, 1.04, 0.97], ps = [0, 0, -0.004]; // same proportions as the head sphere, so the cap hugs the skull (no brim)
  head.add(mesh(new THREE.SphereGeometry(r, 48, 14, 0, Math.PI * 2, 0, front), mat, { scale: sc, pos: ps, shadow: false }));            // a) cap
  if (drapePts === false) { band && addBand(); return; } // cap only (o.drape: false): no back shell, no drape, so no edge can show beside the face
  head.add(mesh(new THREE.SphereGeometry(r, 48, 10, Math.PI - 0.12, Math.PI + 0.24, front, Math.PI / 2 - front + 0.06), mat, { scale: sc, pos: ps, shadow: false })); // back shell, ears -> back
  const pts = drapePts ?? [[r, 0.02], [r + 0.012, -0.15], [r + 0.05, -0.3], [r + 0.12, -0.45]];
  const p0 = Math.PI / 2 - 0.12, pl = Math.PI + 0.24; // lathe: back half only (z <= ~0), starting at the ear line
  head.add(mesh(lathe(pts, 48, p0, pl), mat, { pos: [0, 0, -0.015], shadow: false }));                                                  // b) drape from behind the ears
  for (const ph of [p0, p0 + pl]) { // d) rolled hem along the drape's front edge, vertical at the ear line (behind the cheeks)
    const curve = new THREE.CatmullRomCurve3(pts.map(([rr, y]) => new THREE.Vector3(rr * Math.sin(ph), y, rr * Math.cos(ph) - 0.015)));
    head.add(mesh(new THREE.TubeGeometry(curve, 16, 0.016, 8), mat, { shadow: false }));
  }
  if (band) addBand();
  function addBand() { // e) cord band sitting on the cap at the hairline
    const yb = r * Math.cos(front) * sc[1] - 0.006, rb = r * Math.sin(front) + 0.004;
    head.add(mesh(new THREE.TorusGeometry(rb, 0.012, 8, 48), band, { pos: [0, yb, ps[2]], rot: [Math.PI / 2, 0, 0], scale: [1, sc[2], 1] }));
  }
}

// One smooth sculpted beard with soft groove lines, sideburns blending into the cheeks.
// Beard surface: a shell around the lower face whose top edge rises smoothly from under the nose (front)
// to under the head covering (sides), tapering under the chin. One piece, no corners, notches or slots.
function beardGeometry(prof, phiStart, phiLen, lift, segs = 56) {
  const N = prof.length, pos = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const ph = phiStart + (i / segs) * phiLen, u = Math.abs(ph) / Math.max(Math.abs(phiStart), Math.abs(phiStart + phiLen));
    const up = lift * u * u + (i > 0 && i < segs ? 0.012 * Math.sin(ph * 11) : 0); // soft, uneven top edge (reads as hair, not cloth)
    for (let k = 0; k < N; k++) {
      const [r, y] = prof[k], w = Math.max(0, 1 - k / 3);
      pos.push(r * Math.sin(ph), y + up * w, r * Math.cos(ph));
    }
  }
  for (let i = 0; i < segs; i++) for (let k = 0; k < N - 1; k++) {
    const a = i * N + k, b = (i + 1) * N + k;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function sculptedBeard(head, mat, long = false) {
  const bm = clay('#' + mat.color.getHexString(), { side: THREE.DoubleSide, bump: 1.4 }); // textured clay hair
  const prof = long
    ? [[0.236, -0.085], [0.248, -0.12], [0.246, -0.16], [0.215, -0.215], [0.165, -0.27], [0.11, -0.32], [0.055, -0.36], [0.0, -0.38]]
    : [[0.236, -0.085], [0.248, -0.12], [0.232, -0.165], [0.185, -0.215], [0.115, -0.25], [0.0, -0.265]];
  head.add(mesh(beardGeometry(prof, -1.75, 3.5, 0.12), bm, { scale: [1.025, 1, 1.03], shadow: false })); // no self-shadow: removes banding stripes // sits just outside the face everywhere (no z-fighting edge), tapers under the chin
  for (const sx of [-1, 1])
    head.add(mesh(capsule(0.019, 0.05), mat, { pos: [0.035 * sx, -0.062, 0.248], rot: [0, 0, sx * (Math.PI / 2 + 0.3)] })); // moustache, ends lifted (kind smile)
}

function eye(M, { r = 0.085, iris = '#3a2416', lookY = 0, hl, hlI } = {}) {
  const g = new THREE.Group();
  g.add(mesh(sphere(r, 24), M.white, { scale: [1, 1.15, 0.55], shadow: false }));
  g.add(mesh(sphere(r * 0.66, 20), clay(iris, { bump: 0.2 }), { pos: [0, lookY, r * 0.42], scale: [1, 1.1, 0.5], shadow: false }));
  g.add(mesh(sphere(r * 0.36, 16), clay('#100806', { bump: 0 }), { pos: [0, lookY, r * 0.6], scale: [1, 1.1, 0.5], shadow: false }));
  g.add(mesh(sphere(r * (hl ?? 0.19), 12), glow(hlI ?? 2.2, hlI ?? 2.2, hlI ?? 2.2), { pos: [r * 0.25, lookY + r * 0.3, r * 0.74], shadow: false }));
  return g;
}

// Lumi: modern-day narrator child (~1.35 units tall, faces +z)
export function buildLumi(o = {}) { // o: optional overrides for generic modern extras (skin, hair, sweater, jeans, noScarf); Lumi uses the defaults
  const M = { skin: clay(o.skin ?? '#8d5a3b'), hair: clay(o.hair ?? '#1d1410'), sweater: clay(o.sweater ?? '#2f8f8a'), jeans: clay(o.jeans ?? '#2e3f5c'),
    shoe: clay('#5b3a29'), scarf: clay('#f0b429'), white: clay('#f7f3ea', { bump: 0.2 }), mouth: clay('#4a1c1c', { bump: 0 }),
    cheek: clay('#b8604f'), brow: clay('#1d1410') };
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const legs = [];
  for (const s of [-1, 1]) { // leg groups pivot at the hip so Lumi can sit
    const lg = new THREE.Group(); lg.position.set(0.09 * s, 0.32, 0);
    lg.add(mesh(capsule(0.075, 0.2), M.jeans, { pos: [0, -0.12, 0] }));
    lg.add(mesh(sphere(1, 20), M.shoe, { pos: [0, -0.27, 0.03], scale: [0.09, 0.06, 0.13] }));
    body.add(lg); legs.push(lg);
  }
  body.add(mesh(lathe([[0, 0.3], [0.2, 0.31], [0.25, 0.42], [0.25, 0.62], [0.19, 0.76], [0.08, 0.82], [0, 0.82]]), M.sweater));
  body.add(mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 16), M.skin, { pos: [0, 0.85, 0] }));
  if (!o.noScarf) {
    body.add(mesh(new THREE.TorusGeometry(0.12, 0.055, 14, 28), M.scarf, { pos: [0, 0.82, 0], rot: [Math.PI / 2, 0, 0] }));
    body.add(mesh(rbox(0.1, 0.22, 0.05, 0.024), M.scarf, { pos: [0.08, 0.7, 0.19], rot: [0.15, 0, 0.12] }));
  }
  const head = new THREE.Group(); head.position.set(0, 1.1, 0); body.add(head);
  head.add(mesh(sphere(0.33, 40), M.skin, { scale: [1, 0.95, 0.95] }));
  for (const s of [-1, 1]) head.add(mesh(sphere(0.06, 16), M.skin, { pos: [0.315 * s, -0.01, 0], scale: [0.6, 1, 1] }));
  const r = rng(11);
  for (let i = 0; i < 70; i++) { // curly hair
    const th = r() * Math.PI * 2, ph = Math.acos(1 - r() * 1.15);
    const d = new THREE.Vector3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
    if (d.z > 0.35 && d.y < 0.55) continue;
    if (d.y < -0.05) continue;
    const rad = 0.07 + r() * 0.045;
    head.add(mesh(sphere(rad, 14), M.hair, { pos: [d.x * 0.32, d.y * 0.31 + 0.02, d.z * 0.31] }));
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = eye(M); e.position.set(0.12 * s, 0.03, 0.27); e.rotation.y = 0.12 * s; head.add(e); eyes.push(e);
    head.add(mesh(capsule(0.014, 0.07), M.brow, { pos: [0.12 * s, 0.16, 0.285], rot: [0, 0, Math.PI / 2 + 0.12 * s], shadow: false }));
    head.add(mesh(sphere(1, 16), M.cheek, { pos: [0.2 * s, -0.08, 0.255], scale: [0.05, 0.03, 0.02], shadow: false }));
  }
  head.add(mesh(sphere(0.032, 16), M.skin, { pos: [0, -0.04, 0.315] }));
  const smile = mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 20, Math.PI), M.mouth, { pos: [0, -0.1, 0.3], rot: [0.2, 0, Math.PI], shadow: false });
  const mouth = mesh(sphere(1, 20), M.mouth, { pos: [0, -0.125, 0.292], scale: [0.05, 0.005, 0.02], shadow: false });
  head.add(smile, mouth);
  const arms = [];
  for (const s of [-1, 1]) {
    body.add(mesh(sphere(0.07, 18), M.sweater, { pos: [0.215 * s, 0.725, 0] })); // shoulder joint
    const a = new THREE.Group(); a.position.set(0.215 * s, 0.725, 0);
    a.add(mesh(capsule(0.055, 0.28), M.sweater, { pos: [0, -0.17, 0] }));
    const hand = mesh(sphere(0.062, 16), M.skin, { pos: [0, -0.36, 0] }); a.add(hand);
    a.rotation.z = 0.12 * s; body.add(a); arms.push(a); a.userData.hand = hand;
  }
  return {
    group: root, body, head, eyes, arms, legs, M, smile,
    setSit(v) { legs.forEach((l) => (l.rotation.x = -Math.PI / 2 * v)); body.position.y = -0.27 * v; },
    setMouth(v) { mouth.scale.y = 0.005 + 0.05 * v; mouth.scale.x = 0.045 + 0.012 * v; smile.visible = v < 0.25; },
    setBlink(v) { eyes.forEach((e) => (e.scale.y = Math.max(0.08, v))); },
  };
}

// Mateo: Lumi's teen cousin from Brazil (00-format-rules cast; locked design from 4 Dec 2026, "One verse for your
// moment" series). A teen, not a recoloured Lumi: taller and leaner, longer face and neck, smaller eyes, straight
// thick brows, a smooth sculpted short haircut (one shape, fade at the sides), navy hoodie with drawstrings, no blush.
// Same API as buildLumi (group, body, head, eyes, arms, legs, smile, setSit, setMouth, setBlink) plus shoulderY/armLen.
export function buildMateo() {
  const M = { skin: clay('#a8714a'), hair: clay('#1e140e', { bump: 0.5 }), hoodie: clay('#2f4470'), jeans: clay('#3a3b45'),
    shoe: clay('#e8e4dc'), white: clay('#f7f3ea', { bump: 0.2 }), mouth: clay('#4a1c1c', { bump: 0 }), brow: clay('#1e140e'), string: clay('#e8e4dc') };
  const HIP = 0.44, SH = 1.0, ARM = 0.44;
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const legs = [];
  for (const s of [-1, 1]) {
    const lg = new THREE.Group(); lg.position.set(0.085 * s, HIP, 0);
    lg.add(mesh(capsule(0.07, 0.3), M.jeans, { pos: [0, -0.18, 0] }));
    lg.add(mesh(sphere(1, 20), M.shoe, { pos: [0, -0.38, 0.04], scale: [0.085, 0.06, 0.15] }));
    body.add(lg); legs.push(lg);
  }
  body.add(mesh(lathe([[0, HIP - 0.02], [0.19, HIP - 0.01], [0.215, HIP + 0.12], [0.21, HIP + 0.36], [0.2, SH - 0.06], [0.13, SH + 0.02], [0, SH + 0.03]]), M.hoodie));
  body.add(mesh(new THREE.TorusGeometry(0.11, 0.045, 12, 28), M.hoodie, { pos: [0, SH + 0.01, -0.035], rot: [Math.PI / 2 + 0.35, 0, 0] })); // hood
  for (const s of [-1, 1]) body.add(mesh(capsule(0.009, 0.14), M.string, { pos: [0.04 * s, SH - 0.1, 0.165], rot: [0.12, 0, 0], shadow: false }));
  body.add(mesh(rbox(0.2, 0.09, 0.03, 0.02), clay('#29395e'), { pos: [0, HIP + 0.16, 0.205] })); // front pocket
  body.add(mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.13, 16), M.skin, { pos: [0, SH + 0.07, 0] })); // neck
  const head = new THREE.Group(); head.position.set(0, SH + 0.29, 0); body.add(head);
  head.add(mesh(sphere(0.25, 40), M.skin, { scale: [0.92, 1.1, 0.95] }));
  for (const s of [-1, 1]) head.add(mesh(sphere(0.045, 16), M.skin, { pos: [0.228 * s, -0.01, -0.01], scale: [0.55, 1, 0.9] }));
  // hair: one smooth sculpted cap with a soft raised top and a short fade at the sides
  head.add(mesh(new THREE.SphereGeometry(0.262, 40, 16, 0, Math.PI * 2, 0, 0.92), M.hair, { pos: [0, 0.03, -0.01], scale: [0.94, 1.08, 1.0], shadow: false }));
  head.add(mesh(sphere(1, 28), M.hair, { pos: [0, 0.21, 0.05], scale: [0.19, 0.09, 0.17], shadow: false })); // soft raised top
  head.add(mesh(new THREE.SphereGeometry(0.256, 40, 12, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0.85, 0.85), M.hair, { pos: [0, 0.03, -0.01], scale: [0.94, 1.08, 1.0], shadow: false })); // sides and back
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = eye(M, { r: 0.05 }); e.position.set(0.085 * s, 0.03, 0.218); e.rotation.y = 0.14 * s; head.add(e); eyes.push(e);
    head.add(mesh(rbox(0.085, 0.022, 0.02, 0.01), M.brow, { pos: [0.088 * s, 0.11, 0.228], rot: [0, 0.14 * s, -0.06 * s], shadow: false }));
  }
  head.add(mesh(sphere(1, 16), M.skin, { pos: [0, -0.03, 0.245], scale: [0.03, 0.045, 0.035] })); // nose
  const smile = mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 20, Math.PI), M.mouth, { pos: [0, -0.1, 0.235], rot: [0.2, 0, Math.PI], shadow: false });
  const mouth = mesh(sphere(1, 20), M.mouth, { pos: [0, -0.115, 0.232], scale: [0.04, 0.004, 0.015], shadow: false });
  head.add(smile, mouth);
  const arms = [];
  for (const s of [-1, 1]) {
    body.add(mesh(sphere(0.068, 18), M.hoodie, { pos: [0.2 * s, SH - 0.05, 0] }));
    const a = new THREE.Group(); a.position.set(0.2 * s, SH - 0.05, 0);
    a.add(mesh(capsule(0.058, ARM - 0.1), M.hoodie, { pos: [0, -(ARM - 0.1) / 2 - 0.02, 0] }));
    a.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 16), clay('#29395e'), { pos: [0, -ARM + 0.06, 0] })); // cuff
    const hand = mesh(sphere(0.055, 16), M.skin, { pos: [0, -ARM + 0.01, 0] }); a.add(hand);
    a.rotation.z = 0.1 * s; body.add(a); arms.push(a); a.userData.hand = hand;
  }
  return {
    group: root, body, head, eyes, arms, legs, M, smile, shoulderY: SH - 0.05, armLen: ARM,
    setSit(v) { legs.forEach((l) => (l.rotation.x = -Math.PI / 2 * v)); body.position.y = -(HIP - 0.05) * v; },
    setMouth(v) { mouth.scale.y = 0.004 + 0.04 * v; smile.visible = v < 0.25; },
    setBlink(v) { eyes.forEach((e) => (e.scale.y = Math.max(0.08, v))); },
  };
}

// Isaiah: 8th-century BC prophet, Middle Eastern elder with head covering (~1.65 tall)
export function buildProphet() {
  const M = { skin: clay('#a87650'), robe: clay('#7a5536'), robeDark: clay('#4e3420'), cover: clay('#e6dcc6', { side: THREE.DoubleSide, bump: 0.12, emissive: '#e6dcc6', emissiveIntensity: 0.12 }),
    band: clay('#6b4a2b'), beard: clay('#cbc5ba'), white: clay('#f2ede2', { bump: 0.2 }), sash: clay('#8c6239'), brow: clay('#bdb4a6') };
  const root = new THREE.Group();
  root.add(mesh(lathe([[0, 0], [0.38, 0], [0.37, 0.2], [0.31, 0.7], [0.26, 1.05], [0.2, 1.2], [0.1, 1.27], [0, 1.27]]), M.robe));
  root.add(mesh(new THREE.TorusGeometry(0.372, 0.022, 10, 40), M.robeDark, { pos: [0, 0.12, 0], rot: [Math.PI / 2, 0, 0] }));
  root.add(mesh(new THREE.TorusGeometry(0.355, 0.016, 10, 40), M.robeDark, { pos: [0, 0.22, 0], rot: [Math.PI / 2, 0, 0] }));
  root.add(mesh(new THREE.TorusGeometry(0.29, 0.03, 10, 40), M.sash, { pos: [0, 0.76, 0], rot: [Math.PI / 2, 0, 0] }));
  const head = new THREE.Group(); head.position.set(0, 1.47, 0); root.add(head);
  head.add(mesh(sphere(0.25, 36), M.skin, { scale: [1, 1.03, 0.97] }));
  // head covering: open at the front (phi=0 faces +z)
  // head covering: rounded cap (sphere, open at the face) + cloth drape to the shoulders
  headCovering(head, 0.256, M.cover, { band: M.band, drapePts: [[0.256, 0.02], [0.268, -0.15], [0.318, -0.3], [0.37, -0.5]] }); // falls clear of the shoulders
  const r = rng(5);
  sculptedBeard(head, M.beard, true);
  for (const sx of [-1, 1]) {
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = eye(M, { r: 0.066, iris: '#3a2416', lookY: -0.012, hl: 0.16, hlI: 1.0 }); e.position.set(0.074 * s, 0.03, 0.218); e.scale.y = 0.88; e.rotation.set(0.12, 0.3 * s, 0); head.add(e); eyes.push(e); // eyes sit on the face surface
  }
  head.add(mesh(sphere(1, 16), M.skin, { pos: [0, -0.01, 0.25], scale: [0.04, 0.055, 0.045] }));
  const arms = [];
  for (const s of [-1, 1]) {
    root.add(mesh(sphere(0.065, 18), M.robe, { pos: [0.19 * s, 1.17, 0.02], scale: [1, 0.8, 1] })); // shoulder joint, set into the robe
    const a = new THREE.Group(); a.position.set(0.195 * s, 1.17, 0.02); // arm top stays inside the head-cloth drape
    a.add(mesh(capsule(0.07, 0.34), M.robe, { pos: [0, -0.2, 0] }));
    a.add(mesh(new THREE.CylinderGeometry(0.078, 0.098, 0.1, 40, 1, true), clay('#7a5536', { side: THREE.DoubleSide }), { pos: [0, -0.36, 0] })); // sleeve cuff
    a.add(mesh(sphere(0.06, 14), M.skin, { pos: [0, -0.42, 0] }));
    a.rotation.set(-1.05, 0, 0.035 * s); root.add(a); arms.push(a); // hands close on the scroll rollers
  }
  // parchment scroll: two wooden rollers with knobs, rolled ends, slightly curved sheet with faint ink marks
  // inked side faces Isaiah (tilted ~55° up toward his eyes, text top at the far edge); the camera sees the plain back
  const scroll = new THREE.Group(); scroll.position.set(0, 0.98, 0.42); scroll.rotation.set(-2.3, 0, Math.PI);
  const pc = document.createElement('canvas'); pc.width = 320; pc.height = 220; const g = pc.getContext('2d');
  const pr = rng(61);
  g.fillStyle = '#dcc596'; g.fillRect(0, 0, 320, 220);
  for (let i = 0; i < 260; i++) { const v = 150 + pr() * 60; g.fillStyle = `rgba(${v},${v * 0.82},${v * 0.55},0.18)`; g.beginPath(); g.arc(pr() * 320, pr() * 220, 4 + pr() * 14, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(60,40,25,0.42)';
  for (const cx of [26, 118, 210]) for (let y = 24; y < 200; y += 13) { // three text columns of short irregular marks
    let x = cx; const end = cx + 74 - pr() * 10;
    while (x < end) { const w = 2 + pr() * 6, hh = 2 + pr() * 4; g.fillRect(x, y + pr() * 3, w, hh); x += w + 2 + pr() * 3; }
  }
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace;
  const sheetGeo = new THREE.PlaneGeometry(0.4, 0.26, 24, 1);
  const pos = sheetGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, -0.06 * (x / 0.2) ** 2 + 0.02); }
  sheetGeo.computeVertexNormals();
  scroll.add(mesh(sheetGeo, clay('#ffffff', { map: ptex, bump: 0.35 })));                              // inked side (toward the reader)
  scroll.add(mesh(sheetGeo, clay('#d6bf8f', { side: THREE.BackSide, bump: 0.35 })));                   // plain parchment back (no mirrored text)
  const wood = clay('#6e4a2c'); const roll = clay('#cdb383');
  for (const sx of [-1, 1]) {
    const rg = new THREE.Group(); rg.position.set(0.215 * sx, 0, -0.04);
    rg.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 20), roll));            // rolled parchment
    rg.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.31, 10), wood));            // wooden dowel
    for (const sy of [-1, 1]) rg.add(mesh(sphere(0.024, 12), wood, { pos: [0, 0.158 * sy, 0] })); // knobs
    scroll.add(rg);
  }
  root.add(scroll);
  const armBase = arms.map((a) => a.rotation.clone());
  return { group: root, head, eyes, scroll, arms,
    setBlink(v) { eyes.forEach((e) => { e.scale.y = 0.88 * Math.max(0.1, v); e.children.slice(1).forEach((c) => (c.visible = v > 0.35)); }); }, // closed lids hide pupil and glint
    animate(t) { // gentle breathing / holding motion so the arms don't look frozen
      arms.forEach((a, i) => { a.rotation.x = armBase[i].x + 0.035 * Math.sin(t * 1.1 + i); a.rotation.z = armBase[i].z + 0.02 * Math.sin(t * 0.8 + i * 2); });
      scroll.position.y = 0.98 + 0.012 * Math.sin(t * 1.1); root.children[0].scale.y = 1 + 0.006 * Math.sin(t * 1.6);
    } };
}

export function blink(t, seed = 0, period = 3.3) {
  const off = (seed * 1.37) % period;
  const ph = (t + off) % period;
  const ph2 = (t + off + period * 0.43) % (period * 2.7);
  const b = (p) => (p < 0.16 ? 1 - Math.sin((p / 0.16) * Math.PI) : 1);
  return Math.min(b(ph), b(ph2));
}

// ---------- props ----------
export function buildWreath() {
  const g = new THREE.Group(); const r = rng(9);
  g.add(mesh(new THREE.TorusGeometry(0.45, 0.09, 14, 48), clay('#2c5f35'), { rot: [Math.PI / 2, 0, 0] }));
  const greens = ['#2f6b3a', '#3d7d44', '#285a31', '#4a8a4c'];
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, rr = 0.45 + (r() - 0.5) * 0.17, y = 0.03 + r() * 0.06;
    g.add(mesh(sphere(1, 12), clay(greens[i % 4]), { pos: [Math.cos(a) * rr, y, Math.sin(a) * rr], scale: [0.085, 0.025, 0.04], rot: [r(), a + r(), r() * 0.6] }));
  }
  for (let i = 0; i < 16; i++) {
    let a = r() * Math.PI * 2; const rr = 0.45 + (r() - 0.5) * 0.14;
    for (let c = 0; c < 4; c++) { const ca = Math.PI * 0.75 + (c * Math.PI) / 2; let d = Math.atan2(Math.sin(a - ca), Math.cos(a - ca)); if (Math.abs(d) < 0.3) a = ca + Math.sign(d || 1) * 0.3; }
    g.add(mesh(sphere(0.028, 12), clay('#b3262e'), { pos: [Math.cos(a) * rr, 0.09, Math.sin(a) * rr] }));
  }
  const candles = [], flames = [];
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.75 + (i * Math.PI) / 2;
    const c = new THREE.Group(); c.position.set(Math.cos(a) * 0.45, 0.05, Math.sin(a) * 0.45);
    c.add(mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.44, 24), clay('#f3ead8', { bump: 0.6 }), { pos: [0, 0.22, 0] }));
    c.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6), clay('#222'), { pos: [0, 0.455, 0], shadow: false }));
    const f = flame(1); f.position.y = 0.46; f.visible = false; c.add(f);
    const pl = new THREE.PointLight(0xffb45e, 0, 4, 1.6); pl.position.y = 0.55; c.add(pl); f.userData.light = pl;
    g.add(c); candles.push(c); flames.push(f);
  }
  return { group: g, candles, flames,
    setLit(i, on, t = 0) { const f = flames[i]; f.visible = on > 0.01; f.scale.setScalar(Math.max(0.01, on)); f.userData.light.intensity = on * 1.6 * flicker(f, t, i * 3.1); } };
}

export function buildLantern() {
  const g = new THREE.Group(); const brass = clay('#7a5230'); const dark = clay('#4a3220');
  g.add(mesh(rbox(0.4, 0.07, 0.4, 0.03), brass, { pos: [0, 0.035, 0] }));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(mesh(rbox(0.045, 0.42, 0.045, 0.02), dark, { pos: [x * 0.17, 0.28, z * 0.17] }));
  g.add(mesh(rbox(0.42, 0.06, 0.42, 0.03), brass, { pos: [0, 0.5, 0] }));
  g.add(mesh(new THREE.ConeGeometry(0.28, 0.2, 4), brass, { pos: [0, 0.62, 0], rot: [0, Math.PI / 4, 0] }));
  g.add(mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 20), dark, { pos: [0, 0.76, 0] }));
  const glass = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffb860, emissiveIntensity: 0.6, transparent: true, opacity: 0.35, roughness: 0.3 });
  g.add(mesh(new THREE.BoxGeometry(0.31, 0.38, 0.31), glass, { pos: [0, 0.27, 0], shadow: false }));
  g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 16), clay('#f3ead8'), { pos: [0, 0.13, 0] }));
  const f = flame(1.1); f.position.y = 0.2; g.add(f);
  const pl = new THREE.PointLight(0xffb45e, 2.2, 5, 1.5); pl.position.y = 0.3; g.add(pl);
  return { group: g, flame: f, light: pl };
}

export function buildHouse(w, h, d, color, seed = 1, litWindows = true) {
  const g = new THREE.Group(); const r = rng(seed); const wall = clay(color);
  g.add(mesh(rbox(w, h, d, 0.06), wall, { pos: [0, h / 2, 0] }));
  g.add(mesh(rbox(w + 0.06, 0.08, d + 0.06, 0.03), clay(color), { pos: [0, h + 0.02, 0] }));
  g.add(mesh(rbox(0.22, 0.36, 0.06, 0.04), clay('#3b2a1e'), { pos: [(r() - 0.5) * (w - 0.4), 0.18, d / 2] }));
  const win = litWindows ? glow(2.2, 1.3, 0.5) : clay('#2a1f18');
  const nw = w > 0.9 ? 2 : 1;
  for (let i = 0; i < nw; i++) g.add(mesh(rbox(0.13, 0.13, 0.04, 0.03), r() > 0.35 ? win : clay('#2a1f18'), { pos: [(i - (nw - 1) / 2) * 0.4, h * 0.68, d / 2 + 0.005], shadow: false }));
  if (r() > 0.5) for (let s = 0; s < 3; s++) g.add(mesh(rbox(0.2, 0.08, 0.16, 0.02), clay(color), { pos: [w / 2 + 0.1, 0.04 + s * 0.09 * 1.5, d / 2 - 0.1 - s * 0.16] }));
  return g;
}

export function buildPalm(seed = 2, height = 1.6) {
  const g = new THREE.Group(); const r = rng(seed); const trunk = clay('#7b5a3a'); const leaf = clay('#3f6e3a');
  const n = 9; let x = 0;
  for (let i = 0; i < n; i++) { x += 0.012; g.add(mesh(sphere(1, 12), trunk, { pos: [x, (i + 0.5) * height / n, 0], scale: [0.07, height / n * 0.62, 0.07] })); }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + r() * 0.3;
    const lf = mesh(capsule(0.04, 0.55), leaf, { scale: [1, 1, 0.35] });
    const p = new THREE.Group(); p.position.set(x, height, 0); p.rotation.set(0, a, 0);
    lf.position.set(0, 0, 0.3); lf.rotation.set(Math.PI / 2 + 0.45, 0, 0); p.add(lf); g.add(p);
  }
  return g;
}

export function hills(list, color = '#3b4a3a') {
  const g = new THREE.Group();
  for (const [x, z, rx, ry, rz, c] of list) g.add(mesh(sphere(1, 40), clay(c || color, { bump: 2 }), { pos: [x, 0, z], scale: [rx, ry, rz] }));
  return g;
}

// ---------- camera ----------
// shot: { t0, t1, pos: [[x,y,z],...], look: [[x,y,z],...], fov }
export function applyShot(cam, shots, t) {
  let s = shots[0];
  for (const sh of shots) if (t >= sh.t0) s = sh;
  const u = easeInOut((t - s.t0) / Math.max(0.001, s.t1 - s.t0));
  s._p ??= new THREE.CatmullRomCurve3(s.pos.map((p) => new THREE.Vector3(...p)));
  s._l ??= new THREE.CatmullRomCurve3(s.look.map((p) => new THREE.Vector3(...p)));
  cam.position.copy(s.pos.length > 1 ? s._p.getPoint(u) : new THREE.Vector3(...s.pos[0]));
  cam.lookAt(s.look.length > 1 ? s._l.getPoint(u) : new THREE.Vector3(...s.look[0]));
  const fov = Array.isArray(s.fov) ? lerp(s.fov[0], s.fov[1], u) : (s.fov ?? 40);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
export const camera = () => new THREE.PerspectiveCamera(40, W / H, 0.05, 300);

// ---------- captions / overlays ----------
export function setupOverlay(timings) {
  const root = document.getElementById('overlay');
  const cap = document.createElement('div'); cap.className = 'caption'; root.appendChild(cap);
  const chunks = [];
  let inQuote = false;
  for (const s of timings.segments) for (const c of s.chunks) {
    const words = c.text.split(' ').map((w) => {
      const q = (w.match(/["“”]/g) || []).length;
      const startQ = /^["“]/.test(w);
      const quoted = inQuote || startQ;
      if (q % 2 === 1) inQuote = !inQuote;
      return `<span class="${quoted ? 'q' : ''}">${w}</span>`;
    });
    chunks.push({ ...c, html: words.join(' ') });
  }
  for (let i = 0; i < chunks.length; i++) chunks[i].hide = Math.min(chunks[i].end + 0.35, chunks[i + 1] ? chunks[i + 1].start : 1e9);
  let last = null;
  return {
    update(t) {
      const c = chunks.find((k) => t >= k.start && t < k.hide);
      this.curStart = c ? c.start : null;
      if (c !== last) { cap.innerHTML = c ? c.html : ''; last = c; }
      if (c) { const u = clamp((t - c.start) / 0.12); cap.style.transform = `scale(${0.9 + 0.1 * backOut(u)})`; cap.style.opacity = String(clamp(u * 2)); }
    },
    find(segId, word) {
      const s = timings.segments.find((x) => x.id === segId);
      return s.chunks.find((k) => k.text.toLowerCase().includes(word.toLowerCase())) || s.chunks[0];
    },
    seg(id) { return timings.segments.find((x) => x.id === id); },
  };
}
export function pill(text, cls = '') {
  const el = document.createElement('div'); el.className = 'pill ' + cls; el.innerHTML = text;
  document.getElementById('overlay').appendChild(el); return el;
}
export function show(el, t, a, b, fade = 0.25) {
  const o = clamp(Math.min((t - a) / fade, (b - t) / fade));
  el.style.opacity = String(o);
  el.style.transform = (el.dataset.base || '') + ` scale(${0.85 + 0.15 * backOut(clamp((t - a) / 0.3))})`;
  el.style.display = o > 0 ? 'block' : 'none';
}


// ---------- generic Biblical figure (robe + head covering), faces +z ----------
// o: { skin, robe, trim, cover, band, beard (color|null), brow, h (1 standing, ~0.7 kneeling), glowing, eyesDown }
export function buildFigure(o = {}) {
  const h = o.h ?? 1;
  const G = o.glowing;
  const lightMat = G ? glow(1.9, 1.75, 1.4) : null;
  const M = {
    skin: G ? lightMat : clay(o.skin ?? '#9c6a45', o.robeGlow ? { emissive: o.skin, emissiveIntensity: 0.25 } : {}), robe: G ? lightMat : clay(o.robe ?? '#7a5536', o.robeGlow ? { emissive: o.robe, emissiveIntensity: o.robeGlow, bump: 0.3 } : {}),
    trim: G ? glow(2.4, 2.0, 1.3) : clay(o.trim ?? '#4e3420', o.robeGlow ? { emissive: o.trim, emissiveIntensity: o.robeGlow } : {}), cover: G ? lightMat : clay(o.cover ?? '#e6dcc6', { side: THREE.DoubleSide, bump: 0.12, emissive: o.cover ?? '#e6dcc6', emissiveIntensity: 0.12 }),
    band: G ? lightMat : clay(o.band ?? '#6b4a2b'), beard: clay(o.beard ?? '#2a1d14'), white: clay('#f2ede2', { bump: 0.2 }),
    brow: clay(o.brow ?? o.beard ?? '#2a1d14'),
  };
  const root = new THREE.Group();
  const P = (pts) => pts.map(([r, y]) => [r, y * h]);
  root.add(mesh(lathe(P([[0, 0], [0.38, 0], [0.37, 0.2], [0.31, 0.7], [0.26, 1.05], [0.2, 1.2], [0.1, 1.27], [0, 1.27]])), M.robe));
  root.add(mesh(new THREE.TorusGeometry(0.372, 0.02, 10, 40), M.trim, { pos: [0, 0.12 * h, 0], rot: [Math.PI / 2, 0, 0] }));
  if (!G) root.add(mesh(new THREE.TorusGeometry(0.29, 0.028, 10, 40), clay(o.sash ?? '#8c6239', o.robeGlow ? { emissive: o.sash, emissiveIntensity: o.robeGlow } : {}), { pos: [0, 0.76 * h, 0], rot: [Math.PI / 2, 0, 0], scale: [1.02 - 0.08 * (1 - h), 1.02 - 0.08 * (1 - h), 1] }));
  const head = new THREE.Group(); head.position.set(0, 1.27 * h + 0.2, 0); root.add(head);
  if (o.headScale) head.scale.setScalar(o.headScale);
  head.add(mesh(sphere(0.24, 36), M.skin, { scale: [1, o.faceLong ?? 1.04, 0.97] }));
  if (o.hairCap) { // angels / uncovered heads: simple hair cap instead of a covering
    // wavy (angel) hair: pull the open front edges down onto the head so no background shows between hair and face
    const tuck = (geo, a0, dy, dz) => {
      if (!o.hairWavy) return geo;
      const p = geo.attributes.position, fl = 1.04;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i) + dy, z = p.getZ(i) + dz, a = Math.atan2(x, z);
        const w = 1 - Math.min(1, Math.max(0, (Math.abs(a) - a0) / 0.45));
        if (w <= 0) continue;
        const s = Math.sqrt(Math.max(0, 1 - (y / (0.24 * fl)) ** 2)), onHead = s / Math.hypot(Math.sin(a) / 0.24, Math.cos(a) / 0.233);
        const rad = Math.hypot(x, z), nr = rad + (Math.min(rad, Math.max(onHead + 0.004, 0.12)) - rad) * w;
        p.setX(i, Math.sin(a) * nr); p.setZ(i, Math.cos(a) * nr - dz);
      }
      geo.computeVertexNormals();
      return geo;
    };
    head.add(mesh(tuck(new THREE.SphereGeometry(0.252, 40, 12, 0, Math.PI * 2, 0, 1.15), 0.9, 0.015, -0.005), clay(o.hairCap), { pos: [0, 0.015, -0.005], shadow: false }));
    if (!o.hairWavy) head.add(mesh(tuck(new THREE.SphereGeometry(0.252, 40, 12, Math.PI / 2 + (o.hairWavy ? 1.05 : 0.9), Math.PI * 2 - (o.hairWavy ? 2.1 : 1.8), 1.15, 1.05), o.hairWavy ? 1.05 : 0.9, 0.015, -0.005), clay(o.hairCap), { pos: [0, 0.015, -0.005], shadow: false }));
    if (o.hairWavy) { // one smooth sculpted shape: soft waves framing the face down to the jaw
      head.add(mesh(tuck(lathe([[0.21, 0.155], [0.238, 0.11], [0.249, 0.062], [0.254, 0.02], [0.268, -0.05], [0.262, -0.1], [0.276, -0.16], [0.266, -0.21], [0.24, -0.24]], 48, 1.05, Math.PI * 2 - 2.1), 1.05, 0, -0.01), clay(o.hairCap, { side: THREE.DoubleSide, bump: 0.6 }), { pos: [0, 0.0, -0.01], shadow: false }));
    } else head.add(mesh(lathe([[0.252, 0.0], [0.26, -0.12], [0.27, -0.26], [0.25, -0.34]], 40, 1.3, Math.PI * 2 - 2.6), clay(o.hairCap, { side: THREE.DoubleSide }), { pos: [0, 0.01, -0.02], shadow: false }));
  } else headCovering(head, 0.254, M.cover, { band: (o.band !== null && !G) ? M.band : null, drapePts: o.drape ?? [[0.254, 0.02], [0.27, -0.15], [0.32, -0.3], [0.38, -0.42]] });
  const eyes = [];
  if (!G) {
    const r = rng(o.seed ?? 5);
    if (o.beard) {
      sculptedBeard(head, M.beard, !!o.longBeard);
    } else {
      if (o.adult) { // calm adult mouth + defined brow/jaw, no childlike grin
        head.add(mesh(new THREE.TorusGeometry(0.03, 0.0065, 8, 16, Math.PI * 0.7), clay('#7a3a2c'), { pos: [0, -0.088, 0.222], rot: [0.15, 0, Math.PI * 1.15], scale: [1, 0.6, 1], shadow: false })); // soft gentle smile
      } else head.add(mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 16, Math.PI), clay('#5a2a22'), { pos: [0, -0.1, 0.225], rot: [0.25, 0, Math.PI], shadow: false }));
    }
    for (const sx of [-1, 1]) {
      const e = eye(M, { r: o.eyeR ?? 0.058, iris: '#2b1a10', lookY: o.eyesDown ? -0.022 : 0, hl: 0.14, hlI: 1.0 });
      e.position.set(0.085 * sx, 0.035, 0.205); e.scale.y = o.eyesDown ? 0.62 : 0.9; e.rotation.x = o.eyesDown ? 0.25 : 0; e.userData.base = e.scale.y; head.add(e); eyes.push(e);
      head.add(mesh(capsule(0.016, 0.06), M.brow, { pos: [0.09 * sx, o.hairCap ? 0.084 : 0.105, o.hairCap ? 0.224 : 0.215], rot: [0, 0, Math.PI / 2 - 0.15 * sx], shadow: false }));
    }
    head.add(mesh(sphere(1, 16), M.skin, { pos: [0, -0.01, 0.238], scale: o.adult ? [0.028, 0.045, 0.034] : [0.035, 0.05, 0.04] }));
    if (o.cheeks !== false) for (const sx of [-1, 1]) head.add(mesh(sphere(0.055, 14), M.skin, { pos: [0.115 * sx, -0.035, 0.145] })); // cheeks (cheeks:false = smooth face, no lump in side light)
  }
  const arms = [];
  for (const sx of o.noArms ? [] : [-1, 1]) {
    // sleeves: true (angel): one smooth sleeve, rounded at the top and set inside the robe, so no ball joint shows
    const sy = o.sleeves ? 1.15 * h : 1.17 * h - (1 - h) * 0.05, shx = o.sleeves ? 0.18 : 0.22;
    if (!o.sleeves) root.add(mesh(sphere(0.05, 18), M.robe, { pos: [0.165 * sx, sy - 0.015, 0.02], scale: [1, 0.8, 1] })); // shoulder joint, set into the robe (no round lump)
    const a = new THREE.Group(); a.position.set(shx * sx, sy, 0.02);
    if (o.sleeves) a.add(mesh(lathe([[0.15, -0.43], [0.118, -0.33], [0.095, -0.22], [0.086, -0.08], [0.076, 0.0], [0.055, 0.042], [0.028, 0.062], [0.001, 0.068]], 32), clay(o.robe ?? '#7a5536', { side: THREE.DoubleSide, ...(o.robeGlow ? { emissive: o.robe, emissiveIntensity: o.robeGlow, bump: 0.3 } : {}) })));
    else {
      a.add(mesh(capsule(0.066, 0.3), M.robe, { pos: [0, -0.24, 0] })); // top stays below the shoulder line, inside the drape
      a.add(mesh(new THREE.CylinderGeometry(0.068, 0.09, 0.09, 20, 1, false), M.robe, { pos: [0, -0.38, 0] })); // sleeve cuff (closed, so it never reads as a hollow tube)
    }
    const hand = mesh(sphere(0.058, 14), M.skin, { pos: [0, o.sleeves ? -0.45 : -0.44, 0] }); a.add(hand); a.userData.hand = hand;
    a.rotation.set(0, 0, 0.15 * sx); root.add(a); arms.push(a);
  }
  if (G) { const hl = halo(2.6, 'rgba(255,245,215,0.45)', 'rgba(255,220,150,0)'); hl.position.y = 1.0; root.add(hl); root.userData.halo = hl; }
  return { group: root, head, eyes, arms, setBlink(v) { eyes.forEach((e) => (e.scale.y = e.userData.base * Math.max(0.1, v))); } };
}

export function buildStaff(color = '#6b4a2b') {
  const g = new THREE.Group(); const m = clay(color);
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.7, 10), m, { pos: [0, 0.85, 0] }));
  g.add(mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 20, Math.PI * 1.2), m, { pos: [0.09, 1.7, 0], rot: [0, 0, -0.1] }));
  return g;
}

export function buildMangerWithBaby(o = {}) { // o.v2: hay bed, smaller head with soft curls (Dec 2026)
  const g = new THREE.Group(); const wood = clay('#7b5a3a'); const straw = clay('#d9b45a');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(rbox(0.05, 0.45, 0.05, 0.02), wood, { pos: [0.33 * sx, 0.22, 0.16 * sz], rot: [0, 0, 0.12 * sx] }));
  g.add(mesh(rbox(0.82, 0.05, 0.38, 0.02), wood, { pos: [0, 0.4, 0] }));
  for (const sz of [-1, 1]) g.add(mesh(rbox(0.84, 0.16, 0.04, 0.02), wood, { pos: [0, 0.5, 0.2 * sz], rot: [0.25 * sz, 0, 0] }));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.04, 0.16, 0.4, 0.02), wood, { pos: [0.41 * sx, 0.5, 0] }));
  const r = rng(31);
  for (let i = 0; i < 40; i++) g.add(mesh(capsule(0.008, 0.1), straw, { pos: [(r() - 0.5) * 0.62, 0.448 + r() * 0.02, (r() - 0.5) * 0.24], rot: [Math.PI / 2, r() * 3, 0], shadow: false })); // straw lies flat under the bedding
  if (o.v2) { // a soft heap of hay filling the manger, stalks poking over the sides
    g.add(mesh(sphere(1, 32), clay('#cfa64e', { bump: 1.6 }), { pos: [0, 0.47, 0], scale: [0.4, 0.06, 0.17] }));
    const straw2 = clay('#e0bd62'); const r2 = rng(77);
    for (let i = 0; i < 150; i++) {
      const a = r2() * Math.PI * 2, rr = Math.sqrt(r2());
      const x = Math.cos(a) * rr * 0.4, z = Math.sin(a) * rr * 0.17;
      const under = x > -0.28 && x < 0.2 && Math.abs(z) < 0.11; // under the baby: keep low so nothing pokes up
      const y = (under ? 0.47 : 0.47 + 0.045 * Math.sqrt(Math.max(0, 1 - rr * rr))) + r2() * 0.008;
      const len = 0.07 + r2() * 0.06, yaw = r2() * Math.PI; // stalks lie flat in the hay, any direction
      const st = mesh(capsule(0.0055, len), r2() > 0.5 ? straw2 : straw, { pos: [x, y, z], shadow: false });
      st.rotation.set(0, yaw, Math.PI / 2 + (r2() - 0.5) * 0.25, 'YXZ'); g.add(st);
    }
  } else // bedding: folded cloth on the straw
  g.add(mesh(rbox(0.5, 0.025, 0.27, 0.012), clay('#e9dfcc', { bump: 0.4 }), { pos: [0, 0.505, 0] }));
  // newborn: small, gently wrapped in soft cloth, face up and visible
  const baby = new THREE.Group(); baby.position.set(-0.07, 0.565, 0);
  const cloth = clay('#f3ece0', { bump: 0.5 }); const fold = clay('#e4d8c4', { bump: 0.3 });
  baby.add(mesh(capsule(0.056, 0.17), cloth, { pos: [-0.02, -0.005, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.95] })); // neat wrapped body (~2.7x head length)
  for (const [x, rz] of [[-0.07, 0.5], [-0.01, 0.45], [0.05, 0.4]]) // soft diagonal folds
    baby.add(mesh(capsule(0.006, 0.085), fold, { pos: [x, 0.045, 0.02], rot: [Math.PI / 2 - 0.4, 0.5, rz], shadow: false }));
  baby.add(mesh(rbox(0.12, 0.022, 0.13, 0.01), clay('#efe7da', { bump: 0.3 }), { pos: [0.14, -0.032, 0] })); // small folded cloth under the head
  const hs = o.v2 ? 0.86 : 1; // v2: newborn proportions, a smaller head
  const head = new THREE.Group(); head.position.set(o.v2 ? 0.128 : 0.135, o.v2 ? 0.032 : 0.04, 0); head.scale.setScalar(hs); baby.add(head); // resting on the pillow
  head.add(mesh(sphere(0.058, 28), clay('#9c6a45')));
  if (o.v2) { const hair = clay('#2a1a12'); // a few soft curls on top, none over the face
    for (const [x, y, z, rad] of [[0, 0.054, 0.004, 0.015], [-0.019, 0.05, 0.0, 0.012], [0.019, 0.05, 0.002, 0.012], [0.004, 0.05, 0.022, 0.01], [-0.012, 0.045, -0.025, 0.012], [0.013, 0.045, -0.025, 0.012]])
      head.add(mesh(sphere(rad, 12), hair, { pos: [x, y, z], scale: [1, 0.7, 1], shadow: false })); }
  for (const sx of [-1, 1]) { // closed, peaceful eyes + soft cheeks
    const lid = mesh(new THREE.TorusGeometry(0.0115, 0.0028, 6, 16, Math.PI), clay('#3a2418'), { pos: [0.0215 * sx, 0.0102, 0.0546], shadow: false });
    lid.rotation.set(-0.175, 0.37 * sx, Math.PI, 'YXZ'); head.add(lid);
    head.add(mesh(sphere(1, 10), clay('#b8705a'), { pos: [0.032 * sx, -0.012, 0.047], scale: [0.012, 0.008, 0.005], shadow: false }));
  }
  head.add(mesh(sphere(0.008, 10), clay('#946040'), { pos: [0, -0.002, 0.058], shadow: false }));
  head.add(mesh(new THREE.TorusGeometry(0.01, 0.0026, 6, 12, Math.PI), clay('#6a3226'), { pos: [0, -0.022, 0.054], rot: [0.2, 0, Math.PI], shadow: false }));
  head.rotation.set(-0.75, 0, 0.25); // lying on the back: face up, turned a little toward the viewer
  g.add(baby);
  return { group: g, baby };
}

export function buildSheep(seed = 1) {
  const g = new THREE.Group(); const r = rng(seed); const wool = clay(r() > 0.3 ? '#efe9dd' : '#d9cdb8'); const dark = clay('#3a2e28');
  for (let i = 0; i < 14; i++) g.add(mesh(sphere(0.1 + r() * 0.04, 14), wool, { pos: [(r() - 0.5) * 0.32, 0.3 + (r() - 0.5) * 0.12, (r() - 0.5) * 0.18] }));
  g.add(mesh(sphere(1, 16), dark, { pos: [0.24, 0.36, 0], scale: [0.09, 0.07, 0.065] }));
  for (const sz of [-1, 1]) g.add(mesh(sphere(1, 8), dark, { pos: [0.22, 0.4, 0.06 * sz], scale: [0.02, 0.012, 0.045] }));
  for (const [x, z] of [[-0.12, -0.07], [-0.12, 0.07], [0.12, -0.07], [0.12, 0.07]]) g.add(mesh(capsule(0.02, 0.15), dark, { pos: [x, 0.1, z] }));
  return g;
}

// stylized clay globe; land blobs near real continent positions
export function buildGlobe(radius = 0.85) {
  const g = new THREE.Group(); const r = rng(77);
  g.add(mesh(sphere(radius, 64), clay('#3d7fb8', { bump: 0.6 })));
  const land = [clay('#6aa357'), clay('#7db062'), clay('#c9a86a')];
  const lights = [];
  const C = [[45, -100, 22, 9], [60, -110, 14, 5], [-15, -60, 16, 8], [50, 15, 10, 5], [5, 20, 22, 10], [20, 30, 10, 4], [50, 90, 26, 11], [22, 78, 9, 4], [5, 110, 9, 5], [-25, 134, 12, 5], [72, -40, 7, 3], [35, 105, 12, 5]];
  const toV = (lat, lon, rr) => { const la = lat * Math.PI / 180, lo = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(la) * Math.sin(lo) * rr, Math.sin(la) * rr, Math.cos(la) * Math.cos(lo) * rr); };
  for (const [lat, lon, spread, n] of C) for (let i = 0; i < n; i++) {
    const la = lat + (r() - 0.5) * spread * 1.2, lo = lon + (r() - 0.5) * spread * 1.6;
    const p = toV(la, lo, radius * 0.985); const b = mesh(sphere(radius * (0.09 + r() * 0.07), 14), land[i % 5 === 4 ? 2 : i % 2]);
    b.position.copy(p); b.lookAt(0, 0, 0); b.scale.z = 0.25; g.add(b);
    if (i % 2 === 0) { const L = mesh(sphere(0.014, 8), glow(5, 3.6, 1.6), { shadow: false }); L.position.copy(toV(la, lo, radius * 1.02)); L.visible = false; g.add(L); lights.push(L); }
  }
  return { group: g, lights };
}

export function textTexture(text, { font = 'Arial Rounded MT Bold', px = 96, color = '#3a2346', bg = null, pad = 40 } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  g.font = `${px}px "${font}"`; const w = Math.ceil(g.measureText(text).width) + pad * 2; const hgt = Math.ceil(px * 1.45);
  c.width = w; c.height = hgt; const g2 = c.getContext('2d');
  if (bg) { g2.fillStyle = bg; g2.fillRect(0, 0, w, hgt); }
  g2.font = `${px}px "${font}"`; g2.fillStyle = color; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(text, w / 2, hgt / 2 + px * 0.05);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { aspect: w / hgt }; return t;
}
// gold clay name tile with lettering; height in world units
export function buildTile(text, height = 0.28, { plate = '#f2b84b', ink = '#3a2346', emissive = 0.25 } = {}) {
  const tex = textTexture(text, { color: ink, px: 110 });
  const w = height * tex.userData.aspect * 0.92;
  const g = new THREE.Group();
  const mat = clay(plate, { emissive: plate, emissiveIntensity: emissive, unique: true });
  g.add(mesh(rbox(w, height, 0.07, 0.035), mat));
  g.add(mesh(new THREE.PlaneGeometry(w * 0.98, height * 0.98), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7 }), { pos: [0, 0, 0.037], shadow: false }));
  g.userData = { width: w, mat };
  return g;
}

export function buildBook() {
  const g = new THREE.Group(); const cover = clay('#7a3b4f'); const page = clay('#f6ecd6', { bump: 0.4 });
  const pc = document.createElement('canvas'); pc.width = 256; pc.height = 320; const pg = pc.getContext('2d');
  pg.fillStyle = '#f6ecd6'; pg.fillRect(0, 0, 256, 320); pg.fillStyle = 'rgba(80,60,40,0.35)';
  for (let y = 40; y < 290; y += 22) pg.fillRect(28, y, 200 - ((y * 13) % 60), 5);
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace;
  const pm = clay('#ffffff', { map: pt, bump: 0.3 });
  g.add(mesh(rbox(0.72, 0.03, 0.46, 0.012), cover, { pos: [0, 0.015, 0] }));
  for (const sx of [-1, 1]) {
    const leaf = new THREE.Group(); leaf.rotation.z = -0.12 * sx; leaf.position.y = 0.03;
    leaf.add(mesh(rbox(0.34, 0.035, 0.42, 0.01), page, { pos: [0.175 * sx, 0.02, 0] }));
    leaf.add(mesh(new THREE.PlaneGeometry(0.31, 0.39), pm, { pos: [0.175 * sx, 0.039, 0], rot: [-Math.PI / 2, 0, 0], shadow: false }));
    g.add(leaf);
  }
  return g;
}


// Luminous feathered wings (gold-white, semi-transparent), attach behind an angel's shoulders.
export function buildWings(span = 1.0) {
  const g = new THREE.Group();
  const wingShape = (scale) => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0);
    sh.bezierCurveTo(0.25 * scale, 0.45 * scale, 0.6 * scale, 0.8 * scale, 1.0 * scale, 0.95 * scale); // leading edge up to the tip
    const feathers = 5; let px = 1.0 * scale, py = 0.95 * scale;
    for (let i = 1; i <= feathers; i++) { // scalloped trailing edge = feather tips
      const u = i / feathers, nx = lerp(1.0, 0.12, u) * scale, ny = lerp(0.95, -0.55, u) * scale;
      sh.quadraticCurveTo((px + nx) / 2 + 0.12 * scale, (py + ny) / 2 - 0.1 * scale, nx, ny); px = nx; py = ny;
    }
    sh.quadraticCurveTo(0.02 * scale, -0.3 * scale, 0, 0);
    return new THREE.ShapeGeometry(sh, 24);
  };
  const layer = (scale, rgb, op, z) => { const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false });
    m.color.setRGB(...rgb); const ms = new THREE.Mesh(wingShape(scale), m); ms.position.z = z; return ms; };
  const wings = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Group();
    w.add(layer(span, [1.5, 1.35, 1.0], 0.38, 0), layer(span * 0.78, [1.8, 1.6, 1.15], 0.42, 0.005), layer(span * 0.52, [2.2, 2.0, 1.5], 0.5, 0.01));
    w.scale.x = sx; w.rotation.y = sx * 0.45; // swept back
    g.add(w); wings.push(w);
  }
  g.userData.wings = wings;
  return g;
}


// Small period clay oil lamp with flame + warm point light (carried in a hand or set down).
export function buildOilLamp(lightIntensity = 3) {
  const g = new THREE.Group();
  g.add(mesh(sphere(1, 20), clay('#b5653a'), { scale: [0.075, 0.035, 0.055] }));
  g.add(mesh(new THREE.CapsuleGeometry(0.017, 0.06, 6, 10), clay('#b5653a'), { pos: [0.075, 0.008, 0], rot: [0, 0, Math.PI / 2 - 0.3] }));
  g.add(mesh(new THREE.TorusGeometry(0.022, 0.007, 6, 14), clay('#9a5530'), { pos: [-0.075, 0.01, 0], rot: [0, Math.PI / 2, 0] }));
  const f = flame(0.75); f.position.set(0.11, 0.025, 0); g.add(f);
  const l = new THREE.PointLight(0xffa34d, lightIntensity, 6, 1.4); l.position.set(0.1, 0.2, 0.1); g.add(l);
  g.userData = { flame: f, light: l };
  return g;
}

// Generic modern phone lying on a table, with a plain screen texture (no brands).
export function buildPhone(lines) {
  const g = new THREE.Group();
  g.add(mesh(rbox(0.34, 0.03, 0.66, 0.04), clay('#26272b', { bump: 0.2 })));
  const c = document.createElement('canvas'); c.width = 340; c.height = 660; const x = c.getContext('2d');
  x.fillStyle = '#f4f1ec'; x.fillRect(0, 0, 340, 660);
  x.fillStyle = '#c9c2b8'; x.beginPath(); x.arc(170, 200, 70, 0, 7); x.fill();
  x.fillStyle = '#3a3a3a'; x.textAlign = 'center';
  lines.forEach(([txt, px, y, col]) => { x.font = `${px}px "Arial Rounded MT Bold"`; x.fillStyle = col || '#3a3a3a'; x.fillText(txt, 170, y); });
  x.fillStyle = '#3aa564'; x.beginPath(); x.arc(170, 560, 44, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  g.add(mesh(new THREE.PlaneGeometry(0.3, 0.6), new THREE.MeshBasicMaterial({ map: t }), { pos: [0, 0.017, 0], rot: [-Math.PI / 2, 0, 0], shadow: false }));
  return g;
}

export function buildChair(color = '#7a5236') {
  const g = new THREE.Group(); const m = clay(color);
  g.add(mesh(rbox(0.42, 0.05, 0.42, 0.02), m, { pos: [0, 0.45, 0] }));
  g.add(mesh(rbox(0.42, 0.5, 0.05, 0.02), m, { pos: [0, 0.72, -0.19] }));
  for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) g.add(mesh(rbox(0.045, 0.45, 0.045, 0.015), m, { pos: [x, 0.225, z] }));
  return g;
}
