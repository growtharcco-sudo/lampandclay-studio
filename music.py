"""Original synthesized arrangement of a public-domain hymn tune + ducked mix with the voiceover.
  python music.py <video_dir> [tune]
  reads <video_dir>/voice.wav, writes music.wav and mix.wav (48 kHz stereo)
"""
import sys, os
import numpy as np
import soundfile as sf
from scipy.signal import fftconvolve, resample_poly

SR = 48000
rng = np.random.default_rng(7)

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)

# VENI EMMANUEL (15th-c. French processional, adapted by T. Helmore 1850s) - public domain.
E4, Fs4, G4, A4, B4, C5, D5, D4 = 64, 66, 67, 69, 71, 72, 74, 62
VENI = [
    [(E4,1),(G4,1),(B4,1),(B4,1),(B4,1),(A4,1),(C5,1),(B4,1),(A4,1),(G4,2)],
    [(A4,1),(B4,1),(G4,1),(E4,1),(G4,1),(A4,1),(Fs4,1),(E4,1),(D4,1),(E4,2)],
    [(A4,1),(A4,1),(E4,1),(E4,1),(Fs4,1),(G4,1),(Fs4,1),(E4,1),(D4,2)],
    [(G4,1),(A4,1),(B4,1),(B4,1),(B4,1),(A4,1),(C5,1),(B4,1),(A4,1),(G4,2)],
    [(D5,2),(B4,1),(B4,2),(A4,1),(C5,1),(B4,1),(A4,1),(G4,2)],
    [(A4,1),(B4,1),(G4,1),(E4,1),(G4,1),(A4,1),(Fs4,1),(E4,1),(D4,1),(E4,3)],
]
# chord (root-position triad, MIDI around octave 3) chosen from the melody note
CHORD = {E4: (52, 55, 59), G4: (55, 59, 62), B4: (52, 55, 59), A4: (57, 60, 64), C5: (57, 60, 64),
         Fs4: (50, 54, 57), D4: (55, 59, 62), D5: (55, 59, 62)}

# SILENT NIGHT (Franz Gruber, 1818) - public domain. Durations in quarter-note beats (3/4).
C4, D4_, E4_, F4, G4_, A4_, B4_, C5_, D5_, E5, F5 = 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77
SILENT = [
    [(G4_,1.5),(A4_,.5),(G4_,1),(E4_,3)], [(G4_,1.5),(A4_,.5),(G4_,1),(E4_,3)],
    [(D5_,2),(D5_,1),(B4_,3)], [(C5_,2),(C5_,1),(G4_,3)],
    [(A4_,2),(A4_,1),(C5_,1.5),(B4_,.5),(A4_,1),(G4_,1.5),(A4_,.5),(G4_,1),(E4_,3)],
    [(A4_,2),(A4_,1),(C5_,1.5),(B4_,.5),(A4_,1),(G4_,1.5),(A4_,.5),(G4_,1),(E4_,3)],
    [(D5_,2),(D5_,1),(F5,1.5),(D5_,.5),(B4_,1),(C5_,3),(E5,3)],
    [(C5_,1.5),(G4_,.5),(E4_,1),(G4_,1.5),(F4,.5),(D4_,1),(C4,4)],
]
CHORD_SN = {C4: (48, 52, 55), E4_: (48, 52, 55), G4_: (48, 52, 55), C5_: (48, 52, 55), E5: (48, 52, 55),
            D4_: (43, 47, 53), F4: (43, 47, 53), B4_: (43, 47, 53), D5_: (43, 47, 53), F5: (43, 47, 53), A4_: (53, 57, 60)}
# ORIGINAL melody composed for Lamp & Clay (no existing hymn tune), D major
ORIG = [
    [(62,1),(66,1),(69,2),(71,1),(69,1),(66,2)],
    [(67,1),(66,1),(64,1),(62,1),(64,3)],
    [(62,1),(66,1),(69,2),(74,1),(71,1),(69,2)],
    [(67,1),(69,1),(66,1),(64,1),(62,3)],
]
CHORD_ORIG = {62: (50, 54, 57), 66: (50, 54, 57), 69: (50, 54, 57), 71: (55, 59, 62), 67: (55, 59, 62), 74: (55, 59, 62), 64: (57, 61, 64)}
TUNES = {'original': (ORIG, CHORD_ORIG, 0.7, 0.6), 'veni': (VENI, CHORD, 0.72, 0.5), 'silent': (SILENT, CHORD_SN, 0.62, 0.0)}

def celesta(f, dur, vel=1.0):
    n = int((dur + 2.0) * SR); t = np.arange(n) / SR
    tone = (np.sin(2*np.pi*f*t) + 0.28*np.sin(2*np.pi*2*f*t)*np.exp(-t*3) + 0.08*np.sin(2*np.pi*3.01*f*t)*np.exp(-t*5)
            + 0.05*np.sin(2*np.pi*4.2*f*t)*np.exp(-t*8))
    env = np.minimum(t / 0.004, 1) * np.exp(-t * 1.6)
    return tone * env * vel

def pad(freqs, dur):
    n = int((dur + 1.2) * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.13):
            ff = f * 2 ** (det / 12)
            vib = 1 + 0.002 * np.sin(2*np.pi*4.8*t + rng.uniform(0, 6))
            ph = 2*np.pi*np.cumsum(ff*vib)/SR
            s += np.sin(ph) + 0.25*np.sin(2*ph) + 0.1*np.sin(3*ph)
    att, rel = 0.6, 1.0
    env = np.clip(t / att, 0, 1) * np.clip((dur + rel - t) / rel, 0, 1)
    return s * env / (len(freqs) * 3)

def arrange(total, beat, lines=None, chords=None, breath=0.5):
    lines = lines or VENI; chords = chords or CHORD
    out = np.zeros(int((total + 4) * SR))
    t = 0.6
    while t < total:
        for line in lines:
            for note, beats in line:
                if t >= total: break
                d = beats * beat
                c = celesta(mtof(note + 12), d, 0.55)          # melody an octave up, music-box/celesta
                fl = celesta(mtof(note), d, 0.18)              # soft doubling
                i = int(t * SR); seg = c + fl
                out[i:i+len(seg)] = out[i:i+len(seg)][:len(seg)] + seg[:len(out)-i]
                p = pad([mtof(m) for m in chords[note]], d)
                out[i:i+len(p)] += p[:len(out)-i] * 0.35
                bass = pad([mtof(chords[note][0] - 12)], d) * 0.5
                out[i:i+len(bass)] += bass[:len(out)-i]
                t += d
            t += beat * breath  # breath between phrases
    return out[:int(total * SR)]

def reverb(x, secs=2.6, wet=0.32):
    n = int(secs * SR); t = np.arange(n) / SR
    L = rng.standard_normal(n) * np.exp(-t / 0.7); R = rng.standard_normal(n) * np.exp(-t / 0.7)
    L[:int(0.02*SR)] = 0; R[:int(0.027*SR)] = 0
    wl = fftconvolve(x, L)[:len(x)]; wr = fftconvolve(x, R)[:len(x)]
    wl /= np.max(np.abs(wl)) + 1e-9; wr /= np.max(np.abs(wr)) + 1e-9
    d = x / (np.max(np.abs(x)) + 1e-9)
    return np.stack([d*(1-wet) + wl*wet, d*(1-wet) + wr*wet], axis=1)

def duck_curve(voice, n):
    hop = 480
    rms = np.array([np.sqrt(np.mean(voice[i:i+hop]**2)) for i in range(0, len(voice), hop)])
    active = (rms > 0.02).astype(float)
    g = np.ones_like(active); v = 1.0
    for i, a in enumerate(active):  # attack 60 ms, release 500 ms
        target = 0.30 if a else 1.0
        k = 0.35 if target < v else 0.02
        v += (target - v) * k; g[i] = v
    g = np.repeat(g, hop)[:n]
    return np.pad(g, (0, max(0, n - len(g))), constant_values=1.0)

def main(vdir, tune='veni'):
    voice, vsr = sf.read(os.path.join(vdir, 'voice.wav'))
    voice = resample_poly(voice, SR, vsr) if vsr != SR else voice
    total = len(voice) / SR
    lines, chords, beat, breath = TUNES[tune]
    mus = reverb(arrange(total, beat, lines, chords, breath))
    mus = mus / np.max(np.abs(mus)) * 0.9
    fade = np.ones(len(mus)); fl = int(1.8 * SR); fade[-fl:] = np.linspace(1, 0, fl); fade[:int(0.3*SR)] = np.linspace(0, 1, int(0.3*SR))
    mus *= fade[:, None]
    sf.write(os.path.join(vdir, 'music.wav'), mus.astype(np.float32), SR)
    g = duck_curve(voice, len(mus))
    music_level = 0.22
    voice = voice[:len(mus)] if len(voice) >= len(mus) else np.pad(voice, (0, len(mus) - len(voice)))
    mix = mus * (g[:, None] * music_level) + np.stack([voice, voice], 1) * 0.92
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix = mix / np.max(np.abs(mix)) * 0.95
    sf.write(os.path.join(vdir, 'mix.wav'), mix.astype(np.float32), SR, subtype='PCM_16')
    print(f'mix.wav {len(mix)/SR:.2f}s')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'veni')
