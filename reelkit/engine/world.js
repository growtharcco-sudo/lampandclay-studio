// The "clay world" format: one small planet, one camera, no cuts. A story module (videos/<id>/story.js) puts things on the
// planet and writes camera keys; everything here is reusable. Characters move on twos, the camera on every frame.
import { THREE, clay, glow, blob, roll, sculpt, mesh, halo, setClayLook, uBoil, clamp, lerp, smooth, noise3, rng } from './clay.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js'; import { Font } from 'three/addons/loaders/FontLoader.js'; import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { createStage, W, H } from './stage.js'; import { buildActor } from './actors.js'; import { pose, snap } from './motion.js';
const D = Math.PI / 180, K = new URL('../', import.meta.url).pathname, J = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error('missing ' + u); return r.json(); };

// many little clay parts -> one mesh per material, so a whole village costs a few draw calls
export function bake(obj) {
  obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), by = new Map(), out = new THREE.Group();
  obj.traverse((o) => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); });
  for (const [m, gs] of by) { const x = new THREE.Mesh(mergeGeometries(gs), m); x.castShadow = !m.isMeshBasicMaterial; x.receiveShadow = true; out.add(x); } return out;
}
// sky and light by name; the player blends from one to the next
export const PHASES = {
  dawn: { sky: ['#3a5fc0', '#f29a9a', '#ffd9a0'], key: '#ffd9a8', i: 3.4, rim: '#ff9aa8', ri: 1.6, hemi: ['#a9c4ff', '#d09070'], hi: 0.9, env: 0.42, stars: 0, win: 0, exp: 1.0 },
  day: { sky: ['#1593b8', '#69d0d4', '#fbeec0'], key: '#ffeac2', i: 3.7, rim: '#bff4ff', ri: 1.1, hemi: ['#a8e6f5', '#c79a62'], hi: 0.95, env: 0.46, stars: 0, win: 0, exp: 1.0 },
  sunset: { sky: ['#4b3fa8', '#ee6f7c', '#ffc163'], key: '#ffae6a', i: 3.8, rim: '#ff6f91', ri: 2.4, hemi: ['#a78be0', '#b8704a'], hi: 0.85, env: 0.36, stars: 0.15, win: 0.5, exp: 1.02 },
  dusk: { sky: ['#1a1f63', '#6a4ba6', '#e88a8a'], key: '#c9b4ff', i: 2.3, rim: '#ff9a8a', ri: 1.8, hemi: ['#6d78d8', '#6a4a5a'], hi: 0.95, env: 0.32, stars: 0.6, win: 1, exp: 1.08 },
  night: { sky: ['#070b33', '#1c2f7c', '#4a5cb4'], key: '#b8caff', i: 2.2, rim: '#6f9bff', ri: 2.2, hemi: ['#5470d8', '#33305a'], hi: 0.95, env: 0.28, stars: 1, win: 1, exp: 1.12 },
  glory: { sky: ['#4a2f96', '#e58a5e', '#ffe39a'], key: '#ffe3a0', i: 2.7, rim: '#ffd27a', ri: 3, hemi: ['#ffd9a0', '#8a5a7a'], hi: 0.7, env: 0.3, stars: 0.8, win: 1, exp: 0.86 },
};
export async function loadFont(f) { return new Font(new TTFLoader().parse(await (await fetch(K + f)).arrayBuffer())); }
// one clay word; letters are separate so they can pop, fly or fall one by one. Width 1 = the word's full width.
export function clayWord(font, text, color, o = {}) {
  const g = new THREE.Group(), m = clay(color, { coat: 0.5, bump: 0.3, grain: 0.3, ...(o.glow ? { emissive: color, glow: o.glow } : {}) }); let x = 0; g.userData.letters = [];
  [...text].forEach((ch, n) => { if (ch === ' ') { x += 0.32; return; } const ge = new TextGeometry(ch, { font, size: 1, depth: o.depth ?? 0.2, curveSegments: 9, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.1, bevelSegments: 6 }); ge.computeBoundingBox(); const b = ge.boundingBox, w = b.max.x - b.min.x; ge.translate(-(b.min.x + b.max.x) / 2, 0, 0);
    const l = new THREE.Group(); l.add(mesh(sculpt(ge, 0.012, 2.4, n * 3), m)); l.position.x = x + w / 2; l.rotation.z = 0.05 * Math.sin(n * 3.3 + 1); l.userData.home = l.position.clone(); g.add(l); g.userData.letters.push(l); x += w + 0.06; });
  for (const l of g.userData.letters) { l.position.x -= x / 2; l.userData.home.copy(l.position); } const s = (o.width ?? 1) / x; g.scale.setScalar(s); g.userData.h = 0.75 * s; return g;
}

export async function playWorld(story) {
  let ok; window.sceneReady = new Promise((r) => (ok = r));
  const tl = await J('timeline.json'), style = tl.look, cast = { ...(await J(K + 'cast.json')), ...(story.cast ?? {}) }, thumb = location.search.includes('thumb'); setClayLook(style.clay); await document.fonts.load('80px "ReelCaption"'); const font = await loadFont(style.cover.font);
  const st = createStage(style.grade), { scene, cam, renderer } = st; document.body.prepend(renderer.domElement); cam.far = 160; cam.near = 0.1;
  const T = (s) => { if (typeof s === 'number') return s; const m = /^(\w+)(\.end)?([+-][\d.]+)?$/.exec(s); if (!m) throw new Error('bad time ' + s); const b = m[2] ? tl.ends[m[1]] : tl.marks[m[1]]; if (b === undefined) throw new Error('no line called ' + m[1]); return b + parseFloat(m[3] ?? 0); };
  // ---- planet
  const R = story.radius ?? 6.5, world = new THREE.Group(); scene.add(world); const S = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const spin = (th, x) => new THREE.Quaternion().setFromAxisAngle(S, -th).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -x / R));
  { const g = sculpt(new THREE.IcosahedronGeometry(R, 60), 0.03, 0.9, 3), p = g.getAttribute('position'), c = new Float32Array(p.count * 3), col = new THREE.Color(), b = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), th = ((Math.atan2(-z, y) / D) + 360) % 360, lat = Math.asin(clamp(x / R, -1, 1)) * R; const n = noise3(x * 0.9, y * 0.9, z * 0.9), n2 = noise3(x * 2.6 + 9, y * 2.6, z * 2.6); const [c1, c2, k] = story.ground(th, lat, n, n2); col.set(c1).lerp(b.set(c2), k); c.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = clay('#ffffff', { planet: 1, bump: 1.5, coat: 0.12 }); m.vertexColors = true; const pl = mesh(g, m); world.add(pl); }
  // ---- things on it
  const things = [], actors = [], ticks = [], wins = [];
  const w = { THREE, R, T, D, world, scene, cam, cast, ticks, font, things, tl, stage: st,
    // when a caption that contains these words appears
    cue(tx) { const c = tl.captions.find((c) => c.text.toLowerCase().includes(tx.toLowerCase())); if (!c) throw new Error('no caption with ' + tx); return c.t0; },
    // stand obj on the planet: th = degrees round the world, x = sideways, z = towards the camera; pop = time it springs out of the clay
    put(obj, th, o = {}) { const m = new THREE.Group(), q = spin(th * D - (o.z ?? 0) / R, o.x ?? 0); m.quaternion.copy(q); m.position.set(0, R + (o.y ?? 0), 0).applyQuaternion(q); const h = new THREE.Group(); h.rotation.y = (o.ry ?? 0) * D; h.add(obj); m.add(h); (o.parent ?? world).add(m); obj.traverse((x) => x.userData.win && wins.push(x.userData.win)); things.push({ m, h, s: o.s ?? 1, t: o.pop === undefined ? -9 : T(o.pop), from: o.from !== undefined ? T(o.from) : -9, to: o.to !== undefined ? T(o.to) : 1e9, far: o.far, tease: o.tease ?? 0 }); return m; },
    // a person; th/x/z/ry may be functions of time. acts: [[when, [acts]], ...]
    actor(name, o) { const c = typeof name === 'string' ? cast[name] : name, a = buildActor(c), m = new THREE.Group(), h = new THREE.Group(); m.add(h); h.add(a.group); (o.free ? scene : world).add(m); const e = { a, m, h, o, acts: o.acts.map(([t, l]) => [T(t), l]), from: o.from !== undefined ? T(o.from) : -9, to: o.to !== undefined ? T(o.to) : 1e9, seed: (c.seed ?? 1) * 0.37 + (o.seed ?? 0) }; actors.push(e); return e; },
    word(text, color, th, o = {}) { const g = clayWord(font, text, color, o); const m = w.put(g, th, o), t0 = T(o.at), t1 = o.out === undefined ? 1e9 : T(o.out); ticks.push((t) => g.userData.letters.forEach((l, i) => { const k = snap(t, t0 + i * (o.step ?? 0.055), 0.4, 2.6) * (1 - smooth((t - t1 - i * 0.03) / 0.2)); l.visible = k > 0; l.scale.set(2 - Math.min(1.5, Math.max(0.6, k)), Math.max(0.01, k), 1).multiplyScalar(k > 0.02 ? 1 : 0.01); l.rotation.x = -0.9 * (1 - Math.min(1, k)); })); return m; } };
  // ---- sky, stars, lamps
  const u = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, h: { value: 0.5 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: 'varying vec2 v; uniform vec3 a,b,c; void main(){ float y = v.y; gl_FragColor = vec4(y > .5 ? mix(b,a,smoothstep(.5,1.,y)) : mix(c,b,smoothstep(.08,.5,y)), 1.); }' })); sky.frustumCulled = false; sky.renderOrder = -10; sky.userData.fx = true; scene.add(sky);
  const stars = new THREE.Group(), sm = glow(1.9, 1.8, 1.4); sm.transparent = true; { const r = rng(5); for (let i = 0; i < 240; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), sm), a = r() * 6.283, y = r() * 2 - 1, q = Math.sqrt(1 - y * y); s.position.set(Math.cos(a) * q, y, Math.sin(a) * q).multiplyScalar(62 + r() * 20); s.scale.setScalar(0.06 + 0.16 * r() ** 3); s.userData.fx = true; stars.add(s); } scene.add(stars); }
  const key = new THREE.DirectionalLight('#fff', 3), rim = new THREE.DirectionalLight('#fff', 1), hemi = new THREE.HemisphereLight('#fff', '#888', 1); key.castShadow = true; key.shadow.mapSize.set(3072, 3072); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03; key.shadow.radius = 4; scene.add(key, key.target, rim, rim.target, hemi); scene.environment = st.env('#dfeaf6', '#d9c3a8', '#a8825c', 3);
  w.light = (color, dist = 5) => { const l = new THREE.PointLight(color, 0, dist, 1.5); return l; };
  const S2 = story.build(w);
  // ---- camera keys: { t, rot, yaw, pitch, dist, look: [x,y,z], fov, roll, focus, blur, up }. Missing values carry over.
  let prev = { rot: 0, yaw: 0, pitch: 12, dist: 6, look: [0, 0.8, 0], fov: 34, roll: 0, blur: 0.6, shift: 0.04 }; const keys = S2.camera.map((k) => (prev = { ...prev, ...k, t: T(k.t) })); for (let i = 1; i < keys.length; i++) if (keys[i].t - keys[i - 1].t < 0.35) throw new Error(`camera key ${i} is only ${(keys[i].t - keys[i - 1].t).toFixed(2)}s after the one before it: that looks like a cut`);
  const V = (k) => [k.rot, k.yaw, k.pitch, Math.log(k.dist), ...k.look, k.fov, k.roll, k.blur, k.shift], P = keys.map(V);
  // smooth but never overshooting: monotone cubic, so the camera eases without stops
  const tan = P.map((p, i) => p.map((v, j) => { if (!i || i === P.length - 1) return 0; const h0 = keys[i].t - keys[i - 1].t, h1 = keys[i + 1].t - keys[i].t, a = (v - P[i - 1][j]) / h0, b = (P[i + 1][j] - v) / h1; return a * b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b); }));
  const at = (t) => { let i = keys.findIndex((k) => k.t > t); if (i < 0) return P.at(-1); if (i === 0) return P[0]; i--; const h = keys[i + 1].t - keys[i].t, x = (t - keys[i].t) / h, x2 = x * x, x3 = x2 * x; return P[i].map((v, j) => (2 * x3 - 3 * x2 + 1) * v + (x3 - 2 * x2 + x) * h * tan[i][j] + (-2 * x3 + 3 * x2) * P[i + 1][j] + (x3 - x2) * h * tan[i + 1][j]); };
  w.rot = (t) => at(t)[0];
  // where the camera is at time t, for things that must travel with it (a moon, a title): pos, flat forward and right directions
  w.eye = (t) => { const [, ya, pi, ld, lx, ly, lz] = at(t), d = Math.exp(ld), y = ya * D, p = pi * D; return { pos: new THREE.Vector3(lx + Math.sin(y) * Math.cos(p) * d, R + ly + Math.sin(p) * d, lz + Math.cos(y) * Math.cos(p) * d), fwd: new THREE.Vector3(-Math.sin(y), 0, -Math.cos(y)), right: new THREE.Vector3(Math.cos(y), 0, -Math.sin(y)), yaw: y, pitch: p, dist: d }; };
  const ph = S2.sky.map(([t, n, d]) => [T(t), PHASES[n], d ?? 1.5]), c1 = new THREE.Color(), mixc = (tgt, a, b, k) => tgt.set(a).lerp(c1.set(b), k);
  const cap = document.getElementById('caption'), ref = document.getElementById('ref'), C = style.caption, Rf = style.reference; Object.assign(cap.style, { top: C.y * H + 'px', fontSize: C.size + 'px', color: C.color, textShadow: C.shadow, WebkitTextStroke: C.stroke ?? '', letterSpacing: C.spacing ?? '' }); Object.assign(ref.style, { top: Rf.y * H + 'px', fontSize: Rf.size + 'px', color: Rf.color, WebkitTextStroke: '8px #4a2208' });
  const fps = style.motion.fps, val = (v, t, d = 0) => (typeof v === 'function' ? v(t) : v ?? d);
  function draw(t) {
    const s = Math.floor(t * fps + 1e-3) / fps, [rot, yaw, pitch, ld, lx, ly, lz, fov, roll_, blur, shift] = at(t), dist = Math.exp(ld); uBoil.value = (Math.floor(s * fps) % 3) * 0.02 * (style.clay.boil ?? 1); world.rotation.x = rot * D;
    let i = ph.length - 1; while (i > 0 && t < ph[i][0]) i--; const A = ph[Math.max(0, i - 1)][1], B = ph[i][1], k = i ? smooth((t - ph[i][0]) / ph[i][2]) : 1, L = (n) => lerp(A[n], B[n], k);
    mixc(u.a.value, A.sky[0], B.sky[0], k); mixc(u.b.value, A.sky[1], B.sky[1], k); mixc(u.c.value, A.sky[2], B.sky[2], k); mixc(key.color, A.key, B.key, k); mixc(rim.color, A.rim, B.rim, k); mixc(hemi.color, A.hemi[0], B.hemi[0], k); mixc(hemi.groundColor, A.hemi[1], B.hemi[1], k); key.intensity = L('i'); rim.intensity = L('ri'); hemi.intensity = L('hi'); scene.environmentIntensity = L('env'); sm.opacity = L('stars'); stars.visible = sm.opacity > 0.02; stars.rotation.y = t * 0.01; const wn = L('win'); wins.forEach((m) => m.material.color.setRGB(lerp(0.05, 2.4, wn), lerp(0.035, 1.35, wn), lerp(0.03, 0.45, wn)));
    const far = dist > 14; for (const o of things) { const q = o.t < -5 || t < o.tease ? 1 : snap(s, o.t, 0.42, 2.4); o.m.visible = q > 0.01 && (t < o.tease || (t >= o.from && t < o.to)) && !(far && o.far === false); const y = Math.max(0.01, q), xz = q < 1 ? clamp(0.55 + 0.45 * q + 0.25 * (1 - q) * q * 4, 0.3, 1.3) * Math.min(1, q * 3) : lerp(1, 2 - q, 0.7); o.h.scale.set(xz * o.s, y * o.s, xz * o.s); }
    for (const e of actors) { e.m.visible = (t >= e.from && t < e.to) || t < (e.o.tease ?? 0); if (!e.m.visible) continue; const o = e.o, th = val(o.th, s) * D - val(o.z, s) / R, q = spin(th, val(o.x, s)); e.m.quaternion.copy(q); e.m.position.set(0, R + val(o.y, s), 0).applyQuaternion(q); e.h.rotation.y = val(o.ry, s) * D; e.h.scale.setScalar(val(o.s, s, 1)); let n = 0; while (n < e.acts.length - 1 && s >= e.acts[n + 1][0]) n++; e.a.apply(pose(e.acts[n][1], s - e.acts[n][0], { T: s, seed: e.seed, modern: e.a.modern })); }
    for (const f of ticks) f(t, s, rot);
    const y = yaw * D, p = pitch * D, X = lx, Y = R + ly, Zz = lz; cam.fov = fov; cam.position.set(X + Math.sin(y) * Math.cos(p) * dist, Y + Math.sin(p) * dist, Zz + Math.cos(y) * Math.cos(p) * dist); cam.up.set(Math.sin(roll_ * D), Math.cos(roll_ * D), 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), y); cam.lookAt(X, Y, Zz); cam.setViewOffset(W, H, 0, shift * H, W, H); cam.updateProjectionMatrix();
    // light comes from the camera's left so faces are always lit, and the shadow map follows the shot
    const e = clamp(dist * 0.75, 3.2, 10), ly2 = y * 0.8, c = new THREE.Vector3(X, far ? 0 : Y - 0.4, far ? 0 : Zz); key.target.position.copy(c); key.position.copy(c).add(new THREE.Vector3(Math.sin(ly2 - 0.65) * 12, 13, Math.cos(ly2 - 0.65) * 12)); rim.target.position.copy(c); rim.position.copy(c).add(new THREE.Vector3(Math.sin(y + 2.6) * 10, 6, Math.cos(y + 2.6) * 10)); Object.assign(key.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 1, far: 34 }); key.shadow.camera.updateProjectionMatrix();
    st.passes.ao.enabled = true; const pop = S2.flash?.(t) ?? 0; st.draw({ exposure: L('exp') * (1 + pop), focus: dist, blur: blur * style.camera.blur, bloom: (style.grade.bloom ?? 0.2) + pop * 0.5, seed: Math.floor(s * fps) % 7 * 11 });
  }
  let last = -1; window.renderAt = (t) => { if (thumb) t = tl.coverAt ?? S2.coverAt ?? 0.5; if (t !== last) { draw(t); last = t; } const c = thumb ? null : tl.captions.find((c) => t >= c.t0 - 1e-4 && t < c.t1 - 1e-4), tx = c?.text ?? ''; if (cap.textContent !== tx) cap.textContent = tx; const rf = thumb ? '' : tl.refs.find((c) => t >= c.t0 && t < c.t1)?.text ?? ''; if (ref.textContent !== rf) ref.textContent = rf; };
  window.kitTotal = tl.duration; window.renderAt(0); ok();
}
