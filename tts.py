"""Voiceover with Kokoro (Apache-2.0).
  python tts.py samples                 -> voice_samples/*.wav (Kokoro + edge-tts for comparison)
  python tts.py build <script.json> <voice> <outdir>
      -> outdir/voice.wav, outdir/timings.json (segments + caption chunks + 30fps mouth envelope)
"""
import sys, json, re, os, asyncio
import numpy as np
import soundfile as sf

SR = 24000
FPS = 30

def _fix_espeak():
    # espeak-ng cannot read its data from a path containing spaces; point it at a space-free symlink
    # bundled espeakng_loader has a broken compiled-in data path on macOS; use Homebrew's espeak-ng
    brew = '/opt/homebrew/opt/espeak-ng'
    linux_lib = '/usr/lib/x86_64-linux-gnu/libespeak-ng.so.1'
    if not os.path.exists(brew) and os.path.exists(linux_lib):   # GitHub Actions (apt install espeak-ng)
        import espeakng_loader
        espeakng_loader.get_data_path = lambda: '/usr/lib/x86_64-linux-gnu/espeak-ng-data'
        espeakng_loader.get_library_path = lambda: linux_lib
    if os.path.exists(brew):
        import espeakng_loader
        espeakng_loader.get_data_path = lambda: brew + '/share/espeak-ng-data'
        espeakng_loader.get_library_path = lambda: brew + '/lib/libespeak-ng.dylib'

def kokoro_pipeline(voice):
    _fix_espeak()
    from kokoro import KPipeline
    lang = 'b' if voice.startswith('b') else 'a'
    return KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M')

def synth(pipe, text, voice, speed):
    parts = [np.asarray(audio, dtype=np.float32) for _, _, audio in pipe(text, voice=voice, speed=speed)]
    return np.concatenate(parts)

def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    return a[max(idx[0] - 240, 0): idx[-1] + 480] if len(idx) else a

def chunks_for(text, max_words=4, max_chars=24):
    words = text.split()
    out, cur = [], []
    for w in words:
        cur.append(w)
        joined = ' '.join(cur)
        if len(cur) >= max_words or len(joined) >= max_chars or re.search(r'[.,:;?!]["”\']?$', w):
            out.append(joined); cur = []
    if cur: out.append(' '.join(cur))
    # merge tiny trailing chunks
    merged = []
    for c in out:
        if merged and len(c) <= 6 and len(merged[-1]) + len(c) < 30:
            merged[-1] += ' ' + c
        else:
            merged.append(c)
    return merged

def envelope(a, n_frames):
    hop = SR // FPS
    env = np.zeros(n_frames, dtype=np.float32)
    for i in range(n_frames):
        seg = a[i * hop:(i + 1) * hop]
        env[i] = np.sqrt(np.mean(seg ** 2)) if len(seg) else 0
    ref = np.percentile(env[env > 0.005], 90) if np.any(env > 0.005) else 1
    env = np.clip(env / ref, 0, 1)
    # light smoothing (attack fast, release slower) so the mouth doesn't flicker
    out = np.zeros_like(env); v = 0
    for i, e in enumerate(env):
        v = e if e > v else v * 0.55 + e * 0.45
        out[i] = v
    return [round(float(x), 3) for x in out]

def build(script_path, voice, outdir, speed=0.95):
    """Lines may set: voice, speed, pitch (>1 = higher & slightly faster), speaker ('narrator'|'lumi')."""
    from scipy.signal import resample_poly
    os.makedirs(outdir, exist_ok=True)
    spec = json.load(open(script_path))
    pipes = {}
    def pipe_for(v):
        k = 'b' if v.startswith('b') else 'a'
        if k not in pipes: pipes[k] = kokoro_pipeline(v)
        return pipes[k]
    lead, gap, tail = spec.get('lead', 0.5), spec.get('gap', 0.5), spec.get('tail', 2.0)
    audio = [np.zeros(int(lead * SR), np.float32)]
    lumi = [np.zeros(int(lead * SR), np.float32)]
    t = lead
    segs = []
    for i, line in enumerate(spec['lines']):
        v = line.get('voice', voice)
        a = trim(synth(pipe_for(v), line['say'], v, line.get('speed', speed)))
        pitch = line.get('pitch', 1.0)
        if pitch != 1.0:
            a = resample_poly(a, 1000, int(round(1000 * pitch))).astype(np.float32)
        a = a / max(1e-6, np.max(np.abs(a))) * 0.9
        dur = len(a) / SR
        speaker = line.get('speaker', 'narrator')
        text = line.get('caption', line['say'])
        cks = chunks_for(text)
        total_chars = sum(len(c) + 2 for c in cks)
        ct, chunk_list = t, []
        for c in cks:
            d = dur * (len(c) + 2) / total_chars
            chunk_list.append({'text': c, 'start': round(ct, 3), 'end': round(ct + d, 3)})
            ct += d
        segs.append({'id': line['id'], 'speaker': speaker, 'voice': v, 'start': round(t, 3), 'end': round(t + dur, 3), 'text': text, 'chunks': chunk_list})
        audio.append(a); lumi.append(a if speaker == 'lumi' else np.zeros_like(a))
        g = line.get('pause_after', gap)
        audio.append(np.zeros(int(g * SR), np.float32)); lumi.append(np.zeros(int(g * SR), np.float32))
        t += dur + g
    audio.append(np.zeros(int(tail * SR), np.float32)); lumi.append(np.zeros(int(tail * SR), np.float32))
    full = np.concatenate(audio); lum = np.concatenate(lumi)
    full = full / max(1e-6, np.max(np.abs(full))) * 0.89
    sf.write(os.path.join(outdir, 'voice.wav'), full, SR)
    total = len(full) / SR
    n = int(np.ceil(total * FPS))
    json.dump({'voice': voice, 'duration': round(total, 3), 'fps': FPS, 'segments': segs,
               'envelope': envelope(full, n), 'envelope_lumi': envelope(lum, n) if np.any(lum) else [0] * n},
              open(os.path.join(outdir, 'timings.json'), 'w'), indent=1)
    print(f'voice.wav {total:.2f}s, {len(segs)} segments')
    for s in segs: print(f"  {s['id']} [{s['speaker']}]: {s['start']:.2f}-{s['end']:.2f}")

SAMPLE = ("Why do Christians light candles for four weeks before Christmas? "
          "It's called Advent. The word comes from Latin, and it means coming, or arrival.")

def samples():
    os.makedirs('voice_samples', exist_ok=True)
    for v in ['af_heart', 'am_michael', 'bf_emma', 'bm_george']:
        pipe = kokoro_pipeline(v)
        sf.write(f'voice_samples/kokoro_{v}.wav', synth(pipe, SAMPLE, v, 0.95), SR)
        print('kokoro', v)
    try:
        import edge_tts
        async def go():
            for v in ['en-US-AvaMultilingualNeural', 'en-US-AndrewNeural', 'en-GB-SoniaNeural']:
                await edge_tts.Communicate(SAMPLE, v).save(f'voice_samples/edge_{v}_COMPARISON_ONLY.mp3')
                print('edge', v)
        asyncio.run(go())
    except Exception as e:
        print('edge-tts skipped:', e)

if __name__ == '__main__':
    if sys.argv[1] == 'samples': samples()
    else: build(sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5]) if len(sys.argv) > 5 else 0.95)
