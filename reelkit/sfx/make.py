#!/usr/bin/env python3
"""The sound-effects library. Every sound is synthesized here from noise and sine waves: original work, no samples, no licences.
  python3 reelkit/sfx/make.py            build all -> sfx/*.mp3 + manifest.json
  python3 reelkit/sfx/make.py --sheet    also one demo file with every sound in order (sfx/_demo.mp3, not committed)
Add a sound: write a function under @s(gain, 'tags', 'when to use it'). Use it in reel.json as "name@0.2" (seconds after the cut)."""
import json, subprocess, sys; from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; D = Path(__file__).resolve().parent; LIB = {}; r = np.random.default_rng(7)
def s(gain, tags, use):
    def w(f): LIB[f.__name__] = (f, gain, tags, use); return f
    return w
T = lambda d: np.arange(int(d * SR)) / SR
N = lambda d: r.standard_normal(int(d * SR))
def bp(x, lo, hi, o=2):
    lo = max(lo, 20); return sosfilt(butter(o, [lo / (SR / 2), min(hi, 22000) / (SR / 2)], 'band', output='sos'), x)
lp = lambda x, f, o=2: sosfilt(butter(o, f / (SR / 2), 'low', output='sos'), x)
hp = lambda x, f, o=2: sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
E = lambda t, a, d: np.minimum(t / max(a, 1e-4), 1) * np.exp(-np.maximum(t - a, 0) / d)
def modes(d, fs, amps, decs): t = T(d); return sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-t / q) for i, (f, a, q) in enumerate(zip(fs, amps, decs)))
def sweep(d, f0, f1, p=1): t = T(d); f = f0 + (f1 - f0) * (t / d) ** p; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def room(x, d=.35, wet=.2): n = T(d); ir = r.standard_normal(len(n)) * np.exp(-n / (d / 5)); ir = lp(hp(ir, 200), 6000); y = fftconvolve(np.pad(x, (0, len(n))), ir); y /= abs(y).max() + 1e-9; x = np.pad(x, (0, len(y) - len(x))); return x / (abs(x).max() + 1e-9) * (1 - wet) + y * wet
def put(L, items):
    o = np.zeros(int(L * SR))
    for t, x in items: i = int(t * SR); x = x[:len(o) - i]; o[i:i + len(x)] += x
    return o
hump = lambda d, p=.4: np.interp(T(d) / d, [0, p, 1], [0, 1, 0]) ** 1.4

# --- wood, stone, clay
@s(.62, 'wood hit tool', 'mallet on a peg; land it on the cut or the pose')
def mallet(): t = T(.28); return room(modes(.28, [190, 410, 835, 1570], [1, .7, .4, .2], [.05, .035, .02, .012]) + .5 * bp(N(.28), 900, 4200) * E(t, .0008, .007), .3, .16)
@s(.4, 'wood light', 'small wooden touch: plank set down, cup on a table')
def wood_tap(): t = T(.16); return room(modes(.16, [520, 1130, 1980], [1, .5, .3], [.022, .015, .01]) + .3 * bp(N(.16), 1500, 6000) * E(t, .0005, .004), .25, .14)
@s(.3, 'wood tool loop', 'sanding or planing, one second of strokes')
def sand(): t = T(1.0); return bp(N(1.0), 1800, 7500) * (np.abs(np.sin(np.pi * t * 2.86)) ** 1.6) * np.minimum(t / .03, 1) * np.minimum((1 - t) / .08, 1)
@s(.6, 'door knock', 'knuckles on a wooden door; use two or three')
def knock(): t = T(.22); return room(modes(.22, [135, 265, 470, 980], [1, .8, .5, .2], [.045, .035, .02, .01]) + .25 * bp(N(.22), 700, 3000) * E(t, .0006, .006), .45, .22)
@s(.6, 'door slam', 'a door closing: rejection, end of a scene')
def door_shut(): t = T(.5); return room(modes(.5, [72, 118, 240, 515], [1.2, 1, .5, .25], [.11, .08, .04, .02]) + .6 * lp(N(.5), 2200) * E(t, .001, .03), .6, .25)
@s(.35, 'door creak', 'slow wooden hinge')
def creak(): t = T(.8); f = 260 + 120 * np.sin(t * 5) + 60 * np.sin(t * 13); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (r.random(len(t)) > .3); return bp(x, 400, 3000) * hump(.8, .5)
@s(.4, 'stone slide heavy', 'stone rolled or dragged')
def stone_slide(): t = T(1.1); g = np.repeat(r.random(int(1.1 * 40) + 1), SR // 40)[:len(t)]; return (lp(N(1.1), 420) * 2 + .35 * bp(N(1.1), 700, 2600)) * (.4 + .6 * g) * hump(1.1, .35)
@s(.45, 'clay squish', 'clay squeezed: a fist, a footprint, a squashed face')
def clay_squeeze():
    t = T(.36); b = np.zeros(len(t))
    for _ in range(26): i = int(r.random() ** 1.3 * .3 * SR); n = int(.018 * SR); b[i:i + n] += (np.sin(2 * np.pi * (260 + 520 * r.random()) * np.linspace(0, .018, n) * np.linspace(1, 1.7, n)) * np.hanning(n))[:len(b) - i] * r.random()
    return lp(b + .25 * lp(N(.36), 900) * hump(.36, .3), 3200)
@s(.35, 'clay soft touch', 'soft clay contact: hand on hand, a hug')
def clay_soft(): t = T(.2); return lp(sweep(.2, 190, 95) * E(t, .004, .05) + .25 * bp(N(.2), 300, 1600) * E(t, .003, .03), 2400)
# --- bodies
@s(.34, 'step sandal', 'one sandal step on dry ground')
def step(): t = T(.2); return .9 * lp(N(.2), 240) * 3 * E(t, .002, .03) + .5 * bp(N(.2), 1400, 5200) * E(np.maximum(t - .012, 0), .006, .028)
@s(.3, 'step run child', 'quick small feet, half a second')
def patter(): return put(.7, [(i * .115, step() * (.7 + .3 * (i % 2))) for i in range(5)])
@s(.3, 'step snow', 'boots in snow')
def snow_step(): t = T(.3); g = r.random(len(t)) > .985; return bp(g * N(.3) * 6 + .25 * N(.3), 1500, 7000) * hump(.3, .35)
@s(.28, 'cloth rustle', 'robe, sleeve, blanket')
def cloth(): t = T(.32); return bp(N(.32), 900, 5200) * hump(.32, .3) * (.6 + .4 * np.sin(t * 60 + 2 * np.sin(t * 23)))
@s(.3, 'move quick head', 'a fast head turn or look')
def turn(): return bp(N(.17), 500, 2600) * hump(.17, .5)
@s(.34, 'rise up', 'standing up, jumping out of bed')
def rise(): return .7 * bp(N(.36), 600, 3600) * hump(.36, .6) + .25 * sweep(.36, 160, 420) * hump(.36, .6)
@s(.34, 'breath sigh', 'a quiet sigh, no voice')
def sigh(): return bp(N(.7), 420, 2100) * hump(.7, .28) + .3 * bp(N(.7), 2400, 5200) * hump(.7, .25)
@s(.26, 'breath shiver cold', 'cold, shaky breath')
def shiver(): t = T(.6); return bp(N(.6), 900, 4200) * hump(.6, .4) * (.45 + .55 * np.sign(np.sin(2 * np.pi * 13 * t)))
@s(.24, 'voices whisper gossip', 'neighbours whispering, no words')
def whisper():
    o = np.zeros(int(.8 * SR))
    for k in range(9): d = .06 + .05 * r.random(); i = int((k * .083 + .02 * r.random()) * SR); f = 1200 + 2600 * r.random(); x = bp(N(d), f, f * 1.9) * np.hanning(int(d * SR)); o[i:i + len(x)] += x[:len(o) - i]
    return o
@s(.4, 'hug soft', 'a hug landing: cloth and soft clay')
def hug(): return put(.45, [(0, .7 * cloth() / 1.5), (.09, clay_soft())])
@s(.5, 'heart heartbeat', 'one double heartbeat')
def heartbeat(): t = T(.16); b = np.sin(2 * np.pi * (62 - 60 * t) * t) * E(t, .006, .05); return put(.55, [(0, b), (.22, .7 * b)])
# --- accents
@s(.55, 'impact sub shock', 'deep hit under a shock or a twist')
def sub(): t = T(.75); return np.sin(2 * np.pi * np.cumsum(34 + 52 * np.exp(-t * 14)) / SR) * E(t, .003, .22)
@s(.55, 'drop thud', 'something falls on an earth floor')
def thud(): t = T(.3); return room(np.sin(2 * np.pi * np.cumsum(60 + 90 * np.exp(-t * 40)) / SR) * E(t, .002, .06) + .4 * lp(N(.3), 900) * E(t, .001, .02), .3, .15)
@s(.36, 'impact soft', 'a soft punch for a fast face cut')
def hit_soft(): t = T(.26); return np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-t * 30)) / SR) * E(t, .002, .07) + .12 * bp(N(.26), 1200, 4200) * E(t, .001, .012)
@s(.4, 'whoosh inhale shock', 'breath-like whoosh into a shocked face')
def gasp_whoosh(): return bp(N(.26), 900, 5200) * hump(.26, .82) + .25 * sweep(.26, 300, 900) * hump(.26, .85)
@s(.36, 'whoosh move', 'camera or prop flying past')
def whoosh(): d = .42; a, b = bp(N(d), 300, 1200), bp(N(d), 1200, 5200); m = hump(d, .5); return a * m + .6 * b * m ** 2
@s(.3, 'riser build', 'one and a half seconds of build-up')
def riser(): d = 1.5; t = T(d); return (.6 * bp(N(d), 600, 6000) + .4 * sweep(d, 140, 680, 2)) * (t / d) ** 2.2
@s(.45, 'pop', 'something pops into view')
def pop(): t = T(.1); return np.sin(2 * np.pi * np.cumsum(320 + 900 * (t / .1) ** .6) / SR) * E(t, .003, .022)
@s(.32, 'pop small eye', 'eyes snap open')
def pop_soft(): t = T(.08); return np.sin(2 * np.pi * np.cumsum(520 + 700 * (t / .08)) / SR) * E(t, .003, .016)
@s(.5, 'tap button follow', 'a clay finger presses a button')
def tap(): t = T(.14); return modes(.14, [310, 760, 1480], [1, .5, .25], [.02, .012, .008]) + .2 * bp(N(.14), 1500, 6000) * E(t, .0005, .003)
# --- light, holy moments
@s(.28, 'shimmer angel light', 'light arrives; an angel appears')
def shimmer():
    o = np.zeros(int(1.6 * SR))
    for k in range(26): f = r.choice([1174.7, 1480, 1760, 2349.3, 2960, 3520]); x = modes(.7, [f, f * 2.01], [1, .25], [.22, .1]); i = int(k * .036 * SR + r.random() * 600); o[i:i + len(x)] += x[:len(o) - i] * (.35 + .65 * r.random())
    return room(o, .9, .4)
@s(.26, 'choir warm chord', 'a wordless warm chord, no tune')
def choir(): t = T(2.4); x = sum(np.sin(2 * np.pi * f * d * t + r.random() * 6) * a for f, a in [(293.7, 1), (440, .8), (587.3, .6), (740, .45)] for d in (1, 1.004, .996)); return room(lp(x, 1900) * np.minimum(t / .5, 1) * np.minimum((2.4 - t) / 1.1, 1), 1.0, .4)
@s(.36, 'bell warm name', 'one warm bell: a name, a verse, the key line')
def bell_warm(): return room(modes(2.2, [587.3, 1174.7, 1764, 2349, 3170], [1, .5, .22, .16, .07], [.8, .5, .3, .2, .1]), 1.1, .35)
@s(.36, 'wings open', 'big wings opening')
def wings(): return put(.8, [(i * .13, lp(N(.2), 900) * 2 * hump(.2, .35) + .4 * bp(N(.2), 1200, 4200) * hump(.2, .4)) for i in range(4)])
@s(.22, 'wings soft', 'one slow wing beat')
def wings_soft(): return lp(N(.5), 800) * 2 * hump(.5, .4)
@s(.4, 'fire ignite lamp', 'an oil lamp catches light')
def ignite(): t = T(.6); return put(.9, [(0, bp(N(.6), 250, 2600) * E(t, .03, .14)), (.05, .5 * modes(.8, [880, 1318.5, 1760], [1, .7, .4], [.3, .25, .2]))])
@s(.45, 'horn shofar', "a ram's horn call")
def shofar(): d = 1.5; t = T(d); f = np.where(t < .35, 293, 440) * (1 + .006 * np.sin(2 * np.pi * 5.5 * t)); ph = 2 * np.pi * np.cumsum(f) / SR; return room(bp(sum(np.sin(k * ph) / k ** .8 for k in range(1, 9)), 250, 3000) * np.minimum(t / .05, 1) * np.minimum((d - t) / .25, 1), .9, .3)
# --- places (beds)
@s(.12, 'bed night crickets', 'two seconds of night')
def crickets(): t = T(2.2); return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 32 * t) > .1) * (np.sin(2 * np.pi * 2.1 * t) > .2) * np.minimum(t / .2, 1) * np.minimum((2.2 - t) / .6, 1)
@s(.14, 'bed day birds', 'a village morning')
def birds():
    o = np.zeros(int(1.6 * SR))
    for k in range(8): d = .07; i = int((.1 + k * .16 + .05 * r.random()) * SR); f = 2800 + 1500 * r.random(); x = sweep(d, f, f * r.choice([.75, 1.3])) * np.hanning(int(d * SR)); o[i:i + len(x)] += x[:len(o) - i]
    return room(o, .5, .3)
@s(.2, 'bed wind cold', 'cold or lonely wind')
def wind(): d = 2.4; t = T(d); return (bp(N(d), 250, 900) * (.6 + .4 * np.sin(t * 2.1)) + .3 * bp(N(d), 900, 1700) * (.5 + .5 * np.sin(t * 3.3 + 1))) * np.minimum(t / .4, 1) * np.minimum((d - t) / .8, 1)
@s(.25, 'bed sea waves', 'one wave on the shore')
def wave(): d = 2.6; return lp(N(d), 1600) * hump(d, .45) + .4 * hp(N(d), 2500) * hump(d, .6)
@s(.4, 'storm thunder', 'distant thunder')
def thunder(): d = 2.2; t = T(d); return lp(N(d), 160, 3) * 5 * (E(t, .03, .5) + .6 * E(np.maximum(t - .35, 0), .05, .4))
@s(.2, 'bed rain', 'steady rain')
def rain(): t = T(2.0); return (hp(N(2.0), 2200) * .5 + bp((r.random(len(t)) > .9985) * N(2.0) * 14, 900, 6000)) * np.minimum(t / .2, 1) * np.minimum((2 - t) / .5, 1)
@s(.25, 'bed fire crackle', 'campfire or hearth')
def fire(): t = T(2.0); return (lp(N(2.0), 500) * .6 + bp((r.random(len(t)) > .9994) * N(2.0) * 40, 1200, 7000)) * np.minimum(t / .2, 1) * np.minimum((2 - t) / .5, 1)
@s(.3, 'straw hay', 'laying something down in straw')
def straw(): t = T(.5); return bp((r.random(len(t)) > .985) * N(.5) * 6 + .2 * N(.5), 2200, 9000) * hump(.5, .35)
# --- home and modern
@s(.4, 'ice scrape car', 'scraper on a frozen windscreen')
def scrape(): t = T(.34); return (bp(N(.34), 2200, 8500) + .25 * np.sin(2 * np.pi * (1700 + 900 * t) * t) * (r.random(len(t)) > .4)) * hump(.34, .35)
@s(.42, 'clock tick', 'one clock tick')
def tick(): t = T(.07); return modes(.07, [2100, 3400, 5200], [1, .6, .3], [.007, .005, .003]) + .3 * bp(N(.07), 2500, 9000) * E(t, .0003, .002)
@s(.32, 'tool ratchet screwdriver', 'screwdriver turning')
def ratchet(): return put(.34, [(i * .045, .8 * tick()) for i in range(6)])
@s(.2, 'water tap', 'running kitchen tap')
def water(): t = T(1.7); return (bp(N(1.7), 700, 3600) * (.8 + .2 * np.sin(t * 41)) + .3 * hp(N(1.7), 4500)) * np.minimum(t / .05, 1) * np.minimum((1.7 - t) / .4, 1)
@s(.24, 'squeak clean plate', 'a clean plate squeaks')
def squeak(): t = T(.2); f = 1250 + 500 * np.sin(np.pi * t / .2); return np.sin(2 * np.pi * np.cumsum(f) / SR + .6 * np.sin(2 * np.pi * 95 * t)) * hump(.2, .5)
@s(.34, 'plate clink', 'one plate on another')
def clink(): return room(modes(.5, [2350, 3720, 5480, 7300], [1, .7, .45, .2], [.12, .08, .05, .03]), .3, .15)
@s(.35, 'phone buzz', 'phone buzzing on a table')
def buzz(): t = T(.5); return lp(np.sign(np.sin(2 * np.pi * 155 * t)), 900) * (np.sin(2 * np.pi * 2 * t) > -.2) * np.minimum((.5 - t) / .05, 1)
@s(.34, 'paper scroll page', 'a scroll or page opens')
def scroll(): t = T(.55); g = np.repeat(r.random(60), len(t) // 60 + 1)[:len(t)]; return bp(N(.55), 1500, 8000) * g * hump(.55, .4)
@s(.4, 'coin money', 'coins on stone')
def coins(): return put(.7, [(i * .07 + .02 * r.random(), modes(.3, np.array([3900, 5900, 8200]) * (.92 + .16 * r.random()), [1, .6, .3], [.08, .05, .03]) * (.5 + .5 * r.random())) for i in range(5)])
@s(.45, 'splash water', 'something drops into water')
def splash(): t = T(.6); return bp(N(.6), 500, 5200) * E(t, .006, .12) + put(.6, [(.1 + i * .06, .5 * sweep(.05, 500 + 250 * i, 1100 + 250 * i) * np.hanning(int(.05 * SR))) for i in range(4)])

def build():
    man = {'_': 'Original sounds synthesized by make.py for Lamp & Clay. No samples, no third-party rights.', 'sounds': {}}
    for n, (f, g, tags, use) in LIB.items():
        x = f(); x = x / (abs(x).max() + 1e-9) * .85; k = int(.004 * SR); x[-k:] *= np.linspace(1, 0, k); w = D/f'{n}.wav'; sf.write(w, x, SR, subtype='PCM_16')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', w, '-c:a', 'libmp3lame', '-b:a', '112k', D/f'{n}.mp3'], check=True); w.unlink(); man['sounds'][n] = {'file': f'{n}.mp3', 'seconds': round(len(x) / SR, 2), 'gain': g, 'tags': tags.split(), 'use': use}
    json.dump(man, open(D/'manifest.json', 'w'), indent=1); print(len(LIB), 'sounds')
    if '--sheet' in sys.argv: o = np.concatenate([np.concatenate([(x := f()) / abs(x).max() * g, np.zeros(int(.5 * SR))]) for f, g, *_ in LIB.values()]); sf.write(D/'_demo.wav', o * .8, SR); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', D/'_demo.wav', '-b:a', '128k', D/'_demo.mp3']); (D/'_demo.wav').unlink()
if __name__ == '__main__': build()
