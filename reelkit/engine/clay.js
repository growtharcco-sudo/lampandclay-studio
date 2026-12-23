// The clay look: material, lumpy geometry and small building blocks. Every number that decides the look comes from the
// style file (styles/*.json -> "clay"), so a new look never needs a code change.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// smooth 3D value noise (JS side, for real bumps in the silhouette)
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  const c = (a, b, d) => h3(xi + a, yi + b, zi + d);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}

export const look = { bump: 1, lumps: 0.011, roughness: 0.58, coat: 0.22, coatRoughness: 0.5, prints: 1, boil: 1, mottling: 0.1 };
export const uBoil = { value: 0 }, uBump = { value: 1 }, uPrints = { value: 1 }, uMottle = { value: 0.1 };
export function setClayLook(o = {}) { Object.assign(look, o); uBump.value = look.bump; uPrints.value = look.prints; uMottle.value = look.mottling; }

const GLSL = /* glsl */`
varying vec3 vObj; uniform mat3 normalMatrix; uniform float uBoil, uBump, uPrints, uMottle, uAmt;
float ch(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float cn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(ch(i), ch(i+vec3(1,0,0)), f.x), mix(ch(i+vec3(0,1,0)), ch(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(ch(i+vec3(0,0,1)), ch(i+vec3(1,0,1)), f.x), mix(ch(i+vec3(0,1,1)), ch(i+vec3(1,1,1)), f.x), f.y), f.z); }
float cH(vec3 p, float fade){
  float l = cn(p*7.)*.020 + cn(p*17.+3.)*.0062;                    // thumb dents
  float s = cn(vec3(p.x*26., p.y*9., p.z*26.)+9.)*.0014;           // tool strokes
  float m = smoothstep(.56,.74, cn(p*8.+21.));                     // fingerprint patches
  float w = cn(p*9.+5.)*26. + p.y*300. + (p.x-p.z)*130.;
  return l + s + sin(w)*.00042*m*fade*uPrints + cn(p*95.)*.0005*fade; }
`;

const cache = new Map();
export function clay(color = '#b5653a', o = {}) {
  const key = color + JSON.stringify(o); if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? look.roughness, metalness: 0, clearcoat: o.coat ?? look.coat, clearcoatRoughness: look.coatRoughness,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide, emissive: o.emissive ?? '#000000', emissiveIntensity: o.glow ?? 0,
    sheen: o.skin ? 0.5 : 0.25, sheenColor: new THREE.Color(o.skin ? '#ff8a5c' : color), sheenRoughness: 0.55, transparent: !!o.opacity, opacity: o.opacity ?? 1 });
  const amt = { value: o.bump ?? 1 }, grain = { value: o.grain ?? 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBoil, uBump, uPrints, uMottle, uAmt: amt, uGrain: grain });
    s.vertexShader = 'varying vec3 vObj; uniform float uGrain;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position * uGrain;');
    s.fragmentShader = GLSL + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1. + uMottle * (cn(vObj*5.+2.) + .5*cn(vObj*23.) - .75);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vObj + uBoil*vec3(.37,.11,.23); float fd = 1. - smoothstep(.0015, .0075, length(fwidth(vObj))); float e = .0035, h0 = cH(q,fd);
          vec3 g = (vec3(cH(q+vec3(e,0,0),fd), cH(q+vec3(0,e,0),fd), cH(q+vec3(0,0,e),fd)) - h0)/e;
          vec3 gv = normalMatrix * g; vec3 nn = normal - uBump*uAmt*1.5*(gv - dot(gv,normal)*normal); normal = dot(nn,nn) > 1e-8 ? normalize(nn) : vec3(0.,0.,1.); }`);
  };
  m.customProgramCacheKey = () => 'reelkit-clay';
  cache.set(key, m); return m;
}
export const glossy = (color, rough = 0.18) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.8, clearcoatRoughness: 0.15 });
export const glow = (r, g, b) => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(r, g, b); return m; };

// weld first, then push vertices in and out along the shared normal, so silhouettes are hand-rolled and no seam opens up
export function sculpt(geo, amp = look.lumps, freq = 5.5, seed = 0) {
  for (const k of ['uv', 'normal']) if (geo.getAttribute(k)) geo.deleteAttribute(k);
  const g = mergeVertices(geo, 1e-4); g.computeVertexNormals(); if (!amp) return g;
  const n0 = g.getAttribute('normal'), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = amp * (noise3(x * freq + seed, y * freq + seed * 1.7, z * freq) + 0.45 * noise3(x * freq * 2.3, y * freq * 2.3 + seed, z * freq * 2.3));
    p.setXYZ(i, x + n0.getX(i) * d, y + n0.getY(i) * d, z + n0.getZ(i) * d);
  }
  g.computeVertexNormals(); return g;
}
export function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat); if (o.pos) m.position.set(...o.pos); if (o.rot) m.rotation.set(...o.rot);
  if (o.scale) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale);
  m.castShadow = o.shadow !== false; m.receiveShadow = true; if (o.name) m.name = o.name; return m;
}
let sd = 1; const S = (o) => o?.seed ?? (sd += 3.7);
// building blocks: size is baked into the geometry so the clay grain keeps one scale everywhere
export const blob = (rx, ry, rz, mat, o = {}) => { const g = new THREE.SphereGeometry(1, o.seg ?? 28, Math.round((o.seg ?? 28) * 0.7)); g.scale(rx, ry, rz); return mesh(sculpt(g, o.amp ?? Math.min(look.lumps, Math.min(rx, ry, rz) * 0.07), o.freq ?? 5.5, S(o)), mat, o); };
export const roll = (r, len, mat, o = {}) => mesh(sculpt(new THREE.CapsuleGeometry(r, len, 8, o.seg ?? 14), o.amp ?? Math.min(look.lumps, r * 0.09), o.freq ?? 7, S(o)), mat, o);
export const slab = (w, h, d, mat, o = {}) => mesh(sculpt(new RoundedBoxGeometry(w, h, d, o.div ?? 5, o.r ?? Math.min(w, h, d) * 0.28), o.amp ?? Math.min(look.lumps, Math.min(w, h, d) * 0.08), o.freq ?? 4, S(o)), mat, o);
export const tube = (pts, r, mat, o = {}) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), !!o.closed); return mesh(sculpt(new THREE.TubeGeometry(c, o.seg ?? Math.max(16, pts.length * 5), r, 9, !!o.closed), o.amp ?? r * 0.1, 8, S(o)), mat, o); };
export const turn = (profile, mat, o = {}) => mesh(sculpt(new THREE.LatheGeometry(smoothProfile(profile[0][1] > profile.at(-1)[1] ? profile.slice().reverse() : profile), o.seg ?? 48), o.amp ?? look.lumps, 4.5, S(o)), mat, o);
export const ring = (R, r, mat, o = {}) => mesh(sculpt(new THREE.TorusGeometry(R, r, 10, o.seg ?? 44, o.arc ?? Math.PI * 2), o.amp ?? r * 0.12, 6, S(o)), mat, o);
const smoothProfile = (p) => new THREE.SplineCurve(p.map((q) => new THREE.Vector2(q[0], q[1]))).getPoints(p.length * 7).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));

// one generator for anything wrapped round an axis with an opening at the front (+z): cloaks, veils, head cloths, beards.
// at(v, phi) -> [radius, y, zShift]; open(v) -> half width of the opening in radians
export function wrap(at, open, mat, o = {}) {
  const nu = o.nu ?? 72, nv = o.nv ?? 36, pos = [], idx = [], edgeL = [], edgeR = [];
  for (let j = 0; j <= nv; j++) { const v = j / nv, w = open(v);
    for (let i = 0; i <= nu; i++) { const phi = w + (i / nu) * (Math.PI * 2 - 2 * w), [r, y, zs = 0] = at(v, phi); const P = [Math.sin(phi) * r, y, Math.cos(phi) * r + zs]; pos.push(...P); if (w > 0.02) { if (i === 0) edgeR.push(P); if (i === nu) edgeL.push(P); } }
    if (j < nv) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; o.up ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const grp = new THREE.Group(); grp.add(mesh(sculpt(g, o.amp ?? look.lumps * 0.7, 5, S(o)), mat));
  if (o.hem) { const pts = [...edgeL.slice().reverse(), ...edgeR].filter((_, i, a) => i % 2 === 0 || i === a.length - 1); if (pts.length > 3) grp.add(tube(pts, o.hem, o.hemMat ?? mat, { seg: 90 })); }
  return grp;
}
export const gradient = (stops, w = 8, h = 512) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([p, col]) => g.addColorStop(p, col)); x.fillStyle = g; x.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
export function halo(size, inner, outer = 'rgba(0,0,0,0)') { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); s.userData.fx = true; return s; }
export { THREE };
