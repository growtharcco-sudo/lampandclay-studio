// Clay people. buildActor(look) makes one from a plain look object (see cast.json); actor.apply(pose) sets the whole body.
import { THREE, clay, glossy, glow, blob, roll, slab, tube, turn, ring, wrap, mesh, halo, clamp, lerp, rng } from './clay.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), DOWN = V(0, -1, 0), PI = Math.PI;
const L1 = 0.25, L2 = 0.25;

// face presets: lid (-0.6 wide .. 0.9 shut), lower lid, brow height, brow tilt (+ = inner ends up), mouth
export const FACES = {
  neutral: { lid: -0.58, low: 0.8, y: 0.004, tilt: 0.2, mouth: 'flat' }, worried: { lid: -0.6, low: 0.74, y: 0.02, tilt: 0.55, mouth: 'sad' },
  shocked: { lid: -0.85, low: 1.1, y: 0.045, tilt: 0.36, mouth: 'open' }, sad: { lid: -0.32, low: 0.74, y: 0.008, tilt: 0.62, mouth: 'sad' },
  tender: { lid: -0.48, low: 0.7, y: 0.014, tilt: 0.34, mouth: 'soft' }, resolve: { lid: -0.5, low: 0.7, y: -0.004, tilt: 0.1, mouth: 'flat' },
  asleep: { lid: 0.86, low: 0.86, y: 0.004, tilt: 0.22, mouth: 'flat' }, tired: { lid: -0.2, low: 0.66, y: 0.004, tilt: 0.4, mouth: 'flat' },
  warm: { lid: -0.46, low: 0.52, y: 0.02, tilt: 0.36, mouth: 'smile' }, joy: { lid: -0.55, low: 0.5, y: 0.03, tilt: 0.25, mouth: 'smile' }, calm: { lid: -0.52, low: 0.76, y: 0.012, tilt: 0.22, mouth: 'soft' },
};

function buildHand(mat, sx) {
  const g = new THREE.Group(); g.add(blob(0.052, 0.058, 0.032, mat, { pos: [0, -0.045, 0] }));
  const fingers = [];
  for (let i = 0; i < 4; i++) { const f = new THREE.Group(); f.position.set((i - 1.5) * 0.025, -0.088, 0); const len = [0.036, 0.044, 0.042, 0.032][i];
    f.add(roll(0.0155, len, mat, { pos: [0, -len / 2, 0] })); const t = new THREE.Group(); t.position.y = -len; t.add(roll(0.0148, len * 0.75, mat, { pos: [0, -len * 0.36, 0] })); f.add(t); f.userData.tip = t; g.add(f); fingers.push(f); }
  const th = new THREE.Group(); th.position.set(-0.046 * sx, -0.03, -0.008); th.rotation.z = -0.75 * sx; th.add(roll(0.017, 0.05, mat, { pos: [0, -0.034, 0] })); g.add(th);
  g.userData.curl = (c, point) => { fingers.forEach((f, i) => { const k = point && (i === (sx > 0 ? 0 : 3)) ? 0.05 : c; f.rotation.x = k * 1.25; f.userData.tip.rotation.x = k * 1.5; }); th.rotation.x = c * 0.75; };
  return g;
}

export function buildActor(o = {}) {
  const M = { skin: clay(o.skin ?? '#a86f47', { skin: true, bump: 0.8 }), robe: clay(o.robe ?? '#8a5a34', { bump: o.robeBump ?? 1 }), trim: clay(o.trim ?? '#5b3a22'), cloth: clay(o.cloth ?? '#d9c7a3', { double: true }), hair: clay(o.hair ?? '#2b1c14', { bump: 1.4 }), cloak: clay(o.cloak ?? '#6d7f5a', { double: true }) };
  if (o.glow) for (const k of ['robe', 'cloth', 'trim', 'cloak']) M[k] = clay(o[k] ?? '#f8f2e2', { double: true, emissive: o.glowColor ?? '#ffdf9e', glow: o.glow });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const modern = o.body === 'modern';
  const r = rng(o.seed ?? 4);
  // ---- body
  let skirt = null; const legs = [];
  if (!modern) {
    const folds = (v, p) => 1 + 0.045 * (o.wings ? clamp(v * 5) : 1) * (1 - v) * Math.sin(p * 11 + 2 * Math.sin(p * 2)) ;
    skirt = wrap((v, p) => { const y = 1.15 * v, rr = lerp(0.335, 0.2, Math.pow(v, 0.8)) + 0.03 * Math.sin(v * PI) - (v > 0.86 ? (v - 0.86) * 0.85 : 0); return [rr * folds(v, p), y]; }, () => 0, M.robe, { nv: 44, up: true });
    body.add(skirt); body.add(o.wings ? ring(0.334, 0.026, M.trim, { pos: [0, 0.012, 0], rot: [PI / 2, 0, 0], amp: 0, seg: 72 }) : ring(0.333, 0.02, M.trim, { pos: [0, 0.03, 0], rot: [PI / 2, 0, 0] }));
    if (!o.wings && o.cloak) body.add(blob(0.222, 0.098, 0.165, M.robe, { pos: [0, 1.02, 0], amp: 0.003 })); // one rounded yoke across the shoulders, so the arm joints never show as balls
    if (!o.wings && o.cloak) body.add(blob(0.268, 0.105, 0.17, M.cloak, { pos: [0, 0.995, -0.045], amp: 0.003 }), blob(0.215, 0.11, 0.13, M.cloak, { pos: [0, 1.1, -0.085], amp: 0.003 })); // the cloak's lining over the shoulders: no sky between cloak and robe
    body.add(ring(0.268, 0.028, M.trim, { pos: [0, 0.7, 0], rot: [PI / 2 + 0.05, 0, 0] }), roll(0.02, 0.17, M.trim, { pos: [0.09, 0.59, 0.262], rot: [-0.1, 0, 0.08] }), roll(0.02, 0.13, M.trim, { pos: [0.045, 0.61, 0.27], rot: [-0.1, 0, -0.1] }));
    if (o.cloak) body.add(wrap((v, p) => [lerp(0.2, 0.385, Math.pow(v, 0.45)) * (1 + 0.05 * v * Math.sin(p * 9)) + 0.015, lerp(o.wings ? 1.1 : 1.17, 0.16, v)], (v) => lerp(0.62, 0.72, v), M.cloak, { hem: 0.017 }));
    if (o.wings) body.add(blob(0.225, 0.105, 0.2, M.robe, { pos: [0, 1.06, 0] }), ring(0.12, 0.035, M.trim, { pos: [0, 1.145, 0.01], rot: [PI / 2 + 0.1, 0, 0] }), roll(0.1, 0.16, M.skin, { pos: [0, 1.18, 0.01] })); // shoulders, collar and neck, so no sky shows through
    if (o.wings) { body.add(blob(0.33, 0.03, 0.33, clay('#fff8ea', { emissive: '#ffe6b8', glow: 0.5, bump: 0.3 }), { pos: [0, 0.02, 0], amp: 0, seg: 48 })); // seen from below: a closed hem in the robe's own white, with sandalled feet hanging from it
      for (const sx of [-1, 1]) { const f = new THREE.Group(); f.position.set(0.1 * sx, -0.075, 0.03); f.rotation.x = 0.55; f.add(roll(0.042, 0.1, M.skin, { pos: [0, 0.075, -0.02], rot: [-0.55, 0, 0] }), blob(0.056, 0.04, 0.11, M.skin, { pos: [0, 0.02, 0.05] }), slab(0.118, 0.022, 0.235, M.trim, { pos: [0, -0.014, 0.045] }), tube([[-0.058, 0.0, 0.06], [0, 0.066, 0.065], [0.058, 0.0, 0.06]], 0.011, M.trim)); for (let i = 0; i < 4; i++) f.add(blob(0.015, 0.015, 0.02, M.skin, { pos: [(i - 1.5) * 0.027, 0.01, 0.15 - Math.abs(i - (sx > 0 ? 0 : 3)) * 0.008], seg: 12 })); body.add(f); } }
    for (const sx of [-1, 1]) { const f = new THREE.Group(); f.visible = !o.wings; f.add(blob(0.062, 0.042, 0.115, M.skin, { pos: [0, 0.042, 0.05] }), slab(0.13, 0.026, 0.25, M.trim, { pos: [0, 0.012, 0.04] }), tube([[-0.062, 0.03, 0.06], [0, 0.092, 0.07], [0.062, 0.03, 0.06]], 0.012, M.trim), tube([[-0.06, 0.03, 0.0], [0, 0.092, 0.01], [0.06, 0.03, 0.0]], 0.012, M.trim));
      for (let i = 0; i < 4; i++) f.add(blob(0.016, 0.016, 0.02, M.skin, { pos: [(i - 1.5) * 0.029, 0.038, 0.155 - Math.abs(i - (sx > 0 ? 0 : 3)) * 0.008], seg: 12 })); root.add(f); legs.push({ foot: f, sx }); }
  } else {
    body.add(turn([[0, 0.55], [0.215, 0.55], [0.235, 0.6], [0.245, 0.72], [0.236, 0.9], [0.226, 1.03], [0.15, 1.12], [0, 1.16]], M.robe), ring(0.222, 0.027, M.trim, { pos: [0, 0.58, 0], rot: [PI / 2, 0, 0] }), ring(0.105, 0.032, M.trim, { pos: [0, 1.15, 0.01], rot: [PI / 2 + 0.12, 0, 0] }));
    if (o.stripe) for (const y of [0.78, 0.87]) body.add(ring(0.24, 0.014, clay(o.stripe), { pos: [0, y, 0], rot: [PI / 2, 0, 0] }));
    if (o.apron) body.add(wrap((v) => [0.268 - 0.004 * v, lerp(0.98, 0.5, v)], (v) => 2.1 - 0.5 * Math.min(1, v * 3), clay(o.apron, { double: true }), { hem: 0.012 }).rotateY(PI));
    const pants = clay(o.pants ?? '#3d4a63'), shoe = clay(o.shoes ?? '#5a3626');
    for (const sx of [-1, 1]) { const up = new THREE.Group(), lo = new THREE.Group(), f = new THREE.Group(); up.add(roll(0.092, 0.22, pants, { pos: [0, -0.13, 0] })); lo.add(roll(0.078, 0.2, pants, { pos: [0, -0.12, 0] })); f.add(blob(0.072, 0.052, 0.125, shoe, { pos: [0, 0.045, 0.045] }), slab(0.145, 0.026, 0.255, M.trim, { pos: [0, 0.014, 0.045] })); root.add(up, lo, f); legs.push({ up, lo, foot: f, sx }); }
  }
  // ---- head
  const head = new THREE.Group(); head.position.set(0, 1.42, 0.02); body.add(head); if (o.headScale) head.scale.setScalar(o.headScale);
  body.add(roll(0.078, 0.14, M.skin, { pos: [0, 1.18, 0.01] }));
  const long = o.faceLong ?? 1; { const sk = blob(0.232, 0.272 * long, 0.235, M.skin, { seg: 56, amp: 0.006, freq: 4, seed: 11 }), p = sk.geometry.getAttribute('position'); // one skull with a soft jaw, no seam
    for (let i = 0; i < p.count; i++) { const k = clamp(-p.getY(i) / (0.27 * long)), q = Math.sin(Math.min(1, k * 1.15) * PI * 0.62); p.setX(i, p.getX(i) * (1 + 0.1 * q)); p.setZ(i, p.getZ(i) * (1 + 0.08 * q) + 0.018 * q); } sk.geometry.computeVertexNormals(); head.add(sk); }
  for (const sx of [-1, 1]) if (!o.covering && !['waves', 'long'].includes(o.hairStyle)) head.add(blob(0.034, 0.062, 0.045, M.skin, { pos: [0.232 * sx, -0.005, 0.0] }));
  for (const sx of [-1, 1]) if (o.cheek !== 0) head.add(blob(0.07 * (o.cheek ?? 1), 0.056 * (o.cheek ?? 1), 0.034, M.skin, { pos: [0.118 * sx, -0.066, 0.183], rot: [0.1, 0.45 * sx, 0] }));
  const ns = o.nose ?? 1; head.add(blob(0.04 * ns, 0.07 * ns, 0.04 * ns, M.skin, { pos: [0, 0.005, 0.245] }), blob(0.05 * ns, 0.042 * ns, 0.05 * ns, M.skin, { pos: [0, -0.046, 0.262] }));
  const skullZ = (x, y) => { const q = Math.sqrt(Math.max(0.05, 1 - (y / (0.272 * long)) ** 2)); return 0.235 * q * Math.sqrt(Math.max(0.05, 1 - (x / (0.232 * q)) ** 2)); }; // the forehead's own surface: eyebrows are pressed onto it
  const er = o.eye ?? 0.066, eyes = [];
  const white = glossy('#f7f1e6', 0.22), iris = glossy(o.iris ?? '#4a2c18', 0.15), pupil = glossy('#0d0907', 0.1), glint = glow(1.6, 1.6, 1.55);
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(0.088 * sx, 0.048, 0.183); const ball = new THREE.Group();
    const cap = (rr, th, m) => { const g = new THREE.SphereGeometry(rr, 28, 10, 0, PI * 2, 0, th); g.rotateX(PI / 2); return mesh(g, m, { shadow: false }); };
    ball.add(mesh(new THREE.SphereGeometry(er, 32, 24), white, { shadow: false }), cap(er * 1.015, 0.5, iris), cap(er * 1.03, 0.27, pupil)); e.add(ball, mesh(new THREE.SphereGeometry(er * 0.12, 10, 8), glint, { pos: [er * 0.3, er * 0.38, er * 0.93], shadow: false }));
    const dome = (up) => { const g = new THREE.SphereGeometry(er * 1.11, 30, 12, 0, PI * 2, up ? 0 : PI / 2, PI / 2); return mesh(g, clay(o.lidColor ?? o.skin ?? '#a86f47', { skin: true, bump: 0.5, double: true })); };
    const up = new THREE.Group(), lo = new THREE.Group(); up.add(dome(true), ring(er * 1.11, 0.0065, M.skin, { rot: [PI / 2, 0, 0], seg: 30 })); lo.add(dome(false), ring(er * 1.1, 0.0055, M.skin, { rot: [PI / 2, 0, 0], seg: 30 }));
    if (o.lashes) up.add(ring(er * 1.13, 0.0052, clay('#1c120d'), { rot: [PI / 2 + 0.05, 0, 0], seg: 30 }));
    e.add(up, lo); head.add(e);
    const brow = new THREE.Group(); brow.position.set(0.092 * sx, 0.14, o.browZ ?? 0.214); const bm = o.brow ? clay(o.brow) : M.hair, bt = o.browThick ?? 0.0165; brow.add(tube([-0.044, -0.022, 0, 0.022, 0.044].map((d) => [d * sx, 0.012 - 9 * d * d, skullZ(0.092 + d, 0.14) - skullZ(0.092, 0.14)]), bt, bm)); head.add(brow);
    eyes.push({ ball, up, lo, brow, sx });
  }
  const lip = clay(o.lip ?? '#8a4636', { skin: true }), mouths = {}, MY = -0.135, MZ = 0.229;
  const mk = (n, pts, rr = 0.0105) => { const g = new THREE.Group(); g.add(tube(pts, rr, lip, { seg: 20 })); g.position.set(0, MY, MZ); head.add(g); mouths[n] = g; };
  mk('flat', [[-0.05, 0, -0.012], [0, 0.002, 0.006], [0.05, 0, -0.012]]); mk('smile', [[-0.062, 0.018, -0.02], [-0.03, -0.006, 0], [0, -0.013, 0.006], [0.03, -0.006, 0], [0.062, 0.018, -0.02]]);
  mk('soft', [[-0.042, 0.008, -0.014], [-0.02, -0.003, 0.002], [0, -0.006, 0.006], [0.02, -0.003, 0.002], [0.042, 0.008, -0.014]], 0.0095); mk('sad', [[-0.05, -0.014, -0.014], [0, 0.007, 0.006], [0.05, -0.014, -0.014]]); { const g = new THREE.Group(); g.position.set(0, MY - 0.005, MZ + 0.001); g.add(blob(0.027, 0.03, 0.016, clay('#3a1512')), ring(0.029, 0.009, lip, { scale: [1, 1.1, 1] })); head.add(g); mouths.open = g; }
  // ---- hair, beard, covering
  if (o.beard) { const b = o.beard === 'full' ? 1 : 0.45;
    head.add(wrap((v, p) => { const q = p > PI ? p - 2 * PI : p, a = Math.abs(q), top = lerp(-0.095, 0.03, clamp((a - 0.35) / 1.1)), bot = lerp(-0.275 - 0.12 * b, -0.17, clamp(a / 1.75)), y = lerp(top, bot, v), sk = 0.236 * Math.sqrt(Math.max(0.12, 1 - (y / 0.3) ** 2)); const t = Math.pow(Math.sin(Math.min(1, v * 0.94 + 0.03) * PI), 0.55) * (1 - 0.75 * clamp((a - 0.7) / 0.6)); const back = clamp((a - 1.25) / 0.25); return [(sk + (0.016 + 0.03 * b) * t * (1 - back) + 0.007 * t * Math.sin(q * 26 + y * 18)) * (1 + 0.07 * (1 - back) - 0.16 * back), y, 0.012 + 0.03 * v]; }, () => 0, M.hair, { nu: 130, nv: 22, amp: 0.004 }));
    for (const sx of [-1, 1]) head.add(tube([[-0.004 * sx, -0.09, 0.264], [0.045 * sx, -0.1, 0.252], [0.088 * sx, -0.128, 0.215]], 0.0185, M.hair));
  }
  const strands = (n, f) => { for (let i = 0; i < n; i++) f(i, r); };
  if (o.hairStyle === 'short') { head.add(blob(0.265, 0.262, 0.235, M.hair, { pos: [0, 0.03, -0.045], amp: 0.004 })); head.add(wrap((v, p) => { const th = v * 1.75; return [0.258 * Math.sin(th) + 0.006 * Math.sin(p * 17), 0.292 * Math.cos(th)]; }, (v) => (v < 0.5 ? 0 : 1.25 * Math.sqrt(clamp((v - 0.5) / 0.12))), M.hair, { hem: 0.014, amp: 0.012 })); strands(13, (i) => head.add(roll(0.026, 0.085, M.hair, { pos: [(i - 6) * 0.029, 0.262 - Math.abs(i - 6) * 0.009, 0.09 + (i % 3) * 0.016], rot: [1.15, 0, (i - 6) * 0.07 + 0.2] }))); }
  if (o.hairStyle === 'curls') head.add(wrap((v) => { const th = v * 2.0; return [0.25 * Math.sin(th), 0.284 * Math.cos(th), -0.008]; }, (v) => (v < 0.44 ? 0 : 1.25 * Math.sqrt(clamp((v - 0.44) / 0.12))), M.hair, { hem: 0.016, amp: 0.012 }));
  if (o.hairStyle === 'curls') strands(150, (i, q) => { const a = i * 2.39996, t = Math.acos(1 - 1.36 * (i + 0.5) / 150), x = Math.sin(t) * Math.sin(a), z = Math.sin(t) * Math.cos(a); if (z > 0.35 && t > 0.95) return; head.add(blob(0.05, 0.048, 0.05, M.hair, { pos: [x * 0.235, Math.cos(t) * 0.265 + 0.005, z * 0.225 - 0.01], seg: 14 })); });
  if (o.hairStyle === 'bun' || o.hairStyle === 'long') { head.add(wrap((v, p) => { const th = v * (o.hairStyle === 'long' ? 1.7 : 1.95); const d = o.hairStyle === 'long' ? clamp((v - 0.75) * 4) : 0; return [0.26 * Math.sin(Math.min(th, 1.6)) + 0.006 * Math.sin(p * 21) + 0.03 * d, 0.29 * Math.cos(th) - 0.24 * d]; }, (v) => (v < 0.46 ? 0 : 1.12 * Math.sqrt(clamp((v - 0.46) / 0.14))), M.hair, { hem: 0.017, amp: 0.008 })); if (o.hairStyle === 'bun') head.add(blob(0.095, 0.085, 0.09, M.hair, { pos: [0, 0.3, -0.09] }), ring(0.06, 0.017, clay(o.trim ?? '#b5653a'), { pos: [0, 0.255, -0.07], rot: [1.15, 0, 0] })); }
  if (o.hairStyle === 'beanie') { head.add(turn([[0.262, 0.1], [0.262, 0.17], [0.235, 0.25], [0.15, 0.325], [0, 0.35]], clay(o.hat ?? '#c8452f')), ring(0.256, 0.034, clay(o.hatTrim ?? '#e9c46a'), { pos: [0, 0.125, 0], rot: [PI / 2 - 0.08, 0, 0] }), blob(0.052, 0.05, 0.052, clay(o.hatTrim ?? '#e9c46a'), { pos: [0, 0.365, 0] })); for (const sx of [-1, 1]) head.add(blob(0.03, 0.06, 0.06, M.hair, { pos: [0.225 * sx, 0.045, -0.02] })); }
  if (o.hairStyle === 'waves') { head.add(wrap((v, p) => { const th = Math.min(1.6, v * 2.4), d = clamp((v - 0.62) / 0.38); return [0.262 * Math.sin(th) + 0.012 * Math.sin(v * 20) * d + 0.005 * Math.sin(p * 19), 0.292 * Math.cos(th) - 0.4 * d]; }, (v) => (v < 0.29 ? 0 : 1.1 * Math.sqrt(clamp((v - 0.29) / 0.12))), M.hair, { hem: 0.02, amp: 0.006 })); }
  if (o.covering) { const veil = o.covering === 'veil', drop = veil ? 0.62 : 0.34;
    head.add(wrap((v, p) => { const k = 0.62, th = Math.min(1, v / k) * 1.62, d = clamp((v - k) / (1 - k)); const back = 0.5 - 0.5 * Math.cos(p); return [0.272 * Math.sin(th) + 0.095 * Math.pow(d, 0.8) + 0.013 * d * Math.sin(p * 10), 0.305 * Math.cos(th) - drop * d * (0.8 + 0.35 * back), -0.018 - 0.02 * d]; }, (v) => (v < 0.315 ? 0 : (veil ? 1.0 : 1.12) * Math.sqrt(clamp((v - 0.315) / 0.2)) - (veil ? 0.28 : 0) * clamp((v - 0.62) / 0.38)), M.cloth, { hem: 0.0155, nv: 50, hemMat: o.hem ? clay(o.hem) : undefined }));
    if (veil) head.add(wrap((v, p) => [0.24 * Math.sin(0.55 + v * 1.0) + 0.002, 0.277 * Math.cos(0.55 + v * 1.0)], (v) => (v < 0.04 ? 0 : 1.02 * Math.sqrt(clamp((v - 0.04) / 0.4))), M.hair, { amp: 0.002 })); // a little dark hair inside the veil
    if (o.band) head.add(ring(0.243, 0.0185, clay(o.band), { pos: [0, 0.158, -0.018], rot: [PI / 2 - 0.1, 0, 0] }), ring(0.224, 0.016, clay(o.band), { pos: [0, 0.192, -0.018], rot: [PI / 2 - 0.1, 0, 0] }));
  }
  if (o.glasses) { const gm = glossy('#2d2320', 0.3); for (const sx of [-1, 1]) head.add(mesh(new THREE.TorusGeometry(0.082, 0.0075, 8, 32), gm, { pos: [0.092 * sx, 0.04, 0.262] }), tube([[0.17 * sx, 0.05, 0.25], [0.235 * sx, 0.06, 0.12], [0.24 * sx, 0.04, 0]], 0.0065, gm)); head.add(tube([[-0.014, 0.05, 0.266], [0, 0.058, 0.275], [0.014, 0.05, 0.266]], 0.007, gm)); }
  // ---- arms
  const arms = {}; const sleeve = (rt, rb, len, m) => mesh(new THREE.CylinderGeometry(rt, rb, len, 22, 6).translate(0, -len / 2, 0), m);
  for (const [k, sx] of [['R', -1], ['L', 1]]) { const up = new THREE.Group(), lo = new THREE.Group(), wr = new THREE.Group(); const sm = modern ? M.robe : (o.sleeve ? clay(o.sleeve) : M.robe);
    if (modern || o.wings || o.cloak) up.add(roll(0.07, L1 - 0.02, sm, { pos: [0, -L1 / 2, 0] }), blob(0.078, 0.078, 0.074, sm, { pos: [0, -0.008, 0] }));
    else up.add(turn([[0, 0.092], [0.035, 0.086], [0.066, 0.066], [0.087, 0.034], [0.094, -0.005], [0.092, -0.05], [0.084, -0.11], [0.075, -0.17], [0.07, -L1], [0.05, -L1 - 0.03], [0, -L1 - 0.04]], sm)); // one tapered sleeve from shoulder to elbow, sunk into the robe: no yoke, ball or seam from any side
    if (o.cloak && !modern && !o.wings) up.add(turn([[0, 0.1], [0.04, 0.094], [0.074, 0.072], [0.097, 0.036], [0.105, -0.01], [0.104, -0.07], [0.098, -0.14], [0.091, -0.2], [0.087, -L1], [0.07, -L1 - 0.045], [0.035, -L1 - 0.066], [0, -L1 - 0.07]], M.cloak)); // the cloak's own sleeve, one smooth piece from shoulder to elbow; the robe's sleeve comes out below it
    if (modern) lo.add(roll(0.06, L2 - 0.07, sm, { pos: [0, -L2 / 2 + 0.03, 0] }), ring(0.052, 0.02, M.trim, { pos: [0, -L2 + 0.035, 0], rot: [PI / 2, 0, 0] }));
    else lo.add(blob(0.07, 0.07, 0.07, sm), turn([[0, 0.01], [0.066, 0], [0.07, -0.1], [0.072, -0.205], [0.064, -0.216], [0.04, -0.212], [0, -0.2]], sm), ring(0.06, 0.017, M.trim, { pos: [0, -0.208, 0], rot: [PI / 2, 0, 0] }));
    if (!modern) lo.add(blob(0.082, 0.02, 0.082, sm, { pos: [0, -0.2, 0] })); lo.add(roll(modern ? 0.036 : 0.031, modern ? 0.07 : 0.1, M.skin, { pos: [0, -L2 + (modern ? 0.02 : 0.075), 0] })); const hand = buildHand(M.skin, sx); wr.add(hand); if (o.handScale) wr.scale.setScalar(o.handScale); root.add(up, lo, wr); arms[k] = { up, lo, wr, hand, sx }; }
  // ---- wings (angels)
  const wings = []; if (o.wings) for (const sx of [-1, 1]) { const w = new THREE.Group(); w.position.set(0.1 * sx, 1.0, -0.19); const fm = clay('#fff6df', { emissive: '#ffd98a', glow: 0.42 }), fm2 = clay('#ffe9b8', { emissive: '#ffc765', glow: 0.5 });
    const edge = (u) => [0.06 + 0.5 * u + 0.06 * Math.sin(u * PI), 0.02 + 0.78 * Math.sin(u * 1.75)];
    w.add(tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => { const [x, y] = edge(u); return [x * sx, y, 0.04]; }), 0.05, fm2));
    for (let row = 0; row < 3; row++) { const n = 10 - row; for (let i = 0; i < n; i++) { const u = i / (n - 1), [x, y] = edge(u), len = (0.52 + 0.5 * Math.sin(u * 2.3)) * (1 - row * 0.3), a = lerp(0.06, 1.15, u * u * 0.6 + u * 0.4); const f = new THREE.Group(); f.position.set(sx * x, y, row * 0.028); f.rotation.z = sx * a; f.add(blob(0.066, len / 2, 0.019, row === 1 ? fm2 : fm, { pos: [0, -len / 2, 0], seg: 18 })); w.add(f); } }
    body.add(w); wings.push({ g: w, sx }); }
  const limb = (g, a, b) => { g.position.copy(a); g.quaternion.setFromUnitVectors(DOWN, b.clone().sub(a).normalize()); };
  const ik = (S, T, l1, l2, pole) => { const d = T.clone().sub(S); let D = d.length(); const mx = (l1 + l2) * 0.999; if (D > mx) { T = S.clone().add(d.multiplyScalar(mx / D)); D = mx; } const dir = T.clone().sub(S).normalize(), a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize(); return [S.clone().addScaledVector(dir, a).addScaledVector(p, h), T]; };
  const hb = head.position.clone();
  const actor = { group: root, body, head, eyes, arms, wings, look: o, modern, anchors: { head, handR: arms.R.wr, handL: arms.L.wr, body },
    // pose: everything optional. hands/feet are in the actor's own space (x: +left side, y up, z forward)
    apply(p = {}) {
      const sq = p.squash ?? 0, h = p.height ?? 1; root.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0); root.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0, 'YXZ');
      const s = o.size ?? 1; root.scale.setScalar(s); body.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); body.position.set(0, p.bob ?? 0, 0); body.rotation.set(p.lean ?? 0, p.twist ?? 0, p.sway ?? 0);
      if (!modern) { skirt.scale.y = 1; body.scale.y *= h; head.scale.y = (o.headScale ?? 1) / h; head.position.y = 1.15 + (hb.y - 1.15) / h; } else { const drop = (1 - h) * 0.56; body.position.y -= drop; }
      const H = p.head ?? [0, 0, 0]; head.rotation.set(H[0], H[1], H[2] ?? 0, 'YXZ');
      const f = typeof p.face === 'object' ? p.face : FACES[p.face ?? 'neutral'], gz = p.gaze ?? [0, 0], bl = clamp(p.blink ?? 0);
      for (const e of eyes) { e.ball.rotation.set(clamp(gz[1], -0.5, 0.42), clamp(gz[0], -0.6, 0.6), 0); e.up.rotation.x = lerp(f.lid + gz[1] * 0.22, 0.84, bl); e.ball.parent.children[1].visible = e.up.rotation.x < -0.3; e.lo.rotation.x = lerp(f.low, 0.86, bl); e.brow.position.y = (o.browY ?? 0.14) + f.y - 0.012 * bl; e.brow.position.z = o.browZ ?? skullZ(0.092, e.brow.position.y) + 0.007; e.brow.rotation.z = -e.sx * f.tilt; }
      for (const k in mouths) mouths[k].visible = k === (p.mouth ?? f.mouth) && !(o.beard === 'full' && k === 'flat');
      body.updateMatrix(); root.updateMatrixWorld(true);
      for (const k of ['R', 'L']) { const a = arms[k], S = V((modern || o.wings ? 0.19 : o.cloak ? 0.222 : 0.172) * a.sx, modern || o.wings ? 1.05 : 0.995, 0).applyMatrix4(body.matrix); let t = p.hands?.[k] ?? [0.3 * a.sx, 0.62 * (modern ? 1 : h) + (modern ? -(1 - h) * 0.56 : 0), 0.08]; if (o.cloak && !modern && t[1] < 0.9) { const q = Math.hypot(t[0], t[2]), an = Math.abs(Math.atan2(t[0], t[2])); if (an > 0.6 && q < 0.46) { t = [t[0] * 0.46 / q, t[1], t[2] * 0.46 / q]; } } // hands hang outside the cloak, never inside it
        const [E, T] = ik(S, V(...t), L1, L2, V(0.75 * a.sx, -0.6, -0.55)); limb(a.up, S, E); limb(a.lo, E, T); a.wr.position.copy(T); const hr = p.handRot?.[k]; if (hr) a.wr.rotation.set(...hr, 'YXZ'); else a.wr.quaternion.copy(a.lo.quaternion); a.hand.userData.curl(p.curl?.[k] ?? 0.28, p.point === k); }
      for (const l of legs) { const ft = p.feet?.[l.sx > 0 ? 'L' : 'R'] ?? [0.105 * l.sx, 0, modern ? 0 : 0.245]; l.foot.position.set(...ft); l.foot.rotation.x = ft[3] ?? 0; if (modern) { const S = V(0.105 * l.sx, 0.56 - (1 - h) * 0.56 + (p.bob ?? 0), 0), [K, T] = ik(S, V(ft[0], ft[1] + 0.07, ft[2] - 0.01), 0.265, 0.25, V(0.1 * l.sx, 0, 1)); limb(l.up, S, K); limb(l.lo, K, T); } }
      const wv = p.wing ?? 0; wings.forEach((w) => { w.g.rotation.set(0, w.sx * (0.28 + wv * 0.4), w.sx * wv * 0.18); });
      root.updateMatrixWorld(true);
    } };
  if (o.glow) { const hl = halo(3.2, 'rgba(255,226,160,.55)'); hl.position.set(0, 1.25, -0.5); root.add(hl); actor.halo = hl; }
  actor.apply(); return actor;
}

export function buildBaby() { // newborn, wrapped, asleep; peaceful and simple
  const g = new THREE.Group(), cloth = clay('#f4ecdc'), band = clay('#e2d3b6'), skin = clay('#b07a52', { skin: true, bump: 0.5 });
  g.add(mesh(new THREE.SphereGeometry(1, 34, 24).scale(0.098, 0.2, 0.09), cloth, { pos: [0, -0.1, 0] }));
  for (let i = 0; i < 4; i++) { const y = -0.02 - i * 0.052, k = Math.sqrt(Math.max(0.1, 1 - ((y + 0.1) / 0.2) ** 2)); g.add(ring(0.0965 * k, 0.0065, band, { pos: [0, y, 0], rot: [PI / 2 + 0.2 * (i % 2 ? 1 : -1), 0, 0], scale: [1, 0.94, 1] })); }
  const h = new THREE.Group(); h.position.set(0, 0.115, 0.005); g.add(h); h.add(blob(0.082, 0.086, 0.08, skin, { amp: 0.002 }));
  h.add(wrap((v, p) => [0.094 * Math.sin(v * 2.2) + 0.002, 0.099 * Math.cos(v * 2.2), -0.004], (v) => 1.0 * Math.sqrt(clamp((v - 0.36) / 0.28)), clay('#f4ecdc', { double: true }), { hem: 0.008, amp: 0.002 }));
  for (const sx of [-1, 1]) h.add(tube([[0.015 * sx, 0.006, 0.0765], [0.029 * sx, -0.0015, 0.0765], [0.043 * sx, 0.006, 0.0695]], 0.0028, clay('#4a2c1c')), blob(0.015, 0.012, 0.008, clay('#c98464', { skin: true }), { pos: [0.044 * sx, -0.021, 0.063], seg: 12 }), blob(0.013, 0.0035, 0.004, clay('#3a2418'), { pos: [0.03 * sx, 0.03, 0.071], seg: 10 }));
  h.add(blob(0.0125, 0.011, 0.012, skin, { pos: [0, -0.012, 0.083], seg: 12 }), tube([[-0.014, -0.033, 0.073], [0, -0.0375, 0.0765], [0.014, -0.033, 0.073]], 0.0032, clay('#a4584a')));
  return g;
}
