"""Sound: narration + score (moods from reel.json "music") + effects (cues from the cut list) -> audio.wav at -14 LUFS."""
import json, subprocess; from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt
SR = 48000; HERE = Path(__file__).resolve().parent; rng = np.random.default_rng(3); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
lp = lambda x, f: sosfilt(butter(2, f / (SR / 2), 'low', output='sos'), x)

# --- instruments
_pl = {}
def pluck(m, d=1.4, bright=.5): # plucked string (Karplus-Strong), oud / harp like
    k = (m, d, bright)
    if k in _pl: return _pl[k]
    n = int(SR / hz(m)); b = lp(rng.uniform(-1, 1, n), 1500 + 7000 * bright); N = int(d * SR); o = np.zeros(N + n); o[:n] = b; g = .9965 - .0012 * (m - 55) / 12
    for i in range(n, N, n): s = o[i - n:i]; p = np.roll(s, 1); e = min(n, len(o) - i); o[i:i + e] = (g * (.5 + .22 * bright) * s + g * (.5 - .22 * bright) * p)[:e]
    _pl[k] = o[:N] * np.minimum(np.linspace(d / .06, 0, N), 1); return _pl[k]
def keys(m, d=2.2): t = np.arange(int(d * SR)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 4) + .1 * np.sin(6 * np.pi * f * t) * np.exp(-t * 7)) * np.minimum(t / .006, 1) * np.exp(-t * 1.9) * .6
def bell(m, d=2.4): t = np.arange(int(d * SR)) / SR; f = hz(m); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3) + .1 * np.sin(2 * np.pi * 4.1 * f * t) * np.exp(-t * 8)) * np.minimum(t / .003, 1) * np.exp(-t * 1.7) * .5
def pad(ms, d, a=.5, rl=.8): t = np.arange(int((d + rl) * SR)) / SR; x = sum(np.sin(2 * np.pi * hz(m) * q * t + rng.uniform(0, 6)) + .22 * np.sin(4 * np.pi * hz(m) * q * t) for m in ms for q in (1, 1.003, .997)) / (3 * len(ms)); return x * np.clip(t / a, 0, 1) * np.clip((d + rl - t) / rl, 0, 1)
def drum(f=78, d=.25): t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(f + 60 * np.exp(-t * 40)) / SR) * np.exp(-t * 16)
def shake(): t = np.arange(int(.06 * SR)) / SR; return (rng.standard_normal(len(t)) - lp(rng.standard_normal(len(t)), 4000)) * np.exp(-t * 70) * .3

# --- moods: each fills [a, b) from a chord list. Original music; change a mood here and every Reel that uses it changes.
def arp(add, a, b, bpm, chords, pattern, inst, g, per=8):
    st = 60 / bpm / 2; i = 0; t = a
    while t < b - .05: c = chords[(i // per) % len(chords)]; n = pattern[i % len(pattern)]; (n is not None) and add(t, inst(c[n % len(c)] + 12 * (n // len(c))), g * (1 if i % 4 == 0 else .72)); t += st; i += 1
def beat(add, a, b, bpm, g, pat='x..x..x.', sh=True):
    st = 60 / bpm / 2; i = 0; t = a
    while t < b - .05: (pat[i % 8] == 'x') and add(t, drum(), g); sh and i % 2 and add(t, shake(), g * .5); t += st; i += 1
def chords_pad(add, a, b, cs, g, every=2.4, up=0):
    t = a; i = 0
    while t < b - .05: d = min(every, b - t); add(t, pad([n + up for n in cs[i % len(cs)]], d), g); t += every; i += 1
Dm, Bb, F, C, Gm, A, D, G, Bm, Em, Asus = [50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64], [43, 55, 58, 62], [45, 57, 61, 64], [50, 57, 62, 66], [43, 55, 59, 62], [47, 54, 59, 62], [40, 52, 55, 59], [45, 57, 62, 64]
def workshop(add, a, b): arp(add, a, b, 104, [Dm, Dm, Gm, A], [0, 2, 3, 2, 5, 3, 2, 1], lambda m: pluck(m, 1.2, .6), .5); beat(add, a, b, 104, .42)
def doubt(add, a, b): chords_pad(add, a, b, [[38, 45, 50], [38, 46, 50]], .5, 3.2); arp(add, a + .3, b, 60, [[62, 65, 69], [58, 62, 65]], [2, None, 1, None, 0, None, None, None], lambda m: keys(m, 2.6), .34)
def wonder(add, a, b): chords_pad(add, a, b, [D, G, Bm, Asus], .5, 2.1, 12); arp(add, a, b, 112, [[62, 66, 69, 74], [62, 67, 71, 74], [62, 66, 71, 74], [62, 64, 69, 73]], [0, 1, 2, 3, 4, 3, 2, 1], lambda m: pluck(m + 12, 1.6, .35), .3)
def resolve(add, a, b): arp(add, a, b, 112, [D, G, Bm, A], [0, 2, 3, 4, 3, 2, 5, 3], lambda m: pluck(m, 1.2, .65), .5); beat(add, a, b, 112, .5, 'x.x.x.xx'); chords_pad(add, a, b, [D, G, Bm, A], .25, 60 / 112 * 4, 12)
def night(add, a, b): chords_pad(add, a, b, [Bm, G], .42, 2.2, 12); arp(add, a, b, 72, [Bm, G], [0, None, 2, None, 3, None, 2, None], lambda m: keys(m + 12, 2.4), .34)
def tender(add, a, b): chords_pad(add, a, b, [G, D], .5, 2.0, 12); [add(a + .2 + t, bell(m + 12), .5) for t, m in [(0, 67), (.62, 69), (1.24, 71), (1.9, 74), (2.55, 66)] if a + t < b]
def home(add, a, b): arp(add, a, b, 100, [D, A, Bm, G], [0, 2, 3, 2, 4, 2, 3, 2], lambda m: pluck(m + 12, 1.1, .45), .36); arp(add, a, b, 100, [D, A, Bm, G], [0, None, None, 0, None, None, 0, None], lambda m: keys(m, 1.4), .5); beat(add, a, b, 100, .3, 'x...x...')
def lift(add, a, b): home(add, a, b); chords_pad(add, a, b, [G, A, D], .42, 1.7, 12)
def final(add, a, b): add(a, pad([50, 57, 62, 66, 74], b - a - .9, .05, .9), .7); [add(a + i * .12, bell(m + 12), .45) for i, m in enumerate([62, 66, 69, 74])]; add(a, drum(), .5)
MOODS = {f.__name__: f for f in (workshop, doubt, wonder, resolve, night, tender, home, lift, final)}

def mix(vdir, reel):
    tl = json.load(open(vdir/'timeline.json')); man = json.load(open(HERE/'sfx/manifest.json'))['sounds']; n = int(tl['duration'] * SR)
    v, sr = sf.read(vdir/'voice.wav'); v = resample_poly(v, SR, sr) if sr != SR else v; v = np.pad(v, (0, max(0, n - len(v))))[:n]
    mus = np.zeros(n + 5 * SR); m = reel.get('music', []); add = None
    def add(t, x, g): i = int(t * SR); x = x[:max(0, len(mus) - i)]; mus[i:i + len(x)] += x * g
    for k, s in enumerate(m): MOODS[s['mood']](add, tl['marks'][s['at']], tl['marks'][m[k + 1]['at']] if k + 1 < len(m) else tl['duration'])
    mus = mus[:n]; t = np.arange(int(1.6 * SR)) / SR; st = []
    for ch in range(2): ir = rng.standard_normal(len(t)) * np.exp(-t / .35); ir = lp(ir, 5000); w = fftconvolve(mus, ir)[:n]; st.append(.8 * mus / (abs(mus).max() + 1e-9) + .3 * w / (abs(w).max() + 1e-9))
    mus = np.stack(st, 1); hop = 480; e = np.array([np.sqrt(np.mean(v[i:i + hop] ** 2)) for i in range(0, n, hop)]); g = np.ones(len(e)); q = 1.
    for i, x in enumerate(e): tg = .5 if x > .02 else 1.; q += (tg - q) * (.3 if tg < q else .05); g[i] = q
    mus *= np.repeat(g, hop)[:n, None] * reel.get('music_level', .3); mus[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]
    fx = np.zeros((n + 4 * SR, 2)); cache = {}; missing = {c['sfx'] for c in tl['cues']} - set(man)
    if missing: raise SystemExit(f'unknown sounds: {sorted(missing)} (see reelkit/sfx/manifest.json)')
    for k, c in enumerate(tl['cues']):
        if c['sfx'] not in cache: raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', HERE/'sfx'/man[c['sfx']]['file'], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; cache[c['sfx']] = np.frombuffer(raw, np.float32)
        x = cache[c['sfx']] * man[c['sfx']]['gain'] * reel.get('sfx_level', .9); i = int(c['t'] * SR); pan = .12 * np.sin(k * 2.1); fx[i:i + len(x), 0] += x * (1 - pan); fx[i:i + len(x), 1] += x * (1 + pan)
    out = mus + fx[:n] + (v / abs(v).max() * .9)[:, None]; out = np.tanh(out * 1.05); out /= abs(out).max() / .95; tmp = vdir/'mix.wav'; sf.write(tmp, out, SR, subtype='PCM_16')
    f = 'loudnorm=I=-14:TP=-1.5:LRA=7'; j = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', f + ':print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; j = json.loads(j[j.rindex('{'):j.rindex('}') + 1]); f += f":measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}"
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-af', f, '-ar', str(SR), vdir/'audio.wav'], check=True); tmp.unlink(); print(f"audio.wav {n / SR:.2f}s, {len(tl['cues'])} effects ({len(cache)} different), moods: {', '.join(s['mood'] for s in m)}")
