// Renderer: soft studio light, contact shadows, real lens blur, then the colour grade from the style file.
import { THREE } from './clay.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export const W = 1080, H = 1920;

export function createStage(grade = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 60);
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), comp = new EffectComposer(renderer, target);
  let bg = null; // gradient backgrounds are drawn as a card at the origin, so take them out of the depth passes
  const hidden = (fn) => { const off = []; bg = scene.background; scene.background = null; scene.traverse((o) => { if (o.userData.fx && o.visible) { o.visible = false; off.push(o); } }); fn(); off.forEach((o) => (o.visible = true)); scene.background = bg; };
  const ao = new GTAOPass(scene, cam, W, H); ao.updateGtaoMaterial({ radius: 0.22, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  ao.overrideVisibility = () => { bg = scene.background; scene.background = null; scene.traverse((o) => { if (o.userData.fx) { o.userData._v = o.visible; o.visible = false; } }); }; ao.restoreVisibility = () => { scene.background = bg; scene.traverse((o) => { if (o.userData.fx) o.visible = o.userData._v; }); };
  const dof = new BokehPass(scene, cam, { focus: 3, aperture: 0.002, maxblur: 0.011 }); const dr = dof.render.bind(dof); dof.render = (...a) => hidden(() => dr(...a));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.2, 0.5, 0.95);
  const gp = new ShaderPass({ uniforms: { tDiffuse: { value: null }, sat: { value: 1.1 }, con: { value: 1.05 }, vig: { value: 0.3 }, tint: { value: new THREE.Color(1, 1, 1) }, lift: { value: 0 }, fade: { value: 0 }, seed: { value: 0 }, grain: { value: 0.02 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float sat,con,vig,lift,fade,seed,grain; uniform vec3 tint;
      void main(){ vec3 c = texture2D(tDiffuse,u).rgb*tint; float l = dot(c,vec3(.2126,.7152,.0722)); c = mix(vec3(l),c,sat); c = (c-.5)*con+.5+lift; vec2 d = (u-vec2(.5,.52))*vec2(.85,1.); c *= 1.-vig*smoothstep(.25,.85,length(d)*1.25);
      c += grain*(fract(sin(dot(u*vec2(1080.,1920.)+seed,vec2(12.9898,78.233)))*43758.5453)-.5); gl_FragColor = vec4(mix(c,vec3(0.),fade),1.); }` });
  // one bad pixel (NaN) would spread through the glow as a black block: swap it for its neighbour and cap highlights
  const clean = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; bool bad(vec3 c){ return any(isnan(c)) || any(isinf(c)) || !(dot(c,vec3(1.)) >= 0.); }
      void main(){ vec3 c = texture2D(tDiffuse,u).rgb; for (int i = 1; i < 6 && bad(c); i++) c = texture2D(tDiffuse, u + vec2(float(i)*3./1080., float(i)*2./1920.)).rgb; if (bad(c)) c = vec3(.2); gl_FragColor = vec4(min(c, vec3(12.)),1.); }` });
  for (const p of [new RenderPass(scene, cam), clean, ao, dof, bloom, new OutputPass(), gp]) comp.addPass(p);
  const pm = new THREE.PMREMGenerator(renderer), envs = new Map();
  const env = (top, side, floor, warm = 3) => { const k = [top, side, floor, warm].join(); if (!envs.has(k)) { // a simple photo tent: coloured walls and two soft boxes
      const s = new THREE.Scene(), b = (c, i, w, h, p, r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(...p); m.rotation.set(...r); s.add(m); };
      const P = Math.PI / 2; b(top, 1, 10, 10, [0, 5, 0], [P, 0, 0]); b(floor, 0.6, 10, 10, [0, -5, 0], [P, 0, 0]); for (const [p, r] of [[[0, 0, -5], 0], [[0, 0, 5], 0], [[5, 0, 0], P], [[-5, 0, 0], P]]) b(side, 0.75, 10, 10, p, [0, r, 0]);
      b('#fff2dd', warm, 3, 4, [-4.2, 2.5, 2.5], [0, P * 0.75, 0]); b('#dfeaff', warm * 0.5, 2, 4, [4.4, 1.5, 1], [0, P, 0]); envs.set(k, pm.fromScene(s, 0.035).texture); } return envs.get(k); };
  return { renderer, scene, cam, env, passes: { ao, dof, bloom, clean },
    draw(o) { renderer.toneMappingExposure = o.exposure ?? 1; dof.enabled = (o.blur ?? 1) > 0; dof.uniforms.focus.value = o.focus ?? 3; dof.uniforms.aperture.value = 0.0016 * (o.blur ?? 1); dof.uniforms.maxblur.value = (grade.maxBlur ?? 0.011) * Math.min(1.5, o.blur ?? 1);
      bloom.strength = o.bloom ?? grade.bloom ?? 0.18; const g = gp.uniforms, z = { ...grade, ...o.grade }; g.sat.value = z.saturation ?? 1.1; g.con.value = z.contrast ?? 1.05; g.vig.value = z.vignette ?? 0.3; g.lift.value = z.lift ?? 0; g.grain.value = z.grain ?? 0.02; g.tint.value.set(z.tint ?? '#ffffff'); g.seed.value = o.seed ?? 0; g.fade.value = o.fade ?? 0; comp.render(); } };
}
