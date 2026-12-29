// Lamp & Clay Reel kit: every scene "kind" is the tested scene code from an approved Reel, with fixed
// sets, characters, lighting and camera moves. A Reel is described by videos/<id>/kit.json (written by
// pipeline/kit.py from a short brief); this file builds the whole page from it. Never hand-write coordinates.
//
// Kinds (fields; a "ref" is a word/phrase spoken in this scene, or a number = beat index within the scene):
//   hook_book  Lumi on a rug with a storybook; a gold tile rises off the page.  tile
//   tiles      Gold/cream word tiles on a starry night sky (max 3).             tiles=[{text, at, plate}]
//   prophet    Isaiah on a Jerusalem rooftop at dawn, reading his scroll; up to 5 name tiles rise from it.
//              names=[{text, at}], read_at (camera moves closer)
//   nativity   Bethlehem room: Mary, Joseph, baby Jesus in a hay-filled manger. close_at (cut to the manger)
//   shepherds  Shepherds by a fire at night; the angel appears in glory.       angel_at, quote_at
//   end_card   Lumi holding her lantern, logo, glow pulse at "follow".         sub, wave_at
// Every scene also takes pills=[{text, from, to, place: "top"|"bottom"|"headline"}] (verse labels, hook question, CTA;
// "headline" = big bold 2-line hook text at the top, no pill box).
import * as C from '/lib/clay3d.js';
const { THREE, clay, glow, mesh, sphere, rbox, applyShot, ramp, clamp, lerp, smooth, backOut, easeInOut } = C;
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);

// ---------------------------------------------------------------- hook_book (Day 3 hook)
function hook_book(f) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a1a14');
  scene.add(mesh(new THREE.PlaneGeometry(14, 14), clay('#7a5238'), { rot: [-Math.PI / 2, 0, 0] }));
  scene.add(mesh(new THREE.PlaneGeometry(14, 6), clay('#d9a878'), { pos: [0, 3, -1.6] }));
  scene.add(mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.03, 64), clay('#b5483a'), { pos: [0, 0.015, 0.1] }));
  scene.add(mesh(new THREE.TorusGeometry(0.95, 0.03, 8, 64), clay('#f0b429'), { pos: [0, 0.035, 0.1], rot: [Math.PI / 2, 0, 0] }));
  const shelf = new THREE.Group(); shelf.position.set(-1.25, 0, -1.35);
  shelf.add(mesh(rbox(0.9, 1.6, 0.35, 0.04), clay('#7a5236'), { pos: [0, 0.8, 0] }));
  const r = C.rng(4); const cols = ['#b5483a', '#2f8f8a', '#f0b429', '#5a6fb0', '#7a3b4f', '#e9dcc4'];
  for (const y of [0.35, 0.85, 1.32]) { let x = -0.36; while (x < 0.34) { const w = 0.05 + r() * 0.05, h = 0.26 + r() * 0.12; shelf.add(mesh(rbox(w, h, 0.22, 0.012), clay(cols[Math.floor(r() * 6)]), { pos: [x + w / 2, y - 0.17 + h / 2, 0.08] })); x += w + 0.01; } }
  scene.add(shelf);
  const lamp = new THREE.Group(); lamp.position.set(1.15, 0, -1.2);
  lamp.add(mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.4, 12), clay('#4a3220'), { pos: [0, 0.7, 0] }));
  lamp.add(mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.3, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb860, emissiveIntensity: 1.2, side: THREE.DoubleSide }), { pos: [0, 1.5, 0], shadow: false }));
  scene.add(lamp);
  scene.add(mesh(sphere(1, 32), clay('#2f8f8a'), { pos: [0, 0.08, -0.15], scale: [0.36, 0.1, 0.3] }));
  const lumi = C.buildLumi(); lumi.group.position.set(0, 0.16, -0.15); lumi.setSit(1); scene.add(lumi.group);
  const book = C.buildBook(); book.position.set(0, 0.36, 0.3); book.rotation.x = 0.55; book.scale.setScalar(0.62); scene.add(book);
  const tile = C.buildTile(f.tile, 0.075); scene.add(tile);
  const tl = new THREE.PointLight(0xffc870, 0, 3, 1.5); tile.add(tl);
  scene.add(new THREE.HemisphereLight(0xffe2c0, 0x3a2418, 0.5));
  const key = new THREE.SpotLight(0xffd7a8, 18, 10, 0.7, 0.6, 1.2); key.position.set(1.6, 3.4, 2.4); key.target.position.set(0, 0.5, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1300,
    update(t, k) {
      lumi.setMouth(k.lumiMouth(t)); lumi.setBlink(C.blink(t, 1));
      // the tile rests on the page, then appears above Lumi's head at the camera cut: it never crosses the face
      const up = t >= k.start + 1.2, rise = up ? ramp(t, k.start + 1.2, k.start + 1.45) : 0;
      tile.visible = true; tile.position.set(0, up ? 1.6 : 0.42, up ? 0.3 : 0.36); tile.scale.setScalar(lerp(0.35, 1, smooth(rise)));
      tile.rotation.set(up ? 0 : -0.2, 0.08 * Math.sin(t * 1.5), 0); tl.intensity = 2.5 * rise;
      const lookUp = ramp(t, 0.6, 1.4) * (1 - ramp(t, 1.9, 2.3));
      lumi.head.rotation.set(lerp(0.25, -0.35, lookUp), 0, 0.12 * Math.sin(t * 2) * ramp(t, 2.0, 2.4));
      lumi.arms[0].rotation.set(-0.75, 0, -0.32); lumi.arms[1].rotation.set(-0.75 - 1.0 * ramp(t, 2.0, 2.4), 0, 0.32 + 0.25 * ramp(t, 2.0, 2.4));
      applyShot(cam, [
        { t0: k.start, t1: k.start + 1.2, pos: [[1.0, 1.05, 2.4], [0.85, 1.05, 2.2]], look: [[0, 0.75, 0], [0, 0.8, 0]], fov: 40 },
        { t0: k.start + 1.2, t1: k.end, pos: [[0.05, 1.02, 2.85], [0.04, 1.02, 2.65]], look: [[0, 1.0, -0.1], [0, 1.0, -0.1]], fov: 38 },
      ], t);
      return { exposure: 1.0, bloom: 0.35 };
    },
  };
}

// ---------------------------------------------------------------- tiles (Day 3 word scene)
const TILE_SLOTS = [{ y: 2.1, size: 0.3, plate: '#f2b84b' }, { y: 1.6, size: 0.26, plate: '#fff3d6' }, { y: 1.1, size: 0.2, plate: '#fff3d6' }];
function tiles(f) {
  const scene = new THREE.Scene(); scene.background = C.gradientTexture([[0, '#0b1030'], [1, '#2a2050']]);
  scene.add(C.stars(700, 60, 33, -1));
  const ts = f.tiles.map((d, i) => { const s = TILE_SLOTS[i]; const g = C.buildTile(d.text, d.size ?? s.size, { plate: d.plate === 'gold' ? '#f2b84b' : d.plate === 'cream' ? '#fff3d6' : s.plate }); scene.add(g); return g; });
  const tileL = new THREE.PointLight(0xffc070, 0.7, 4, 1.6); tileL.position.set(0, 2.4, 1.8); scene.add(tileL); // warm light on the tiles (no glow disc)
  scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x302040, 0.7));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2); key.position.set(3, 3, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc890, 1.5); rim.position.set(-4, 2, -3); scene.add(rim);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1165,
    update(t, k) {
      ts.forEach((g, i) => {
        const t0 = i === 0 ? k.start + 0.1 : k.at(f.tiles[i].at) - 0.3;
        const e = ramp(t, t0, t0 + 0.7), side = i % 2 ? -0.3 : 0.3;
        g.visible = e > 0.01; g.scale.setScalar(Math.max(0.01, backOut(e)));
        g.position.set(i === 0 ? 0 : lerp(side, 0, easeInOut(e)), TILE_SLOTS[i].y + 0.03 * Math.sin(t * (1.4 - 0.1 * i) + i), 0.2);
        if (i === 0) g.rotation.y = 0.05 * Math.sin(t);
      });
      applyShot(cam, [{ t0: k.start, t1: k.end, pos: [[0, 0.9, 5.2], [0, 0.85, 4.6]], look: [[0, 0.9, 0], [0, 0.87, 0]], fov: 40 }], t);
      return { exposure: 1.0, bloom: 0.3 };
    },
  };
}

// ---------------------------------------------------------------- prophet (Day 2 rooftop)
const NAME_Y = [4.72, 4.32, 3.92, 3.52, 3.12];
function prophet(f) {
  const scene = new THREE.Scene();
  scene.background = C.gradientTexture([[0, '#3d5f98'], [0.45, '#c79aa0'], [0.75, '#f6b98a'], [1, '#ffdca8']]);
  scene.add(mesh(rbox(6, 0.3, 5, 0.05), clay('#cfb38c'), { pos: [0, -0.15, 0.5] }));
  const par = clay('#c4a77f');
  scene.add(mesh(rbox(6, 0.5, 0.18, 0.05), par, { pos: [0, 0.25, -1.95] }));
  scene.add(mesh(rbox(0.18, 0.5, 4.8, 0.05), par, { pos: [-2.95, 0.25, 0.5] }), mesh(rbox(0.18, 0.5, 4.8, 0.05), par, { pos: [2.95, 0.25, 0.5] }));
  const r = C.rng(23); const cols = ['#e2d0b0', '#d9c3a0', '#cdb38c', '#e8d8bc'];
  for (let i = 0; i < 46; i++) {
    const x = (r() - 0.5) * 22, z = -4 - r() * 13; const w = 0.8 + r() * 0.7, h = 0.6 + r() * 0.5;
    const hs = C.buildHouse(w, h, 0.7 + r() * 0.4, cols[i % 4], 300 + i, false); hs.position.set(x, -2.2 + (-z - 4) * 0.12 + r() * 0.2, z); hs.rotation.y = (r() - 0.5) * 0.4; scene.add(hs);
  }
  const wallM = clay('#bfa27a');
  scene.add(mesh(rbox(30, 1.4, 0.6, 0.08), wallM, { pos: [0, 0.4, -18.5] }));
  for (let x = -14; x <= 14; x += 0.9) scene.add(mesh(rbox(0.45, 0.35, 0.6, 0.06), wallM, { pos: [x, 1.25, -18.5] }));
  for (const x of [-9, 0, 9]) scene.add(mesh(rbox(1.6, 2.6, 1.4, 0.1), wallM, { pos: [x, 1.0, -18.4] }));
  scene.add(C.hills([[-10, -28, 12, 3.5, 6, '#8a8a62'], [8, -30, 14, 4.5, 7, '#7e845c'], [0, -36, 16, 5.5, 6, '#9a8f72']]));
  scene.add(mesh(new THREE.PlaneGeometry(80, 80), clay('#b09a70'), { pos: [0, -2.3, -14], rot: [-Math.PI / 2, 0, 0] }));
  const sun = mesh(sphere(1.6, 32), glow(4, 3, 1.8), { pos: [-6, 1.2, -45], shadow: false }); scene.add(sun);
  const sh = C.halo(26, 'rgba(255,225,170,0.85)', 'rgba(255,180,110,0)'); sh.position.copy(sun.position); scene.add(sh);
  const p = C.buildProphet(); p.group.rotation.y = -0.05; scene.add(p.group);
  const names = (f.names || []).map((n) => { const tl = C.buildTile(n.text, 0.26); tl.visible = false; scene.add(tl); return tl; });
  scene.add(new THREE.HemisphereLight(0xbcd0ff, 0x8a6a48, 0.75));
  const sunL = new THREE.DirectionalLight(0xffc890, 2.6); sunL.position.set(-6, 3, -8); sunL.target.position.set(0, 0.8, 0);
  sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048); Object.assign(sunL.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2, far: 30 });
  const fill = new THREE.DirectionalLight(0xffe6d0, 0.9); fill.position.set(3, 3, 5);
  scene.add(sunL, sunL.target, fill);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1165,
    pillEnd: (k) => (f.names && f.names.length ? k.at(f.names[0].at) - 1.4 : k.end - 0.15), // labels fade before the wide shot
    update(t, k) {
      const nameT = (f.names || []).map((n) => k.at(n.at));
      const firstName = nameT.length ? nameT[0] : k.end;
      p.setBlink(C.blink(t, 3, 4.1)); p.animate(t);
      p.head.rotation.x = lerp(0.42, -0.15, ramp(t, firstName - 1.2, firstName)) + 0.02 * Math.sin(t);
      names.forEach((tl, i) => {
        const u = clamp((t - (nameT[i] - 0.35)) / 1.1); tl.visible = u > 0;
        const e = easeInOut(u), arc = Math.sin(e * Math.PI) * 0.6;
        tl.position.set(lerp(0.05, -0.08, e) + arc * (i % 2 ? 0.3 : -0.3), lerp(2.95, NAME_Y[i], e) + 0.03 * Math.sin(t * 1.4 + i), lerp(0.4, 0.35, e));
        tl.scale.setScalar(Math.max(0.01, lerp(0.15, 1, backOut(clamp(u * 1.3)))));
        tl.rotation.set(0, (1 - e) * 1.2 + 0.05 * Math.sin(t + i), 0);
        tl.userData.mat.emissiveIntensity = 0.25 + 0.6 * (1 - ramp(t, nameT[i] + 0.5, nameT[i] + 1.5));
      });
      const tB = f.read_at != null ? k.at(f.read_at) + 0.5 : k.start + (firstName - k.start) * 0.4;
      const tC = nameT.length ? firstName - 1.1 : k.end;
      applyShot(cam, [
        { t0: k.start, t1: tB, pos: [[2.6, 1.7, 4.6], [2.0, 1.7, 3.9]], look: [[0, 1.2, 0], [0, 1.25, 0]], fov: 40 },
        { t0: tB, t1: tC, pos: [[1.75, 1.75, 2.5], [1.4, 1.7, 2.2]], look: [[0.1, 1.25, 0.1], [0.1, 1.25, 0.15]], fov: 36 },
        { t0: tC, t1: k.end, pos: [[1.0, 2.3, 6.6], [0.35, 2.4, 7.2]], look: [[0.0, 2.95, 0], [-0.08, 3.05, 0]], fov: 40 },
      ], t);
      return { exposure: 1.0, bloom: 0.35 };
    },
  };
}

// one continuous sleeve from shoulder to wrist, lying in front of the robe and sash, hands together (kneeling Mary)
function foldedSleeve(sx, robe, skin) {
  const curve = new THREE.CatmullRomCurve3([[0.13, 0.74, 0.02], [0.245, 0.655, 0.08], [0.31, 0.53, 0.17], [0.23, 0.485, 0.31], [0.085, 0.475, 0.37]].map(([x, y, z]) => new THREE.Vector3(x * sx, y, z)));
  const N = 40, R = 24, fr = curve.computeFrenetFrames(N, false), pos = [], idx = [];
  const radius = (u) => 0.05 + 0.018 * Math.min(1, u / 0.3) + 0.008 * Math.max(0, (u - 0.7) / 0.3);
  for (let i = 0; i <= N; i++) {
    const c = curve.getPointAt(i / N), rr = radius(i / N);
    for (let j = 0; j <= R; j++) { const a = (j / R) * Math.PI * 2, v = c.clone().addScaledVector(fr.normals[i], Math.cos(a) * rr).addScaledVector(fr.binormals[i], Math.sin(a) * rr); pos.push(v.x, v.y, v.z); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const p = i * (R + 1) + j, q = p + R + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = clay(robe, { side: THREE.DoubleSide });
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  const end = curve.getPointAt(1), dir = curve.getTangentAt(1);
  const cuff = mesh(sphere(1, 20), m, { pos: end.toArray(), scale: [radius(1), radius(1), radius(1) * 0.45] }); cuff.lookAt(end.clone().add(dir));
  const hand = mesh(sphere(0.05, 16), clay(skin), { pos: end.clone().addScaledVector(dir, 0.045).toArray() });
  return [mesh(g, m), cuff, hand];
}

// ---------------------------------------------------------------- nativity (Day 3, Mary as fixed after review)
function nativity(f) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#120c0a');
  const stone = clay('#9c8a72', { bump: 2.2 });
  scene.add(mesh(new THREE.PlaneGeometry(10, 10), clay('#6b5442', { bump: 2 }), { rot: [-Math.PI / 2, 0, 0] }));
  scene.add(mesh(rbox(6, 3.2, 0.3, 0.1), stone, { pos: [0, 1.6, -1.6] }));
  scene.add(mesh(rbox(0.3, 3.2, 4, 0.1), stone, { pos: [-2.4, 1.6, 0.2] }), mesh(rbox(0.3, 3.2, 4, 0.1), stone, { pos: [2.4, 1.6, 0.2] }));
  const wn = new THREE.Group(); wn.position.set(1.2, 2.1, -1.44);
  wn.add(mesh(new THREE.PlaneGeometry(0.5, 0.42), new THREE.MeshBasicMaterial({ map: C.gradientTexture([[0, '#0a1030'], [1, '#1d2552']]) }), { shadow: false }));
  const wf = clay('#6e4a2c');
  wn.add(mesh(rbox(0.6, 0.06, 0.06, 0.02), wf, { pos: [0, 0.24, 0.02] }), mesh(rbox(0.6, 0.06, 0.06, 0.02), wf, { pos: [0, -0.24, 0.02] }));
  wn.add(mesh(rbox(0.06, 0.48, 0.06, 0.02), wf, { pos: [0.28, 0, 0.02] }), mesh(rbox(0.06, 0.48, 0.06, 0.02), wf, { pos: [-0.28, 0, 0.02] }));
  const wr = C.rng(88); for (let i = 0; i < 9; i++) wn.add(mesh(sphere(0.007 + wr() * 0.006, 6), glow(3, 3, 2.6), { pos: [(wr() - 0.5) * 0.44, (wr() - 0.5) * 0.36, 0.01], shadow: false }));
  scene.add(wn);
  const r = C.rng(41);
  for (let i = 0; i < 70; i++) scene.add(mesh(capsule(0.01, 0.14), clay('#d9b45a'), { pos: [(r() - 0.5) * 3, 0.01, (r() - 0.5) * 2], rot: [Math.PI / 2, 0, r() * 3], shadow: false }));
  const mg = C.buildMangerWithBaby({ v2: f.baby !== 'v1' }); scene.add(mg.group);
  const mary = C.buildFigure({ h: 0.66, skin: '#9c6a45', robe: '#3f6fb5', trim: '#2c4f8a', cover: '#f6f2ea', band: null, sash: '#f0ebe0', beard: null, adult: true, cheeks: false, seed: 9, faceGap: 1.9, noArms: true, drape: [[0.254, 0.02], [0.262, -0.14], [0.285, -0.27], [0.31, -0.37]] });
  mary.group.position.set(-0.5, 0, 0.35); mary.group.rotation.y = 0.4; scene.add(mary.group);
  for (const sx of [-1, 1]) mary.group.add(...foldedSleeve(sx, '#3f6fb5', '#9c6a45'));
  const joseph = C.buildFigure({ h: 1, skin: '#8d5f3e', robe: '#6b4a2e', trim: '#4a3220', cover: '#cbb48e', band: '#5a3e26', beard: '#2a1d14', eyesDown: true, seed: 13 });
  joseph.group.position.set(0.62, 0, -0.42); joseph.group.rotation.y = -0.8; scene.add(joseph.group);
  joseph.arms[0].rotation.set(-0.4, 0, -0.2); joseph.arms[1].rotation.set(-0.15, 0, 0.15);
  const lampG = new THREE.Group(); lampG.position.set(-1.6, 1.25, -1.3);
  lampG.add(mesh(rbox(0.5, 0.06, 0.3, 0.02), stone, { pos: [0, -0.06, 0.05] }));
  lampG.add(mesh(sphere(1, 20), clay('#b5653a'), { scale: [0.1, 0.045, 0.075] }));
  const lf = C.flame(0.9); lf.position.set(-0.13, 0.03, 0); lampG.add(lf);
  const ll = new THREE.PointLight(0xffa34d, 4.5, 6, 1.4); ll.position.set(-0.1, 0.3, 0.3); lampG.add(ll); scene.add(lampG);
  const babyL = new THREE.PointLight(0xffd9a0, 0.9, 1.6, 1.5); babyL.position.set(0, 1.0, 0.25); scene.add(babyL);
  scene.add(new THREE.HemisphereLight(0xffd8b0, 0x2a1a10, 0.35));
  const key = new THREE.SpotLight(0xffcf98, 9, 10, 0.6, 0.7, 1.2); key.position.set(-1.2, 3.2, 2.4); key.target.position.set(0, 0.5, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1165,
    update(t, k) {
      C.flicker(lf, t, 5); ll.intensity = 4.5 * (0.93 + 0.07 * Math.sin(t * 9));
      mary.setBlink(C.blink(t, 5, 3.8)); joseph.setBlink(C.blink(t, 7, 4.4));
      mary.head.rotation.set(0.28, 0.2, 0); // looking toward the baby
      const mid2 = f.close_at != null ? k.at(f.close_at) - 0.3 : k.end;
      applyShot(cam, [
        { t0: k.start, t1: mid2, pos: [[0.05, 1.75, 4.9], [-0.05, 1.6, 4.3]], look: [[-0.05, 0.95, 0], [-0.05, 0.9, 0]], fov: 40 },
        { t0: mid2, t1: k.end, pos: [[0.95, 1.2, 1.35], [0.8, 1.08, 1.05]], look: [[0.08, 0.58, 0], [0.1, 0.57, 0]], fov: 34 },
      ], t);
      return { exposure: 1.1, bloom: 0.35 };
    },
  };
}

// ---------------------------------------------------------------- shepherds (Day 3 shepherds + angel)
function shepherds(f) {
  const scene = new THREE.Scene();
  scene.background = C.gradientTexture([[0, '#060a20'], [0.6, '#151d46'], [1, '#2c2a55']]);
  scene.add(mesh(new THREE.PlaneGeometry(80, 80), clay('#3f4a34', { bump: 2 }), { rot: [-Math.PI / 2, 0, 0] }));
  scene.add(C.hills([[0, -6, 6, 1.6, 4, '#45503a'], [-9, -14, 9, 3, 6, '#323b2e'], [9, -16, 10, 3.5, 6, '#2d362b']]));
  scene.add(C.stars(800, 70, 15, 0.08));
  const fire = new THREE.Group(); fire.position.set(0.1, 0, 0.6);
  const r = C.rng(19);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; fire.add(mesh(sphere(1, 12), clay('#6f6a62'), { pos: [Math.cos(a) * 0.22, 0.04, Math.sin(a) * 0.22], scale: [0.08, 0.06, 0.08] })); }
  for (let i = 0; i < 3; i++) fire.add(mesh(capsule(0.025, 0.25), clay('#5a3a24'), { pos: [0, 0.05, 0], rot: [Math.PI / 2, i * 1.05, 0] }));
  const ff = C.flame(2.6); ff.position.y = 0.06; fire.add(ff);
  const fl = new THREE.PointLight(0xff9a40, 9, 8, 1.3); fl.position.y = 0.45; fire.add(fl); scene.add(fire);
  const shep = [
    C.buildFigure({ skin: '#8d5f3e', robe: '#8a6a48', cover: '#d8c9a8', band: '#4a3220', beard: '#d6d0c6', seed: 21 }),
    C.buildFigure({ skin: '#a5704a', robe: '#6e5a40', cover: '#bfa98a', band: '#3e2c1c', beard: '#2a1d14', seed: 22 }),
    C.buildFigure({ h: 0.85, skin: '#9c6a45', robe: '#7d6346', cover: '#e0d4bc', band: '#5a3e26', beard: null, hair: '#2a1d14', seed: 23 }),
  ];
  const sp = [[-0.85, 0, 0.6, 0.9], [0.95, 0, 0.35, -0.25], [0.15, 0, -0.2, 0.1]];
  shep.forEach((s, i) => { s.group.position.set(sp[i][0], sp[i][1], sp[i][2]); s.group.rotation.y = sp[i][3]; scene.add(s.group); });
  const staffs = [0].map(() => { const st = C.buildStaff(); scene.add(st); return st; });
  const sheep = [];
  for (let i = 0; i < 8; i++) { const s = C.buildSheep(50 + i); s.position.set((r() - 0.5) * 4.5, 0, -0.8 - r() * 2.2); s.rotation.y = r() * 6; s.scale.setScalar(0.9 + r() * 0.3); scene.add(s); sheep.push(s); }
  // angel: adult face, short wavy light-brown hair, gold-trimmed white robe, luminous wings (traditional Christian art)
  const angel = C.buildFigure({ h: 1.1, skin: '#c08a62', robe: '#f7f3ea', trim: '#d4a843', sash: '#d4a843', robeGlow: 0.3, hairCap: '#6e4524', hairWavy: true, eyeR: 0.042, adult: true, eyesDown: true, sleeves: true, headScale: 1.15, cheeks: false, beard: null, seed: 31 });
  angel.group.position.set(0, 1.35, -3.2); angel.group.rotation.y = -0.32; angel.group.scale.setScalar(1.35); scene.add(angel.group);
  const wings = C.buildWings(1.05); wings.position.set(0, 1.28, -0.14); angel.group.add(wings);
  const rimL = new THREE.PointLight(0xffc860, 0, 3.5, 1.2); rimL.position.set(0, 1.7, -0.9); angel.group.add(rimL);
  const faceL = new THREE.PointLight(0xfff0d8, 0, 3, 1.2); faceL.position.set(0, 1.95, 0.7); angel.group.add(faceL);
  const raysG = new THREE.Group(); raysG.position.set(0, 2.85, -3.6);
  const rc = document.createElement('canvas'); rc.width = 64; rc.height = 512; const rgc = rc.getContext('2d');
  const grd = rgc.createLinearGradient(0, 0, 0, 512); grd.addColorStop(0, 'rgba(255,240,200,0.95)'); grd.addColorStop(1, 'rgba(255,215,140,0)');
  rgc.fillStyle = grd; rgc.beginPath(); rgc.moveTo(28, 0); rgc.lineTo(36, 0); rgc.lineTo(64, 512); rgc.lineTo(0, 512); rgc.fill();
  const rtex = new THREE.CanvasTexture(rc);
  for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 7), new THREE.MeshBasicMaterial({ map: rtex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); p.geometry.translate(0, -3.5, 0); p.rotation.z = (i / 14) * Math.PI * 2; raysG.add(p); }
  scene.add(raysG);
  const glory = new THREE.DirectionalLight(0xfff1d0, 0); glory.position.set(0, 5, -4); glory.target.position.set(0, 0, 0.5);
  glory.castShadow = true; glory.shadow.mapSize.set(2048, 2048); Object.assign(glory.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  const gloryHalo = C.halo(1, 'rgba(255,246,220,0.95)', 'rgba(255,220,160,0)'); gloryHalo.position.set(0, 2.75, -3.7);
  const hemi = new THREE.HemisphereLight(0x6a7ac0, 0x2a2018, 0.8);
  const moon = new THREE.DirectionalLight(0xa9bcff, 0.45); moon.position.set(-4, 7, 4);
  const camFill = new THREE.DirectionalLight(0xffd2a0, 0.7); camFill.position.set(3, 2, 5); scene.add(camFill);
  scene.add(glory, glory.target, gloryHalo, hemi, moon);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1165,
    update(t, k) {
      const angelT = k.at(f.angel_at) - 0.3, quoteT = f.quote_at != null ? k.at(f.quote_at) : angelT + 2.5;
      const a = ramp(t, angelT + 0.08, angelT + 1.1); // angel is there at full size on the cut; the glory swells round it
      angel.group.visible = t >= angelT + 0.08;
      angel.group.position.y = 1.35 + 0.05 * Math.sin(t * 1.3);
      const gA = smooth(a);
      angel.arms[0].rotation.set(-0.2 * gA, 0, -0.1 - 0.3 * gA); angel.arms[1].rotation.set(-0.5 * gA, 0, 0.1 + 0.38 * gA + 0.03 * Math.sin(t * 1.5)); rimL.intensity = 4 * a;
      wings.userData.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.08 + 0.05 * Math.sin(t * 1.2))));
      angel.setBlink(C.blink(t, 17, 4.6)); angel.head.rotation.x = 0.12; faceL.intensity = 2.2 * a;
      raysG.rotation.z = t * 0.06; raysG.children.forEach((p) => (p.material.opacity = 0.3 * a));
      glory.intensity = 1.6 * a; gloryHalo.scale.setScalar(0.5 + 3.6 * a); gloryHalo.material.opacity = 0.4 * a;
      C.flicker(ff, t, 9); fl.intensity = 9 * (0.9 + 0.1 * Math.sin(t * 13)) * (1 - 0.4 * a);
      const shield = ramp(t, angelT + 0.2, angelT + 0.8) * (1 - ramp(t, quoteT - 0.2, quoteT + 0.8));
      shep.forEach((s, i) => {
        s.setBlink(C.blink(t, 10 + i, 3.7));
        const toAngel = Math.atan2(0 - s.group.position.x, -3.2 - s.group.position.z);
        s.group.rotation.y = lerp([0.9, -0.25, 0.1][i], toAngel, ramp(t, angelT + 0.1, angelT + 1.0));
        s.head.rotation.x = lerp(0.15, -0.3, a);
        s.arms[1].rotation.set(lerp(-0.2, -2.3, shield), 0, 0.15 + 0.4 * shield);
        s.arms[0].rotation.set(i < 2 ? -0.55 : -0.1, 0, -0.15);
      });
      staffs.forEach((st, i) => { const hp = new THREE.Vector3(); shep[i].arms[i === 1 ? 1 : 0].userData.hand.getWorldPosition(hp); st.position.set(hp.x, 0, hp.z); st.rotation.y = shep[i].group.rotation.y; });
      sheep.forEach((s, i) => (s.rotation.z = 0.02 * Math.sin(t * 2 + i)));
      const s0 = shep[0], hp = new THREE.Vector3(); s0.head.getWorldPosition(hp);
      const dir = new THREE.Vector3(0 - hp.x, 0, -3.2 - hp.z).normalize();
      const rc1 = hp.clone().addScaledVector(dir, 4.4).add(new THREE.Vector3(0.5, -0.3, 0.5)), rc2 = hp.clone().addScaledVector(dir, 4.1).add(new THREE.Vector3(0.45, -0.32, 0.45));
      const tR0 = quoteT + 0.6, tR1 = quoteT + 3.6;
      applyShot(cam, [
        { t0: k.start, t1: angelT + 0.6, pos: [[3.5, 1.7, 5.4], [3.0, 1.65, 4.8]], look: [[0, 0.8, 0], [0, 0.9, -0.3]], fov: 40 },
        { t0: angelT + 0.08, t1: tR0, pos: [[-2.7, 2.55, 1.9], [-2.45, 2.55, 1.6]], look: [[0, 2.8, -3.2], [0, 2.9, -3.2]], fov: 46 },
        { t0: tR0, t1: tR1, pos: [[rc1.x, rc1.y, rc1.z], [rc2.x, rc2.y, rc2.z]], look: [[hp.x, hp.y - 0.15, hp.z], [hp.x, hp.y - 0.15, hp.z]], fov: 36 },
        { t0: tR1, t1: k.end, pos: [[-2.3, 2.6, 1.2], [-1.85, 2.65, 0.6]], look: [[0, 2.9, -3.2], [0, 3.0, -3.2]], fov: 46 },
      ], t);
      return { exposure: 1.1, bloom: 0.3 };
    },
  };
}

// ---------------------------------------------------------------- end_card (Day 3: Lumi holds the lantern)
function end_card(f) {
  const scene = new THREE.Scene(); scene.background = C.gradientTexture([[0, '#fff3dc'], [0.6, '#f6d79e'], [1, '#e9a860']]);
  scene.add(mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.1, 64), clay('#d9a86a'), { pos: [0, -0.05, 0] }));
  const noLumi = f.lumi === false; // "no Lumi" days: the lantern alone on a stand
  const lumi = C.buildLumi(); if (!noLumi) scene.add(lumi.group);
  const lan = C.buildLantern(); const holder = new THREE.Group(); holder.add(lan.group);
  if (noLumi) { lan.group.scale.setScalar(1.0); scene.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.55, 32), clay('#8a5a3a'), { pos: [0, 0.275, 0] })); holder.position.set(0, 0.55, 0); scene.add(holder); }
  else { lan.group.scale.setScalar(0.42); lan.group.position.y = -0.76 * 0.42 + 0.03; lumi.arms[0].userData.hand.add(holder); } // ring sits in the hand
  scene.add(new THREE.HemisphereLight(0xfff0dd, 0x7a5030, 0.9));
  const key = new THREE.DirectionalLight(0xffe6c8, 2.2); key.position.set(2, 4, 4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -1 }); scene.add(key);
  const cam = C.camera();
  return {
    scene, cam, captionTop: f.lumi === false ? 1290 : 1340, logo: true,
    update(t, k) {
      lumi.setMouth(k.lumiMouth(t)); lumi.setBlink(C.blink(t, 2));
      if (noLumi) { const fT0 = f.wave_at != null ? k.at(f.wave_at) : k.start + 2.5; const p0 = 0.5 * ramp(t, k.start, k.start + 0.6) + 0.9 * ramp(t, fT0 - 0.3, fT0 + 0.5); lan.group.rotation.y = 0.5 + 0.15 * Math.sin(t * 0.6); C.flicker(lan.flame, t, 8); lan.light.intensity = 1.4 + 1.6 * p0; lan.flame.scale.setScalar(1 + 0.35 * p0); applyShot(cam, [{ t0: k.start, t1: k.end, pos: [[0.05, 1.05, 4.0], [0.05, 1.0, 3.6]], look: [[0.05, 0.85, 0], [0.05, 0.85, 0]], fov: 38 }], t); return { exposure: 1.0, bloom: 0.3 + 0.15 * p0 }; }
      const fT = f.wave_at != null ? k.at(f.wave_at) : k.start + 2.5, wave = ramp(t, fT - 0.5, fT);
      lumi.arms[0].rotation.set(-0.55, 0, -0.75); // right arm out a little, lantern held beside her
      lumi.arms[1].rotation.set(0, 0, 0.12 + wave * (2.5 + 0.25 * Math.sin(t * 9))); // waves at "follow"
      holder.rotation.set(0.55, 0, 0.75); // cancel the arm's tilt so the lantern hangs straight down
      lan.group.rotation.y = 0.5 + 0.1 * Math.sin(t * 0.8);
      const pulse = 0.5 * ramp(t, k.start, k.start + 0.6) + 0.9 * ramp(t, fT - 0.3, fT + 0.5) * (0.85 + 0.15 * Math.sin(t * 5));
      C.flicker(lan.flame, t, 8); lan.light.intensity = 0.5 + 0.7 * pulse; lan.flame.scale.setScalar(1 + 0.35 * pulse);
      lumi.head.rotation.set(0.05 + 0.06 * Math.sin(t * 2.2) * ramp(t, k.start, k.start + 1), 0.08 * Math.sin(t * 0.8), 0);
      applyShot(cam, [{ t0: k.start, t1: k.end, pos: [[0.05, 1.15, 4.0], [0.05, 1.1, 3.6]], look: [[0.05, 1.02, 0], [0.05, 1.02, 0]], fov: 38 }], t);
      return { exposure: 1.0, bloom: 0.3 + 0.12 * pulse };
    },
  };
}


// ---------------------------------------------------------------- shared: the angel (approved design) and the old priest
function makeAngel(scene, scale = 1.35) {
  const angel = C.buildFigure({ h: 1.1, skin: '#c08a62', robe: '#f7f3ea', trim: '#d4a843', sash: '#d4a843', robeGlow: 0.3, hairCap: '#6e4524', hairWavy: true, eyeR: 0.042, adult: true, eyesDown: true, sleeves: true, headScale: 1.15, cheeks: false, beard: null, seed: 31 });
  angel.group.scale.setScalar(scale); scene.add(angel.group);
  const wings = C.buildWings(1.05); wings.position.set(0, 1.28, -0.14); angel.group.add(wings);
  const rimL = new THREE.PointLight(0xffc860, 0, 3.5, 1.2); rimL.position.set(0, 1.7, -0.9); angel.group.add(rimL);
  const faceL = new THREE.PointLight(0xfff0d8, 0, 3, 1.2); faceL.position.set(0, 1.95, 0.7); angel.group.add(faceL);
  const halo = C.halo(1, 'rgba(255,246,220,0.9)', 'rgba(255,220,160,0)'); halo.position.set(0, 1.4, -0.5); angel.group.add(halo);
  return {
    angel, set(t, a, baseY, s = scale) { // a: 0 hidden -> 1 fully present
      angel.group.visible = a > 0.01; angel.group.scale.setScalar(s * Math.max(0.01, backOut(clamp(a * 1.4)) * 0.98 + 0.02 * a));
      angel.group.position.y = baseY + 0.05 * Math.sin(t * 1.3);
      const gA = smooth(a);
      angel.arms[0].rotation.set(-0.2 * gA, 0, -0.1 - 0.3 * gA); angel.arms[1].rotation.set(-0.5 * gA, 0, 0.1 + 0.38 * gA + 0.03 * Math.sin(t * 1.5));
      wings.userData.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * (0.08 + 0.05 * Math.sin(t * 1.2))));
      angel.setBlink(C.blink(t, 17, 4.6)); angel.head.rotation.x = 0.12;
      rimL.intensity = 2.2 * a; faceL.intensity = 1.0 * a; halo.scale.setScalar(0.3 + 2.0 * a); halo.material.opacity = 0.18 * a;
    },
  };
}
const PRIEST = { h: 1, skin: '#a5704a', robe: '#f0ebe0', trim: '#d8ceb8', cover: '#f7f3ea', band: '#cdb98c', sash: '#4f63a0', beard: '#ebe6dc', adult: true, seed: 61, drape: false }; // linen cap and band only (Exodus 28:40): nothing beside his face
const ELISABETH = { h: 0.95, skin: '#9c6a45', robe: '#7a3b4f', trim: '#5a2a3a', cover: '#e8dcc6', band: null, sash: '#d8c08a', beard: null, brow: '#9a8e80', adult: true, cheeks: false, seed: 71 };

// ---------------------------------------------------------------- temple (Luke 1: the sanctuary, altar of incense)
function temple(f) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#140d09');
  const stone = clay('#a48f72', { bump: 2.2 }), gold = clay('#d9a83e', { emissive: '#8a5a10', emissiveIntensity: 0.25 });
  scene.add(mesh(new THREE.PlaneGeometry(12, 12), clay('#7d6a54', { bump: 2 }), { rot: [-Math.PI / 2, 0, 0] }));
  scene.add(mesh(rbox(7, 4, 0.3, 0.1), stone, { pos: [0, 2, -2.2] }));
  scene.add(mesh(rbox(0.3, 4, 5, 0.1), stone, { pos: [-3, 2, 0] }), mesh(rbox(0.3, 4, 5, 0.1), stone, { pos: [3, 2, 0] }));
  // the heavy curtain (veil) across the back, in folds of blue, purple and scarlet (Exodus 26:31)
  const folds = ['#3a3f7a', '#4f2f66', '#7a2f3a'];
  for (let i = 0; i < 22; i++) scene.add(mesh(capsule(0.11, 3.2), clay(folds[i % 3], { bump: 0.4 }), { pos: [-2.3 + i * 0.22, 1.75, -1.98], shadow: false }));
  scene.add(mesh(rbox(5.0, 0.1, 0.12, 0.04), gold, { pos: [0, 3.42, -1.96] }));
  // the golden altar of incense with horns (Exodus 30:1-3)
  const altar = new THREE.Group(); altar.position.set(0.15, 0, -0.45);
  altar.add(mesh(rbox(0.46, 0.86, 0.46, 0.03), gold, { pos: [0, 0.43, 0] }));
  altar.add(mesh(rbox(0.52, 0.05, 0.52, 0.02), gold, { pos: [0, 0.88, 0] }));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) altar.add(mesh(sphere(0.04, 12), gold, { pos: [0.22 * x, 0.93, 0.22 * z], scale: [1, 1.4, 1] }));
  const coals = mesh(sphere(1, 16), glow(3, 1.4, 0.5), { pos: [0, 0.91, 0], scale: [0.13, 0.03, 0.13], shadow: false }); altar.add(coals);
  const smoke = []; for (let i = 0; i < 14; i++) { const m = C.halo(1, 'rgba(236,228,214,0.75)', 'rgba(236,228,214,0)'); m.material.depthWrite = false; altar.add(m); smoke.push(m); } // soft wisps of incense
  scene.add(altar);
  const altarL = new THREE.PointLight(0xffa860, 2.2, 3, 1.6); altarL.position.set(0.15, 1.2, -0.2); scene.add(altarL);
  // a golden lampstand with seven lamps (Exodus 25:31-37), on the left
  const ls = new THREE.Group(); ls.position.set(-1.55, 0, -1.1);
  ls.add(mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.08, 20), gold, { pos: [0, 0.04, 0] }), mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 12), gold, { pos: [0, 0.8, 0] }));
  const flames = [];
  for (const [k, r] of [[1, 0.16], [2, 0.31], [3, 0.46]]) ls.add(mesh(new THREE.TorusGeometry(r, 0.022, 8, 24, Math.PI), gold, { pos: [0, 1.55, 0], rot: [0, 0, Math.PI] }));
  for (const x of [-0.46, -0.31, -0.16, 0, 0.16, 0.31, 0.46]) { ls.add(mesh(sphere(1, 14), gold, { pos: [x, 1.575, 0], scale: [0.05, 0.022, 0.04] })); const fl = C.flame(0.45); fl.position.set(x, 1.59, 0); ls.add(fl); flames.push(fl); } // small oil lamps, not candles
  const lsL = new THREE.PointLight(0xffb060, 3.2, 6, 1.4); lsL.position.set(0, 1.9, 0.3); ls.add(lsL); scene.add(ls);
  const z = C.buildFigure(PRIEST); z.group.position.set(-0.55, 0, 0.35); z.group.rotation.y = 0.45; scene.add(z.group);
  const ang = makeAngel(scene, 1.0); ang.angel.group.position.set(0.85, 0.15, -0.55); ang.angel.group.rotation.y = -0.55;
  const glory = new THREE.PointLight(0xfff1d0, 0, 6, 1.2); glory.position.set(0.85, 1.8, 0.2); scene.add(glory);
  scene.add(new THREE.HemisphereLight(0xffd8b0, 0x2a1a10, 0.45));
  const key = new THREE.SpotLight(0xffd2a0, 10, 10, 0.6, 0.7, 1.2); key.position.set(1.0, 3.4, 3.0); key.target.position.set(-0.2, 0.9, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1165,
    update(t, k) {
      flames.forEach((fl, i) => C.flicker(fl, t, i + 2)); lsL.intensity = 3.2 * (0.93 + 0.07 * Math.sin(t * 8));
      smoke.forEach((m, i) => { const u = ((t * 0.28 + i / smoke.length) % 1); m.position.set(0.05 * Math.sin(t * 1.1 + i * 2.3) * (0.3 + u) + 0.08 * u * Math.sin(i), 0.95 + u * 1.4, 0.04 * Math.cos(t * 0.9 + i)); m.scale.setScalar(0.12 + 0.42 * u); m.material.opacity = 0.22 * Math.sin(Math.PI * u); });
      const aT = f.angel_at != null ? k.at(f.angel_at) - 0.2 : 1e9, a = ramp(t, aT, aT + 1.0);
      ang.set(t, a, 0.15); glory.intensity = 1.8 * a;
      const shield = ramp(t, aT + 0.3, aT + 0.8) * (1 - ramp(t, (f.quote_at != null ? k.at(f.quote_at) : aT + 3) + 0.5, (f.quote_at != null ? k.at(f.quote_at) : aT + 3) + 1.3));
      z.setBlink(C.blink(t, 6, 4.1));
      z.group.rotation.y = lerp(0.45, 0.95, ramp(t, aT, aT + 0.8)); // turns from the altar toward the angel
      z.head.rotation.set(lerp(0.22, -0.05, ramp(t, aT, aT + 0.8)), 0, 0);
      z.arms[0].rotation.set(lerp(-0.75, -0.2, ramp(t, aT - 0.3, aT + 0.2)), 0, -0.25); // hand over the altar, lowered as the angel appears
      z.arms[1].rotation.set(lerp(-0.3, -2.1, shield), 0, 0.15 + 0.35 * shield);
      const qT = f.quote_at != null ? k.at(f.quote_at) - 0.2 : null, dT = f.doubt_at != null ? k.at(f.doubt_at) - 0.2 : null, gT = f.gabriel_at != null ? k.at(f.gabriel_at) : null;
      const shots = [];
      if (aT > k.end) shots.push({ t0: k.start, t1: k.end, pos: [[0.5, 1.6, 4.1], [0.4, 1.55, 3.7]], look: [[-0.2, 1.2, -0.05], [-0.18, 1.2, -0.05]], fov: 40 });
      else {
        shots.push({ t0: k.start, t1: aT + 0.2, pos: [[0.5, 1.6, 4.1], [0.4, 1.55, 3.7]], look: [[-0.2, 1.2, -0.05], [-0.18, 1.2, -0.05]], fov: 40 });
        const tW = qT ?? k.end; shots.push({ t0: aT + 0.2, t1: tW, pos: [[0.15, 1.65, 4.8], [0.15, 1.62, 4.4]], look: [[0.15, 1.2, -0.2], [0.15, 1.22, -0.2]], fov: 44 });
        if (qT) shots.push({ t0: qT, t1: dT ?? k.end, pos: [[-0.55, 1.65, 2.2], [-0.5, 1.66, 2.0]], look: [[0.75, 1.6, -0.55], [0.75, 1.62, -0.55]], fov: 40 }); // the angel, seen past Zacharias' shoulder
        if (dT) shots.push({ t0: dT, t1: gT ?? k.end, pos: [[0.55, 1.6, 2.6], [0.5, 1.6, 2.4]], look: [[-0.5, 1.35, 0.35], [-0.5, 1.35, 0.35]], fov: 38 }); // Zacharias, unsure
        if (gT) shots.push({ t0: gT, t1: k.end, pos: [[0.1, 1.65, 2.9], [0.15, 1.66, 2.7]], look: [[0.8, 1.55, -0.55], [0.8, 1.56, -0.55]], fov: 40 });
      }
      applyShot(cam, shots, t);
      return { exposure: 1.15 - 0.15 * a, bloom: 0.35 - 0.12 * a };
    },
  };
}

// ---------------------------------------------------------------- temple_court (Luke 1:21-22: the people wait; he comes out and makes signs)
function temple_court(f) {
  const scene = new THREE.Scene(); scene.background = C.gradientTexture([[0, '#8fb0d8'], [0.6, '#f0d2a8'], [1, '#f7e2bf']]);
  const stone = clay('#d6c3a2', { bump: 1.8 }), dark = clay('#b49c78', { bump: 1.8 });
  scene.add(mesh(new THREE.PlaneGeometry(30, 30), clay('#cdb894', { bump: 1.6 }), { rot: [-Math.PI / 2, 0, 0] }));
  scene.add(mesh(rbox(9, 4.2, 0.6, 0.1), stone, { pos: [0, 2.1, -3.2] }));
  for (let i = 0; i < 3; i++) scene.add(mesh(rbox(3.2 - i * 0.4, 0.16, 0.5, 0.04), dark, { pos: [0, 0.08 + i * 0.16, -2.6 - i * 0.18] }));
  scene.add(mesh(rbox(1.3, 2.3, 0.1, 0.05), glow(1.0, 0.78, 0.5), { pos: [0, 1.6, -2.88], shadow: false })); // warm light inside the doorway
  for (const x of [-1.05, 1.05]) scene.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.6, 24), stone, { pos: [x, 1.8, -2.6] }));
  for (const x of [-3.2, -2.2, 2.2, 3.2]) scene.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 24), stone, { pos: [x, 1.9, -2.4] }));
  const z = C.buildFigure(PRIEST); z.group.position.set(0, 0.48, -2.35); scene.add(z.group);
  const crowd = [
    { skin: '#8d5f3e', robe: '#5f6f8a', trim: '#3f4a5e', cover: '#d8c9a8', band: '#4a3220', beard: '#2a1d14', seed: 81 },
    { h: 0.95, skin: '#a87650', robe: '#a0603e', trim: '#6e3f28', cover: '#efe6d4', band: null, sash: '#e0c58e', beard: null, adult: true, cheeks: false, seed: 82 },
    { skin: '#9c6a45', robe: '#6f7f5a', trim: '#4a5a3a', cover: '#f3eee2', band: '#5a3e26', beard: '#3a2a1c', seed: 83 },
    { h: 0.95, skin: '#b27a52', robe: '#7d6346', trim: '#5a4430', cover: '#e0d4bc', band: null, sash: '#cdb98c', beard: null, adult: true, cheeks: false, seed: 84 },
  ].map((o, i) => { const c = C.buildFigure(o); c.group.position.set([-1.5, -0.55, 0.6, 1.5][i], 0, [0.3, 0.75, 0.7, 0.25][i]); c.group.rotation.y = Math.PI + [0.35, 0.12, -0.12, -0.35][i]; scene.add(c.group); return c; });
  scene.add(new THREE.HemisphereLight(0xfff0dc, 0x8a6a48, 1.0));
  const sun = new THREE.DirectionalLight(0xffe0b8, 2.3); sun.position.set(4, 6, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4 }); scene.add(sun);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1165,
    update(t, k) {
      const u = ramp(t, k.start, k.start + 1.2);
      z.group.position.z = lerp(-2.75, -2.25, u); z.setBlink(C.blink(t, 7, 3.9));
      const sg = ramp(t, k.start + 0.8, k.start + 1.3);
      z.arms[0].rotation.set(-1.3 * sg + 0.25 * sg * Math.sin(t * 5), 0, -0.25); // beckoning, without words
      z.arms[1].rotation.set(-0.9 * sg + 0.3 * sg * Math.sin(t * 5 + 1.6), 0, 0.3);
      crowd.forEach((c, i) => { c.setBlink(C.blink(t, 20 + i, 3.6)); c.head.rotation.x = -0.1; c.arms[0].rotation.set(-0.3, 0, -0.15); c.arms[1].rotation.set(-0.3, 0, 0.15); });
      applyShot(cam, [
        { t0: k.start, t1: k.start + (k.end - k.start) * 0.45, pos: [[2.6, 2.3, 3.6], [2.3, 2.25, 3.2]], look: [[0, 1.2, -1.8], [0, 1.25, -2.0]], fov: 40 },
        { t0: k.start + (k.end - k.start) * 0.45, t1: k.end, pos: [[2.0, 2.15, 0.1], [1.85, 2.12, -0.1]], look: [[0, 1.6, -2.3], [0, 1.62, -2.3]], fov: 40 }, // from the side, in front of the crowd (he stands on the steps)
      ], t);
      return { exposure: 1.0, bloom: 0.3 };
    },
  };
}

// ---------------------------------------------------------------- home (Zacharias and Elisabeth)
function home(f) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a120d');
  const wall = clay('#c9ad86', { bump: 1.8 });
  scene.add(mesh(new THREE.PlaneGeometry(10, 10), clay('#8a6d50', { bump: 1.6 }), { rot: [-Math.PI / 2, 0, 0] }));
  scene.add(mesh(rbox(6, 3.2, 0.3, 0.1), wall, { pos: [0, 1.6, -1.6] }));
  scene.add(mesh(rbox(0.3, 3.2, 4, 0.1), wall, { pos: [-2.4, 1.6, 0.2] }), mesh(rbox(0.3, 3.2, 4, 0.1), wall, { pos: [2.4, 1.6, 0.2] }));
  const wn = new THREE.Group(); wn.position.set(1.25, 2.05, -1.44);
  wn.add(mesh(new THREE.PlaneGeometry(0.55, 0.45), new THREE.MeshBasicMaterial({ map: C.gradientTexture([[0, '#f6c98a'], [1, '#e9a860']]) }), { shadow: false }));
  const wf = clay('#6e4a2c');
  wn.add(mesh(rbox(0.65, 0.06, 0.06, 0.02), wf, { pos: [0, 0.255, 0.02] }), mesh(rbox(0.65, 0.06, 0.06, 0.02), wf, { pos: [0, -0.255, 0.02] }));
  wn.add(mesh(rbox(0.06, 0.5, 0.06, 0.02), wf, { pos: [0.3, 0, 0.02] }), mesh(rbox(0.06, 0.5, 0.06, 0.02), wf, { pos: [-0.3, 0, 0.02] })); scene.add(wn);
  const tbl = new THREE.Group(); tbl.position.set(-1.35, 0, -0.85);
  tbl.add(mesh(rbox(0.7, 0.06, 0.45, 0.02), clay('#7b5a3a'), { pos: [0, 0.55, 0] }));
  for (const [x, zz] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) tbl.add(mesh(rbox(0.05, 0.55, 0.05, 0.02), clay('#6b4a2e'), { pos: [x, 0.275, zz] }));
  const lamp = C.buildOilLamp(0); lamp.position.set(0, 0.6, 0); tbl.add(lamp); scene.add(tbl);
  const z = C.buildFigure(PRIEST); z.group.position.set(0.42, 0, 0.2); z.group.rotation.y = -0.18; scene.add(z.group);
  const e = C.buildFigure(ELISABETH); e.group.position.set(-0.42, 0, 0.25); e.group.rotation.y = 0.18; scene.add(e.group);
  scene.add(new THREE.HemisphereLight(0xffe2c0, 0x2a1a10, 0.55));
  const key = new THREE.SpotLight(0xffd7a8, 12, 10, 0.6, 0.7, 1.2); key.position.set(0.8, 3.3, 2.8); key.target.position.set(0, 1.0, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const warm = new THREE.PointLight(0xffb060, 0, 5, 1.4); warm.position.set(0, 2.2, 1.2); scene.add(warm);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1165,
    update(t, k) {
      lamp.userData.light.intensity = 2.4; C.flicker(lamp.userData.flame, t, 4);
      const joy = f.joy ? ramp(t, k.start, k.start + 1.2) : 0;
      warm.intensity = 3 * joy;
      z.setBlink(C.blink(t, 8, 4.2)); e.setBlink(C.blink(t, 9, 3.8));
      z.group.rotation.y = lerp(-0.18, -0.6, joy); e.group.rotation.y = lerp(0.18, 0.6, joy); // turn toward each other in joy
      z.head.rotation.set(lerp(0.12, 0.02, joy), 0, 0); e.head.rotation.set(lerp(0.12, 0.02, joy), 0, 0);
      z.arms[0].rotation.set(-0.3, 0, -0.15); z.arms[1].rotation.set(lerp(-0.3, -0.9, joy), 0, lerp(0.15, -0.25, joy));
      e.arms[0].rotation.set(lerp(-0.3, -0.85, joy), 0, lerp(-0.15, 0.3, joy)); e.arms[1].rotation.set(-0.5, 0, 0.35);
      applyShot(cam, [{ t0: k.start, t1: k.end, pos: [[0.0, 1.6, 4.6], [0.0, 1.55, 4.2]], look: [[0, 1.15, 0.2], [0, 1.15, 0.2]], fov: 40 }], t);
      return { exposure: 1.1, bloom: 0.35 };
    },
  };
}

// ---------------------------------------------------------------- wedding_night (Matthew 25:1-13, the ten virgins)
// Ten young women with small clay oil lamps on a night road by a wedding house. The bridegroom is never shown:
// his coming is a warm light from the right and the open doorway. Fields (refs): foolish_at, sleep_at, cry_at,
// out_at, leave_at, come_at, shut_at, watch_at.
function wedding_night(f) {
  let self;
  const scene = new THREE.Scene(); scene.background = C.gradientTexture([[0, '#050918'], [0.6, '#121a40'], [1, '#262a55']]);
  scene.add(C.stars(700, 60, 15, 0.08));
  scene.add(mesh(new THREE.PlaneGeometry(60, 60), clay('#4a4232', { bump: 2 }), { rot: [-Math.PI / 2, 0, 0] }));
  scene.add(mesh(new THREE.PlaneGeometry(1.6, 30), clay('#6b5d46', { bump: 1.6 }), { pos: [-1.2, 0.005, -4], rot: [-Math.PI / 2, 0, 0.25] }));
  const wall = clay('#b9a07a', { bump: 1.8 });
  const house = new THREE.Group(); house.position.set(2.1, 0, -1.4); scene.add(house);
  house.add(mesh(rbox(3.0, 2.6, 2.4, 0.08), wall, { pos: [0, 1.3, -0.6] }));
  house.add(mesh(rbox(3.1, 0.12, 2.5, 0.04), wall, { pos: [0, 2.62, -0.6] }));
  const doorGlow = mesh(new THREE.PlaneGeometry(0.85, 1.6), glow(0.85, 0.62, 0.34), { pos: [-0.45, 0.8, 0.61], shadow: false }); house.add(doorGlow);
  const hinge = new THREE.Group(); hinge.position.set(-0.87, 0, 0.62); house.add(hinge);
  const door = mesh(rbox(0.84, 1.62, 0.06, 0.02), clay('#6b4528', { bump: 1.2 }), { pos: [0.42, 0.81, 0] }); hinge.add(door);
  const niche = C.buildOilLamp(0); niche.position.set(0.35, 1.25, 0.66); house.add(niche); // a lamp in the wall niche by the door
  house.add(mesh(rbox(0.3, 0.05, 0.14, 0.02), wall, { pos: [0.35, 1.2, 0.62] }));
  const bgL = new THREE.PointLight(0xffc070, 0, 8, 1.2); bgL.position.set(-0.45, 1.3, 1.6); house.add(bgL);
  for (const [x, z, w] of [[-4.5, -6, 1.6], [-2.2, -8, 1.3], [5.5, -7, 1.8]]) { const h = C.buildHouse(w, 1.2, 1.1, '#9a8a6c', 400 + x * 3, true); h.position.set(x, 0, z); scene.add(h); }
  const robes = [['#7a3b4f', '#5a2a3a'], ['#3f6f8a', '#2c4f66'], ['#8a6a3a', '#6a4e28'], ['#5f7a4a', '#435a33'], ['#9a5a3a', '#6e3f28'],
    ['#6a4a7a', '#4a3258'], ['#a06e48', '#7a5236'], ['#4a6a6a', '#334d4d'], ['#8a4a4a', '#663434'], ['#7a7044', '#59522f']];
  const skins = ['#9c6a45', '#a87650', '#8d5f3e', '#b27a52', '#9c6a45', '#a5704a', '#8d5f3e', '#b27a52', '#a87650', '#9c6a45'];
  const girls = robes.map(([robe, trim], i) => {
    const g = C.buildFigure({ h: 0.9, skin: skins[i], robe, trim, cover: ['#efe6d4', '#e8dcc6', '#f3eee2'][i % 3], band: null, sash: '#e0c58e', beard: null, adult: true, cheeks: false, seed: 90 + i, faceGap: 1.9, drape: [[0.254, 0.02], [0.262, -0.14], [0.285, -0.27], [0.31, -0.37]] }); // Mary's one-piece veil (passed review)
    const lamp = C.buildOilLamp(0); lamp.scale.setScalar(1.35); lamp.position.set(0.02, -0.1, 0.13); lamp.rotation.y = -Math.PI / 2; g.arms[1].userData.hand.add(lamp); g.lamp = lamp;
    const puff = C.halo(1, 'rgba(210,205,198,0.7)', 'rgba(210,205,198,0)'); puff.material.depthWrite = false; puff.material.opacity = 0; lamp.add(puff); g.puff = puff; // smoke wisp when it goes out
    if (i < 5) { const jar = new THREE.Group(); const jc = clay('#d2a46a'); jar.add(mesh(sphere(1, 18), jc, { scale: [0.07, 0.085, 0.07] }), mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.05, 14), jc, { pos: [0, 0.09, 0] }), mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 16), jc, { pos: [0, 0.115, 0], rot: [Math.PI / 2, 0, 0] })); jar.position.set(-0.07, -0.1, 0.05); g.arms[0].userData.hand.add(jar); } // the wise carry a round clay jar of oil beside the hand
    scene.add(g.group); return g;
  });
  // wise (0-4) stand nearer the door, foolish (5-9) further along the road
  const home = girls.map((g, i) => (i < 5 ? new THREE.Vector3(-0.75 + i * 0.5, 0, -0.25) : new THREE.Vector3(-1.0 + (i - 5) * 0.5, 0, 0.6))); // two staggered rows: the foolish in front (their lamps go out in plain view), the wise behind, nearer the door
  scene.add(new THREE.HemisphereLight(0x6a7ac0, 0x2a2018, 0.55));
  const moon = new THREE.DirectionalLight(0xa9bcff, 0.6); moon.position.set(-4, 7, 4); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4 }); scene.add(moon);
  const fill = new THREE.DirectionalLight(0xffd2a0, 0.5); fill.position.set(2, 3, 6); scene.add(fill);
  const coming = new THREE.PointLight(0xffd090, 0, 14, 1.2); coming.position.set(6, 2, 1); scene.add(coming);
  const cam = C.camera();
  return self = {
    scene, cam, captionTop: 1165,
    update(t, k) {
      const T = (r) => (f[r] != null ? k.at(f[r]) : 1e9);
      const tWi = T('wise_at'), tF = T('foolish_at'), tS = T('sleep_at'), tC = T('cry_at'), tO = T('out_at'), tL = T('leave_at'), tB = T('come_at'), tShut = T('shut_at'), tW = T('watch_at');
      const sleep = ramp(t, tS, tS + 0.8) * (1 - ramp(t, tC, tC + 0.7));
      const out = ramp(t, tO + 0.3, tO + 0.9), leave = clamp((t - tL) / 2.2), enter = clamp((t - tB - 0.4) / 2.0);
      const shut = ramp(t, tShut + 0.2, tShut + 1.0);
      girls.forEach((g, i) => {
        const wise = i < 5, p = home[i];
        g.setBlink(sleep > 0.5 ? 0.1 : C.blink(t, 40 + i, 3.6 + (i % 3) * 0.4));
        let x = p.x, z = p.z;
        if (!wise && t > tL) { x = p.x - 3.2 * easeInOut(leave); z = p.z - 3.0 * easeInOut(leave); } // away down the road
        const enterI = clamp((t - tB - 0.4 - (4 - i) * 0.45) / 1.5); // one after another, nearest the door first
        if (wise && t > tB) { const d = new THREE.Vector3(1.65, 0, -0.6); x = lerp(p.x, d.x, easeInOut(enterI)); z = lerp(p.z, d.z - 0.35 * clamp(enterI * 2 - 1), easeInOut(enterI)); }
        g.group.position.set(x, -0.2 * sleep + 0.02 * Math.abs(Math.sin(t * 7 + i)) * ((!wise && leave > 0 && leave < 1) || (wise && enterI > 0 && enterI < 1) ? 1 : 0), z);
        g.group.visible = !(wise && enterI > 0.97) && !(!wise && leave > 0.97);
        let ry = (i % 2 ? 0.12 : -0.12);
        if (!wise && t > tL) ry = lerp(ry, -2.35, ramp(t, tL, tL + 0.5)); // backs to us as they go if (wise && t > tB) ry = lerp(ry, 2.2, ramp(t, tB, tB + 0.6));
        g.group.rotation.set(0.1 * sleep, ry, 0);
        g.head.rotation.set(0.15 + 0.45 * sleep, 0, 0);
        g.arms[1].rotation.set(-0.55 + 0.3 * sleep, 0, 0.2); g.arms[0].rotation.set(wise ? -0.6 : -0.25, 0, -0.18); // lamp held low at the side, arm visible
        const lit = wise ? 1 : 1 - out, low = 1 - 0.45 * sleep;
        g.lamp.userData.flame.scale.setScalar(Math.max(0.001, lit * low)); g.lamp.userData.flame.visible = lit > 0.02;
        g.lamp.userData.light.intensity = 0.9 * lit * low; C.flicker(g.lamp.userData.flame, t, i);
        if (!wise) { const u = clamp((t - tO - 0.5) / 1.4); g.puff.position.set(0.11, 0.04 + 0.16 * u, 0); g.puff.scale.setScalar(0.02 + 0.07 * u); g.puff.material.opacity = 0.35 * Math.sin(Math.PI * u) * (u > 0 && u < 1 ? 1 : 0); }
      });
      niche.userData.light.intensity = 0.8; C.flicker(niche.userData.flame, t, 31);
      coming.intensity = 6 * ramp(t, tC, tC + 1.2) * (1 - shut);
      hinge.rotation.y = 1.45 * (1 - shut); bgL.intensity = 2.2 * (1 - 0.85 * shut) * ramp(t, tC - 0.5, tC + 0.6) + 0.4;
      doorGlow.material.opacity = 1;
      const WIDE = { pos: [[0.35, 2.55, 5.8], [0.3, 2.45, 5.4]], look: [[0.2, 0.95, 0.05], [0.2, 0.95, 0.0]], fov: 48 };
      const FOOL = { pos: [[0.15, 1.6, 3.1], [0.1, 1.58, 2.85]], look: [[0.0, 1.05, 0.6], [0.0, 1.07, 0.6]], fov: 46, capTop: 1440 };
      const WISE = { pos: [[0.35, 2.5, 2.6], [0.3, 2.45, 2.4]], look: [[0.25, 1.15, -0.3], [0.25, 1.17, -0.3]], fov: 46, capTop: 560 }; // from above the front row, onto the back row (the wise, with their jars)
      const DOOR = { pos: [[-0.4, 2.3, 3.4], [-0.2, 2.25, 3.1]], look: [[1.5, 1.0, -0.8], [1.55, 1.0, -0.8]], fov: 44 }; // from behind them as they walk in
      const NICHE = { pos: [[1.75, 1.4, 1.9], [1.8, 1.4, 1.6]], look: [[2.15, 1.1, -0.8], [2.18, 1.12, -0.8]], fov: 40 };
      const cuts = [[k.start, WIDE], [tWi, WISE], [tF, FOOL], [tS, WIDE], [tC, WISE], [tO, FOOL], [tL, WIDE], [tB, DOOR], [tW, NICHE]].filter(([c]) => c < k.end);
      const shots = cuts.map(([c, sh], j) => ({ t0: j ? c - 0.2 : c, t1: j + 1 < cuts.length ? cuts[j + 1][0] - 0.2 : k.end, ...sh }));
      const cur = shots.filter((sh) => t >= sh.t0).pop(); self.captionTop = cur && cur.capTop ? cur.capTop : 1165; // close shots: captions kept off the faces
      applyShot(cam, shots, t);
      return { exposure: 1.2, bloom: 0.32 };
    },
  };
}


// ---------------------------------------------------------------- "One verse for your moment" (modern series, 4 Dec 2026)
// A modern bedroom at night with Mateo (cast) sitting up in bed with his phone. shot: wide | close.
// calm_at (ref): warm light comes in through the window, he lifts his head and smiles (the "In simple words" beat).
// clock: text on the bedside clock (default "1:00").
function lockScreen(f) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 1200; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1200); g.addColorStop(0, '#2b2a55'); g.addColorStop(1, '#5a3a6a'); x.fillStyle = g; x.fillRect(0, 0, 600, 1200);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = '200px "Arial Rounded MT Bold"'; x.fillText(f.clock || '1:00', 300, 360);
  x.font = '38px "Arial Rounded MT Bold"'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(f.date ?? '', 300, 140);
  (f.notes || []).forEach(([who, txt], i) => {
    const y = 470 + i * 200; x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.roundRect(40, y, 520, 170, 34); x.fill();
    x.textAlign = 'left'; x.fillStyle = '#3a2346'; x.font = '40px "Arial Rounded MT Bold"'; x.fillText(who, 80, y + 62);
    x.fillStyle = '#4a4a55'; x.font = '36px "Arial Rounded MT Bold"'; x.fillText(txt, 80, y + 122);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function bedroom(scene, f) {
  scene.background = new THREE.Color('#141026');
  scene.add(mesh(new THREE.PlaneGeometry(10, 10), clay('#5b4a5e', { bump: 1.4 }), { rot: [-Math.PI / 2, 0, 0] }));
  const wall = clay('#4a4268', { bump: 1.6 });
  scene.add(mesh(rbox(6, 3.4, 0.3, 0.1), wall, { pos: [0, 1.7, -1.6] }));
  scene.add(mesh(rbox(0.3, 3.4, 4.4, 0.1), wall, { pos: [-2.2, 1.7, 0.3] }), mesh(rbox(0.3, 3.4, 4.4, 0.1), wall, { pos: [2.2, 1.7, 0.3] }));
  // window (night sky, a dawn layer fades in at calm_at) with a moon
  const wn = new THREE.Group(); wn.position.set(-1.05, 1.95, -1.44); scene.add(wn);
  wn.add(mesh(new THREE.PlaneGeometry(0.9, 0.75), new THREE.MeshBasicMaterial({ map: C.gradientTexture([[0, '#2a3470'], [1, '#121530']]) }), { shadow: false }));
  const dawn = new THREE.MeshBasicMaterial({ map: C.gradientTexture([[0, '#ffd28a'], [0.6, '#f5a35c'], [1, '#c8705a']]), transparent: true, opacity: 0 });
  wn.add(mesh(new THREE.PlaneGeometry(0.9, 0.75), dawn, { pos: [0, 0, 0.005], shadow: false }));
  const moon = mesh(sphere(0.07, 24), glow(1.6, 1.55, 1.3), { pos: [0.22, 0.18, 0.01], shadow: false }); wn.add(moon);
  const wf = clay('#e8dcc8');
  wn.add(mesh(rbox(1.0, 0.07, 0.07, 0.02), wf, { pos: [0, 0.41, 0.02] }), mesh(rbox(1.0, 0.07, 0.07, 0.02), wf, { pos: [0, -0.41, 0.02] }));
  wn.add(mesh(rbox(0.07, 0.82, 0.07, 0.02), wf, { pos: [0.47, 0, 0.02] }), mesh(rbox(0.07, 0.82, 0.07, 0.02), wf, { pos: [-0.47, 0, 0.02] }), mesh(rbox(0.05, 0.75, 0.05, 0.02), wf, { pos: [0, 0, 0.02] }));
  // bed: headboard at the wall, foot toward the camera
  const bed = new THREE.Group(); scene.add(bed);
  bed.add(mesh(rbox(1.5, 0.9, 0.12, 0.05), clay('#6e4a32'), { pos: [0, 0.75, -1.38] }));
  bed.add(mesh(rbox(1.5, 0.32, 2.1, 0.05), clay('#6e4a32'), { pos: [0, 0.2, -0.3] }));
  bed.add(mesh(rbox(1.42, 0.16, 2.04, 0.07), clay('#efe6d6', { bump: 0.4 }), { pos: [0, 0.43, -0.3] }));
  bed.add(mesh(rbox(0.9, 0.2, 0.36, 0.09), clay('#f6f0e4', { bump: 0.3 }), { pos: [0, 0.6, -1.14], rot: [-0.35, 0, 0] }));
  bed.add(mesh(rbox(1.48, 0.2, 1.5, 0.09), clay('#7a2e3e', { bump: 0.5 }), { pos: [0, 0.6, 0.0] })); // duvet over his legs
  // bedside table and clock
  const ns = new THREE.Group(); ns.position.set(1.15, 0, -1.05); scene.add(ns);
  ns.add(mesh(rbox(0.5, 0.55, 0.45, 0.04), clay('#8a6446'), { pos: [0, 0.275, 0] }));
  ns.add(mesh(rbox(0.3, 0.16, 0.12, 0.03), clay('#2a2a30'), { pos: [0, 0.63, 0.02] }));
  const ct = C.textTexture(f.clock || '1:00', { px: 90, color: '#ff8a5a', bg: '#1a1416', pad: 20 });
  ns.add(mesh(new THREE.PlaneGeometry(0.25, 0.25 / ct.userData.aspect), new THREE.MeshBasicMaterial({ map: ct }), { pos: [0, 0.63, 0.082], shadow: false }));
  const m = C.buildMateo(); m.group.position.set(0, 0.47, -0.86); m.setSit(1); scene.add(m.group);
  const phone = new THREE.Group(); const pt = lockScreen(f);
  phone.scale.setScalar(0.78); phone.add(mesh(rbox(0.17, 0.33, 0.02, 0.025), clay('#26272b', { bump: 0.2 })));
  phone.add(mesh(new THREE.PlaneGeometry(0.15, 0.3), new THREE.MeshBasicMaterial({ map: pt }), { pos: [0, 0, -0.011], rot: [0, Math.PI, 0], shadow: false })); // screen faces Mateo
  phone.rotation.x = -0.55; m.body.add(phone);
  const pl = new THREE.PointLight(0xbcd0ff, 0.7, 0.9, 1.8); pl.position.set(0, m.shoulderY - 0.1, 0.3); m.body.add(pl);
  scene.add(new THREE.HemisphereLight(0x9aa0e0, 0x2a1a20, 1.0));
  const moonL = new THREE.DirectionalLight(0x9fb0ff, 0.9); moonL.position.set(-2, 3, 2); scene.add(moonL);
  const key = new THREE.SpotLight(0xc8ccff, 6, 10, 0.7, 0.7, 1.2); key.position.set(1.2, 3.2, 2.6); key.target.position.set(0, 0.9, -0.6);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const warm = new THREE.SpotLight(0xffc27a, 0, 9, 0.55, 0.6, 1.1); warm.position.set(-1.1, 2.3, -0.9); warm.target.position.set(0, 1.0, -0.6); scene.add(warm, warm.target);
  const warmFill = new THREE.PointLight(0xffb870, 0, 5, 1.3); warmFill.position.set(0.3, 1.8, 0.8); scene.add(warmFill);
  return { m, phone, pl, dawn, moon, warm, warmFill };
}
function night_room(f) {
  const scene = new THREE.Scene(); const R = bedroom(scene, f); const { m } = R;
  const cam = C.camera();
  const shots = {
    wide: [[[0, 1.75, 4.1], [0, 1.7, 3.7]], [[0, 1.12, -0.6], [0, 1.12, -0.6]], 40],
    close: [[[0.1, 1.5, 2.15], [0.08, 1.47, 1.9]], [[0, 1.22, -0.7], [0, 1.22, -0.7]], 38],
  };
  const [sp, sl, sf] = shots[f.shot || 'wide'];
  return {
    scene, cam, captionTop: f.captionTop ?? (f.shot === 'close' ? 1560 : 1290),
    update(t, k) {
      const calm = f.calm_at != null ? ramp(t, k.at(f.calm_at) - 0.3, k.at(f.calm_at) + 1.2) : (f.calm ? 1 : 0);
      m.setMouth(0); m.smile.visible = calm > 0.5; m.setBlink(C.blink(t, 6, 3.6));
      m.head.rotation.set(lerp(0.32, -0.05, calm), lerp(0, -0.1, calm) + 0.04 * Math.sin(t * 0.7), 0);
      const rx = lerp(1.05, 0.55, calm); R.phone.position.set(0, m.shoulderY - m.armLen * Math.cos(rx) + 0.02, m.armLen * Math.sin(rx) + 0.03); R.phone.rotation.x = lerp(-0.55, -1.2, calm);
      m.arms[0].rotation.set(-rx, 0, 0.28); m.arms[1].rotation.set(-rx, 0, -0.28);
      R.pl.intensity = lerp(0.7, 0.0, calm);
      R.dawn.opacity = calm; R.moon.visible = calm < 0.6; R.warm.intensity = 14 * calm; R.warmFill.intensity = 2.0 * calm;
      applyShot(cam, [{ t0: k.start, t1: k.end, pos: sp, look: sl, fov: sf }], t);
      return { exposure: lerp(1.15, 1.1, calm), bloom: 0.25 + 0.05 * calm };
    },
  };
}
// The phone lying face-up on the duvet, seen from above (it is shown to the viewer, not read): lock screen + notes.
function phone_screen(f) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a1a24');
  scene.add(mesh(new THREE.PlaneGeometry(6, 6), clay('#7a2e3e', { bump: 0.8 }), { rot: [-Math.PI / 2, 0, 0] }));
  const ph = new THREE.Group(); scene.add(ph);
  ph.add(mesh(rbox(0.62, 0.04, 1.22, 0.08), clay('#26272b', { bump: 0.2 }), { pos: [0, 0.02, 0] }));
  ph.add(mesh(new THREE.PlaneGeometry(0.56, 1.12), new THREE.MeshBasicMaterial({ map: lockScreen(f) }), { pos: [0, 0.041, 0], rot: [-Math.PI / 2, 0, 0], shadow: false }));
  ph.rotation.y = 0.12;
  scene.add(new THREE.HemisphereLight(0x9aa0d8, 0x2a1a20, 0.6));
  const pl = new THREE.PointLight(0xbcd0ff, 2.5, 3, 1.4); pl.position.set(0, 0.4, 0); scene.add(pl);
  const cam = C.camera();
  return {
    scene, cam, captionTop: f.captionTop ?? 1560,
    update(t, k) {
      applyShot(cam, [{ t0: k.start, t1: k.end, pos: [[0.02, 3.0, 0.05], [0.0, 2.75, 0.04]], look: [[0, 0, -0.12], [0, 0, -0.12]], fov: 40 }], t);
      return { exposure: 1.0, bloom: 0.25 };
    },
  };
}
// The verse card: the verse pressed into a clay tablet, lit by a small clay oil lamp ("Lamp & Clay").
// The exact text and its reference are HTML (sharp and exact); the tablet, ledge and lamp are 3D clay.
function verse_card(f) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#120a06');
  scene.add(mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ map: C.radialTexture('rgba(64,36,18,1)', 'rgba(12,6,3,1)', 512) }), { pos: [0, 0.1, -2.5], shadow: false }));
  scene.add(mesh(rbox(3.2, 0.14, 1.0, 0.05), clay('#5a3a26', { bump: 1.2 }), { pos: [0, -0.58, 0.1] })); // ledge
  const tab = new THREE.Group(); tab.position.set(0, 0.25, -0.05); tab.rotation.x = -0.07; scene.add(tab); // leans back on the ledge
  tab.add(mesh(rbox(1.3, 1.52, 0.16, 0.14), clay('#cf9a72', { bump: 2.6 })));
  const lamp = C.buildOilLamp(0); lamp.scale.setScalar(1.5); lamp.position.set(0.5, -0.48, 0.5); lamp.rotation.y = Math.PI + 0.35; scene.add(lamp);
  const fl = lamp.userData.flame; fl.scale.setScalar(0.62);
  const lampL = new THREE.PointLight(0xffa860, 1.4, 3, 1.4); lampL.position.set(0.3, -0.1, 0.8); scene.add(lampL);
  scene.add(new THREE.HemisphereLight(0xffd8b0, 0x1a0c06, 0.55));
  const key = new THREE.SpotLight(0xffe0bc, 7, 9, 0.5, 0.8, 1.2); key.position.set(-1.4, 2.4, 2.6); key.target.position.set(0, 0.15, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const r = C.rng(9); const dust = [];
  for (let i = 0; i < 26; i++) { const d = mesh(sphere(0.005 + r() * 0.008, 8), glow(1.2, 0.95, 0.55), { pos: [(r() - 0.5) * 3.0, (r() - 0.5) * 3.4, -1.6 + r() * 0.8], shadow: false }); d.userData.v = 0.04 + r() * 0.08; d.userData.p = r() * 3.4; scene.add(d); dust.push(d); }
  const cam = C.camera();
  const dom = document.createElement('div'); dom.className = 'verse tablet';
  dom.innerHTML = `<div class="vt">${f.text}</div><div class="vr">${f.ref}</div>`; document.getElementById('overlay').appendChild(dom);
  return {
    scene, cam, captionTop: 1500, hideCaption: true, dom,
    update(t, k) {
      dust.forEach((d) => { d.position.y = ((d.userData.p + t * d.userData.v) % 3.4) - 1.5; }); // dust drifts behind the tablet
      lampL.intensity = 1.4 * C.flicker(fl, t, 2.3);
      const u = smooth(clamp((t - k.start) / Math.max(0.1, k.end - k.start)));
      cam.position.set(0, 0.02, lerp(4.25, 4.1, u)); cam.lookAt(0, 0.02, 0);
      return { exposure: 1.0, bloom: 0.22 };
    },
  };
}

// ---------------------------------------------------------------- wreath (Advent wreath on a table, candles lit one by one)
// scale (default 1), lit=[{i: candle 0-3, at: ref | "start"}], shot: "wide" | "close"
function wreath(f) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1c100b');
  scene.add(mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ map: C.radialTexture('rgba(78,44,22,1)', 'rgba(16,8,5,1)', 512) }), { pos: [0, 0.6, -2.5], shadow: false }));
  scene.add(mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 64), clay('#7a5238', { bump: 0.8 }), { pos: [0, -0.06, 0] }));
  const sc = f.scale ?? 1;
  let w;
  if (f.style === 'wheel') { // Wichern's 1839 ring: a bare wooden wheel with many small candles (no greenery; fir came about 1860)
    const g = new THREE.Group(); const N = 24; const flames = [];
    g.add(mesh(new THREE.TorusGeometry(0.55, 0.05, 14, 64), clay('#8a5a34', { bump: 1.0 }), { pos: [0, 0.12, 0], rot: [Math.PI / 2, 0, 0] }));
    for (const a of [0, Math.PI / 2]) g.add(mesh(rbox(1.1, 0.04, 0.05, 0.015), clay('#8a5a34', { bump: 1.0 }), { pos: [0, 0.1, 0], rot: [0, a, 0] })); // spokes
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.07, 20), clay('#6e4626'), { pos: [0, 0.1, 0] }));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2; const c = new THREE.Group(); c.position.set(Math.cos(a) * 0.55, 0.17, Math.sin(a) * 0.55);
      c.add(mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.14, 14), clay('#b3262e'), { pos: [0, 0.07, 0] }));
      const fl = C.flame(0.45); fl.position.y = 0.16; fl.visible = false; c.add(fl); flames.push(fl); g.add(c);
    }
    const pl = new THREE.PointLight(0xffb45e, 0, 4, 1.6); pl.position.set(0, 0.6, 0); g.add(pl);
    w = { group: g, setLit(i, on, t = 0) { /* i ignored: 'on' = fraction of candles lit */ const n = Math.floor(on * N + 0.001); flames.forEach((fl, j) => { fl.visible = j < n; fl.scale.setScalar(0.6 + 0.08 * Math.sin(t * 7 + j)); }); pl.intensity = 2.2 * on; } };
  } else w = C.buildWreath();
  w.group.scale.setScalar(sc); scene.add(w.group);
  scene.add(new THREE.HemisphereLight(0xffd8b0, 0x1a0c06, 0.5));
  const key = new THREE.SpotLight(0xffe0bc, 9, 9, 0.6, 0.8, 1.2); key.position.set(-1.4, 2.6, 2.6); key.target.position.set(0, 0.2, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const cam = C.camera();
  return {
    scene, cam, captionTop: 1300,
    update(t, k) {
      const lit = f.lit || [];
      if (f.style === 'wheel') { // one candle after another between "from" and "to"
        const a = k.at(f.wheel_from ?? 0), b = k.at(f.wheel_to ?? 0);
        w.setLit(0, ramp(t, a, b), t);
      } else for (let i = 0; i < 4; i++) {
        const d = lit.find((x) => x.i === i);
        const t0 = d ? (d.at == null || d.at === 'start' ? k.start - 1 : k.at(d.at)) : 1e9;
        w.setLit(i, d ? ramp(t, t0, t0 + 0.6) : 0, t);
      }
      const close = f.shot === 'close';
      applyShot(cam, [{ t0: k.start, t1: k.end, pos: [[0.0, close ? 1.0 : 1.5, close ? 3.0 : 3.9], [0, close ? 0.9 : 1.35, close ? 2.7 : 3.5]], look: [[0, 0.3 * sc, 0], [0, 0.3 * sc, 0]], fov: 40 }], t);
      return { exposure: 1.0, bloom: 0.4 };
    },
  };
}

export const KINDS = { wreath, hook_book, tiles, prophet, nativity, shepherds, end_card, temple, temple_court, home, wedding_night, night_room, phone_screen, verse_card };

// ---------------------------------------------------------------- the page
export async function runKit() {
  let ready; window.sceneReady = new Promise((r) => (ready = r));
  const kit = await (await fetch('kit.json')).json();
  const timings = await (await fetch('timings.json')).json();
  const R = C.createRenderer(document.body);
  document.body.insertBefore(R.renderer.domElement, document.body.firstChild);
  const OV = C.setupOverlay(timings);
  const envL = timings.envelope_lumi || [0];
  const lumiMouth = (t) => envL[Math.min(envL.length - 1, Math.max(0, Math.floor(t * 30)))] || 0;
  const TOTAL = timings.duration;
  const seg = (id) => OV.seg(id);
  const fadeEl = document.getElementById('fade'), logoEl = document.getElementById('logo'), capEl = document.querySelector('.caption');
  const endSc = kit.scenes.find((s) => s.kind === 'end_card');
  logoEl.querySelector('.sub').textContent = (endSc && endSc.f.sub) || '';

  // scene boundaries: halfway between the last beat of one scene and the first beat of the next
  const B = kit.scenes.map((s, i) => (i === 0 ? 0 : (seg(kit.scenes[i - 1].beats.at(-1)).end + seg(s.beats[0]).start) / 2));
  const E = kit.scenes.map((s, i) => (i + 1 < kit.scenes.length ? B[i + 1] : TOTAL));
  const scenes = kit.scenes.map((s, i) => {
    // ref: number = start of beat n of this scene; text = start of the caption chunk that holds it
    const at = (ref) => {
      if (typeof ref === 'number') return seg(s.beats[Math.min(ref, s.beats.length - 1)]).start;
      for (const id of s.beats) { const sg = seg(id); const c = sg.chunks.find((k) => k.text.toLowerCase().includes(String(ref).toLowerCase())); if (c) return c.start; }
      throw new Error(`kit: "${ref}" is not spoken in scene ${i} (${s.kind})`);
    };
    const endOf = (ref) => (typeof ref === 'number' ? seg(s.beats[Math.min(ref, s.beats.length - 1)]).end + 0.3 : at(ref));
    const obj = KINDS[s.kind](s.f);
    const k = { start: B[i], end: E[i], at, lumiMouth };
    const pills = (s.f.pills || []).map((p) => {
      const el = C.pill(p.text, p.place === 'bottom' ? 'cta' : p.place === 'headline' ? 'headline' : ''); el.dataset.base = 'translateX(-50%)';
      const a = i === 0 && (p.from == null) ? -1 : p.from == null ? B[i] + 0.1 : at(p.from) - 0.2;
      const b = p.to != null ? endOf(p.to) : obj.pillEnd ? obj.pillEnd(k) : E[i] - 0.15;
      return { el, a, b };
    });
    return { obj, k, pills };
  });
  window.sceneEnds = E.slice(); window.kitTotal = TOTAL; window.kitCoverAt = (kit.cover && kit.cover.t) ?? 1.4;

  window.renderAt = (t) => {
    let i = 0; for (let j = 1; j < B.length; j++) if (t >= B[j]) i = j;
    const sc = scenes[i];
    const opts = sc.obj.update(t, sc.k);
    R.render(sc.obj.scene, sc.obj.cam, opts);
    let fade = 0; // the end card holds to the last frame
    for (let j = 1; j < B.length; j++) fade = Math.max(fade, 1 - Math.abs(t - B[j]) / 0.22);
    fadeEl.style.opacity = String(clamp(fade));
    const lg = sc.obj.logo ? ramp(t, B[i] + 0.2, B[i] + 0.8) : 0;
    logoEl.style.opacity = String(lg);
    logoEl.style.transform = `translateX(-50%) scale(${0.9 + 0.1 * backOut(clamp((t - B[i] - 0.2) / 0.5))})`;
    OV.update(t);
    capEl.style.top = sc.obj.captionTop + 'px';
    const stale = OV.curStart != null && OV.curStart < B[i] - 0.05; // caption of the previous scene lingering past the cut
    capEl.style.visibility = (sc.obj.hideCaption || stale) ? 'hidden' : 'visible';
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
