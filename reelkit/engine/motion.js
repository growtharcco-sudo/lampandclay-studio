// Motion library. An act is (t, p, ctx) -> partial pose. t = seconds since the cut. Acts stack: numbers add up, the rest overrides.
// Timing is pose to pose: hold, snap with a little overshoot, hold. That is what makes it read as stop motion.
import { clamp, lerp, smooth, rng } from './clay.js';
const PI = Math.PI, TAU = PI * 2, hash = (n) => { const r = rng(Math.floor(n * 7919) + 13); return r(); };
export const snap = (t, t0 = 0.12, d = 0.18, over = 1.5) => { const x = clamp((t - t0) / d); if (x <= 0) return 0; if (x >= 1) return 1; const k = x - 1; return 1 + (over + 1) * k * k * k + over * k * k; };
export const hit = (t, t0, period) => { const n = Math.floor((t - t0) / period); return t < t0 ? -1 : (t - t0) - n * period; };
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

export const ACTS = {
  // always on: breathing, blinks, small eye darts
  live: (t, p, c) => { const s = c.seed, T = c.T + s * 3.1, n = Math.floor(T / 0.9), bl = ((T + hash(s) * 2) % 2.6) < 0.13 ? 1 : 0; return { bob: 0.004 * Math.sin(T * 2.6), head: [0.012 * Math.sin(T * 1.7), 0.02 * Math.sin(T * 1.1 + s), 0.008 * Math.sin(T * 1.3)], blink: p.noBlink || t < 0.35 ? 0 : bl, gaze: [(hash(n + s) - 0.5) * 0.14, (hash(n + s + 9) - 0.5) * 0.06] }; },
  look: (t, p) => { const k = snap(t, p.at ?? 0.14), R = PI / 180, f = p.from ?? [0, 0], to = p.to ?? [0, 0]; return { head: [lerp(f[1], to[1], k) * R * 0.7, lerp(f[0], to[0], k) * R * 0.75, (p.tilt ?? 0) * R * k], gaze: [lerp(f[0], to[0], snap(t, (p.at ?? 0.14) - 0.07, 0.08)) * R * 0.45, lerp(f[1], to[1], k) * R * 0.5] }; },
  face: (t, p) => ({ face: t < (p.at ?? 0) ? p.from ?? 'neutral' : p.to ?? p.face }),
  shock: (t, p) => { const a = p.at ?? 0.16, k = snap(t, a, 0.14, 3); return { face: t < a ? p.from ?? 'neutral' : 'shocked', head: [-0.13 * k, 0, 0], squash: 0.05 * Math.sin(clamp((t - a) / 0.2) * PI) * -1, bob: 0.018 * k, noBlink: t > a }; },
  hammer: (t, p) => { const P = p.period ?? 0.44, h = hit(t, (p.at ?? 0.18) - P, P), u = h / P, up = u < 0.12 ? 0 : u < 0.62 ? smooth((u - 0.12) / 0.5) : 1 - Math.pow((u - 0.62) / 0.38, 3); return { hands: { R: [-0.2, lerp(1.07, 1.3, up), lerp(0.43, 0.34, up)], L: [0.02, 0.9, 0.62] }, handRot: { R: [lerp(1.56, 0.5, up), 0, PI / 2], L: [-0.9, 0.2, -0.5] }, curl: { R: 1.15, L: 0.55 }, lean: 0.09 - 0.025 * up, head: [0.22 - 0.05 * up, -0.12, 0], gaze: [-0.1, 0.22], bob: u < 0.12 ? -0.006 : 0 }; },
  sand: (t, p) => { const x = 0.17 * Math.sin(t * 9); return { hands: { R: [-0.12 + x, 0.91, 0.66], L: [0.14 + x, 0.91, 0.7] }, handRot: { R: [-1.35, 0, 0.1], L: [-1.35, 0, -0.1] }, curl: { R: 0.25, L: 0.25 }, lean: 0.12, sway: -x * 0.25, head: [0.25, x * 0.6, 0], gaze: [x, 0.2] }; },
  inspect: (t) => ({ hands: { R: [-0.24, 1.14, 0.42], L: [0.24, 1.17, 0.42] }, handRot: { R: [1.5, PI + 0.3, 0], L: [1.5, PI - 0.3, 0] }, curl: { R: 0.8, L: 0.8 }, head: [0.02, 0.1 * Math.sin(t * 3), 0.07 * Math.sin(t * 3)], gaze: [0.15 * Math.sin(t * 3), 0.1] }),
  slump: (t, p) => { const k = snap(t, p.at ?? 0.1, 0.35, 0.7); return { head: [0.5 * k, 0, 0], lean: 0.1 * k, bob: -0.035 * k, face: 'sad', gaze: [0, 0.35 * k] }; },
  headInHands: () => ({ hands: { R: [-0.13, 1.3, 0.3], L: [0.13, 1.3, 0.3] }, handRot: { R: [2.6, PI + 0.3, 0], L: [2.6, PI - 0.3, 0] }, curl: { R: 0.2, L: 0.2 }, head: [0.42, 0, 0], lean: 0.1, face: 'sad', gaze: [0, 0.3] }),
  sleep: (t, p, c) => ({ rz: PI / 2, y: 0.25, face: 'asleep', hands: { R: [-0.13, 1.06, 0.26], L: [0.02, 1.0, 0.3] }, curl: { R: 0.35, L: 0.35 }, squash: 0.012 * Math.sin(c.T * 2.4), noBlink: true }),
  wake: (t, p) => { const a = p.at ?? 0.22; return { rz: PI / 2, y: 0.25, face: t < a ? 'asleep' : t < a + 0.5 ? 'shocked' : 'resolve', mouth: 'flat', hands: { R: [-0.13, 1.06, 0.26], L: [0.02, 1.0, 0.3] }, noBlink: true, gaze: [0, t < a + 0.35 ? 0 : 0.2 * (p.dir ?? -1)] }; },
  rise: (t, p) => { const k = snap(t, p.at ?? 0.08, 0.36, 1.2); return { height: lerp(p.from ?? 0.6, 1, k), squash: 0.05 * Math.sin(clamp((t - 0.1) / 0.45) * PI) * -1, head: [lerp(0.25, -0.04, k), 0, 0] }; },
  walk: (t, p, c) => { const f = (p.step ?? 2.1) * TAU * 0.5, T = c.T + (p.phase ?? 0), s = Math.sin(T * f), q = Math.cos(T * f), st = p.stride ?? 0.15, m = c.modern ? 0 : 0.2, up = c.modern ? 0.075 : 0.022, tip = c.modern ? 0.35 : 0.12; return { x: (p.vx ?? 0) * t, z: (p.vz ?? 0) * t, bob: 0.022 * Math.abs(q), sway: 0.035 * s, twist: 0.05 * q, lean: 0.045, feet: { L: [0.1, Math.max(0, q) * up, m + st * s, Math.max(0, q) * tip], R: [-0.1, Math.max(0, -q) * up, m - st * s, Math.max(0, -q) * tip] }, ...(p.hands === false ? {} : { hands: { L: [0.3, 0.64, 0.06 - 0.12 * s], R: [-0.3, 0.64, 0.06 + 0.12 * s] } }) }; },
  offer: (t, p) => { const k = snap(t, p.at ?? 0.08, 0.22), h = p.hand ?? 'L', s = h === 'L' ? 1 : -1; return { hands: { [h]: mix([0.3 * s, 0.64, 0.08], p.to ?? [0.34 * s, 0.86, 0.4], k) }, handRot: p.rot ? { [h]: p.rot } : undefined, curl: { [h]: p.curl ?? 0.25 } }; },
  fist: (t, p) => { const k = p.open ? 1 - snap(t, p.at ?? 0.14, 0.24, 0.6) : snap(t, p.at ?? 0.1, 0.12, 0.8), tr = 0.004 * Math.sin(t * 60) * (p.open ? 0 : k); return { hands: { R: [-0.16 + tr, 0.98, 0.4 + tr] }, handRot: { R: [1.15, PI + 0.35, 0.1] }, curl: { R: lerp(0.15, 1.12, k) } }; },
  hand: (t, p) => ({ hands: { [p.side ?? 'R']: p.to }, handRot: p.rot ? { [p.side ?? 'R']: p.rot } : undefined, curl: { [p.side ?? 'R']: p.curl ?? 0.3 } }),
  whisper: (t, p) => ({ lean: 0.06, sway: (p.dir ?? 1) * 0.1, hands: { [p.dir > 0 ? 'L' : 'R']: [0.12 * (p.dir ?? 1), 1.24, 0.33] }, handRot: { [p.dir > 0 ? 'L' : 'R']: [2.7, PI + 0.6 * (p.dir ?? 1), 0] }, curl: { [p.dir > 0 ? 'L' : 'R']: 0.12 }, head: [0.04, (p.dir ?? 1) * -0.35, 0.05 * Math.sin(t * 10)], gaze: [(p.dir ?? 1) * 0.45, 0.02], face: p.face ?? 'worried' }),
  belly: () => ({ hands: { R: [-0.1, 0.86, 0.4], L: [0.1, 0.82, 0.42] }, handRot: { R: [-0.35, 0, 1.2], L: [-0.35, 0, -1.2] }, curl: { R: 0.22, L: 0.22 }, head: [0.2, 0, 0], gaze: [0, 0.25] }),
  cradle: (t, p, c) => ({ hands: { R: [-0.13, 0.86, 0.36], L: [0.19, 0.95, 0.34] }, handRot: { R: [1.45, PI + 1.0, 0], L: [1.45, PI - 1.0, 0] }, curl: { R: 0.45, L: 0.45 }, sway: 0.025 * Math.sin(c.T * 1.9), head: [0.3, 0.12, 0], gaze: [0.1, 0.3] }),
  lay: (t) => { const k = snap(t, 0.3, 0.5, 0.2); return { lean: 0.2, hands: { R: [-0.2, lerp(0.86, 0.76, k), 0.43], L: [0.16, lerp(0.86, 0.76, k), 0.43] }, handRot: { R: [1.3, PI + 0.4, 0], L: [1.3, PI - 0.4, 0] }, curl: { R: 0.35, L: 0.35 }, head: [0.22, 0, 0], gaze: [0, 0.35] }; },
  hover: (t, p, c) => { const k = p.enter ? snap(t, 0.02, 0.35, 1.1) : 1; return { y: (p.y ?? 0.35) + 0.035 * Math.sin(c.T * 2.1) - (1 - k) * 0.5, wing: (p.enter ? lerp(-1.1, 0.25, k) : 0.15) + 0.14 * Math.sin(c.T * 3.2), hands: { R: mix([-0.3, 0.7, 0.1], [-0.3, 1.16, 0.38], p.raise === false ? 0 : k), L: [0.36, 0.86, 0.26] }, handRot: { R: [-2.7, 0.15, 0.1], L: [-1.2, -0.3, -0.2] }, curl: { R: 0.12, L: 0.15 } }; },
  knock: (t, p) => { const h = hit(t, (p.at ?? 0.12) - 0.2, 0.2), u = h / 0.2, n = Math.floor((t - (p.at ?? 0.12)) / 0.2), b = n < 2 ? Math.sin(clamp(u) * PI) * 0.09 : 0.07; return { hands: { R: [-0.1, 0.98, 0.48 - b] }, handRot: { R: [-1.7, 0, 0.1] }, curl: { R: 1.1 } }; },
  scrape: (t, p) => { const u = (t * 2.3 + 0.1) % 1, d = u < 0.6 ? smooth(u / 0.6) : 1 - smooth((u - 0.6) / 0.4); return { hands: { [p.hand ?? 'L']: mix(p.top ?? [0.1, 1.2, 0.55], p.bottom ?? [0.1, 1.0, 0.68], d) }, handRot: { [p.hand ?? 'L']: p.rot ?? [-1.95, 0, -1.57] }, curl: { [p.hand ?? 'L']: 0.95 }, lean: 0.13 + 0.05 * d, sway: 0.02 * d, head: [0.14, 0, 0], gaze: [0, 0.2] }; },
  screw: (t, p) => ({ hands: { R: p.R ?? [-0.16, 0.56, 0.46], L: p.L ?? [0.17, 0.5, 0.46] }, handRot: { R: [-1.45, Math.sin(t * 9) * 0.5 + 0.2, 0.35], L: [-1.3, -0.5, -0.2] }, curl: { R: 0.9, L: 0.6 }, head: [0.34, -0.06, 0.08], gaze: [-0.08, 0.35] }),
  wash: (t, p) => { const a = t * 8; return { hands: { R: [-0.02 + 0.06 * Math.cos(a), 0.98 + 0.045 * Math.sin(a), 0.5], L: [0.2, 0.98, 0.42] }, handRot: { R: [-1.5, 0, 0.9 + 0.15 * Math.sin(a)], L: [-0.9, -0.6, -0.5] }, curl: { R: 0.3, L: 0.6 }, lean: 0.08, sway: 0.02 * Math.sin(a), head: [0.28, 0, 0], gaze: [0, 0.3] }; },
  peek: (t, p) => { const k = snap(t, p.at ?? 0.1, 0.22, 2.2), d = p.dir ?? 1; return { x: lerp(-0.34 * d, 0, k), sway: -0.2 * d * k, head: [0, 0, 0], hands: { [d > 0 ? 'R' : 'L']: [-0.26 * d, 0.98, 0.22] } }; },
  hug: (t, p) => { const k = snap(t, p.at ?? 0.05, 0.24, 1.2); return { hands: { R: mix([-0.35, 1.05, 0.35], [-0.2, 1.0, 0.36], k), L: mix([0.35, 1.05, 0.35], [0.2, 1.06, 0.36], k) }, handRot: { R: [-1.3, -0.5, 0.6], L: [-1.3, 0.5, -0.6] }, curl: { R: 0.35, L: 0.35 }, head: [0.05, -0.5 * k, 0.12 * k], squash: 0.05 * Math.sin(clamp((t - 0.1) / 0.28) * PI) }; },
  shiver: (t) => ({ sway: 0.012 * Math.sin(t * 55), bob: 0.004 * Math.sin(t * 47) }),
  // down on the knees: the robe folds, the body bows. Hands are in the actor's own space
  kneel: (t, p) => { const k = snap(t, p.at ?? 0.1, p.d ?? 0.5, 0.5); return { height: lerp(1, 0.6, k), lean: (p.bow ?? 0.3) * k, head: [(p.nod ?? 0.25) * k, 0, 0], hands: { R: mix([-0.3, 0.64, 0.1], p.R ?? [-0.12, 0.52, 0.42], k), L: mix([0.3, 0.64, 0.1], p.L ?? [0.12, 0.52, 0.42], k) }, handRot: { R: [-0.9, 0.2, 0.2], L: [-0.9, -0.2, -0.2] }, curl: { R: 0.25, L: 0.25 } }; },
  // one hand goes from a to b at time `at` and stays there: a cut, a pour, a taste. Same numbers can drive the thing it holds
  reach: (t, p) => { const k = snap(t, p.at ?? 0.1, p.d ?? 0.25, p.over ?? 0.8), h = p.side ?? 'R'; return { hands: { [h]: mix(p.a, p.b, k) }, handRot: p.rot ? { [h]: p.rot } : undefined, curl: { [h]: p.curl ?? 0.9 } }; },
  nod: (t, p) => ({ head: [0.16 * Math.sin(clamp((t - (p.at ?? 0.2)) / 0.4) * PI), 0, 0] }),
};
const ADD = new Set(['x', 'z', 'bob', 'lean', 'sway', 'twist', 'squash', 'rx', 'ry']);
export function pose(list, t, ctx) {
  const out = { head: [0, 0, 0], gaze: [0, 0], hands: {}, handRot: {}, curl: {} };
  for (const a of ['live', ...list]) { const name = typeof a === 'string' ? a : a.do, p = typeof a === 'string' ? {} : a; let r;
    if (name) { if (!ACTS[name]) throw new Error(`unknown act "${name}"`); r = ACTS[name](t, p, ctx); } else r = p;
    for (const k in r) { const v = r[k]; if (v === undefined) continue; if (k === 'head') out.head = out.head.map((q, i) => q + (v[i] ?? 0)); else if (k === 'gaze') out.gaze = out.gaze.map((q, i) => q + (v[i] ?? 0)); else if (k === 'hands' || k === 'handRot' || k === 'curl') Object.assign(out[k], v); else if (ADD.has(k)) out[k] = (out[k] ?? 0) + v; else out[k] = v; } }
  if (out.noBlink) out.blink = 0; return out;
}
// small things that happen to a set's props; "fx": ["malletFall"] on a shot
export const FX = {
  malletFall: (t, set) => { t += 0.14; /* already falling on the cut */ const d = set.props.drop; d.visible = true; const g = Math.min(1, (t / 0.3) ** 2), b = t > 0.3 ? Math.abs(Math.sin((t - 0.3) * 12)) * 0.11 * Math.exp(-(t - 0.3) * 6) : 0; d.position.set(0.15 + 0.1 * t, 0.06 + (1 - g) * 0.95 + b, 1.15); d.rotation.set(0, 0.5 + t * 0.4, (1 - g) * 1.3 + b * 2); },
  pegDrive: (t, set) => { const n = Math.max(0, Math.floor((t - 0.18) / 0.44) + 1); set.props.peg.position.y = 0.905 - 0.013 * Math.min(n, 3); },
  doorShut: (t, set) => {},
  wheelTurn: (t, set) => { set.props.toy.userData.wheel.rotation.z = -Math.floor(t * 9) * 0.35; },
};
