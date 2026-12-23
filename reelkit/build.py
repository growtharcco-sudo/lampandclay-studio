#!/usr/bin/env python3
"""reel.json -> script.json + voice + timeline.json + scene.html + mixed audio.

  python3 reelkit/build.py videos/<id>            everything
  python3 reelkit/build.py videos/<id> --plan     only the cut list (no voice, reuses timings.json)
  python3 reelkit/build.py videos/<id> --mix      cut list + sound (reuses voice.wav)
Then: node render.mjs videos/<id>/scene.html <seconds> out.mp4 videos/<id>/audio.wav
"""
import json, os, sys, shutil, subprocess
from pathlib import Path
HERE = Path(__file__).resolve().parent; ROOT = HERE.parent
sys.path[:0] = [str(ROOT), str(HERE)]
FPS = 30

def merge(a, b):
    o = dict(a)
    for k, v in b.items(): o[k] = merge(o[k], v) if isinstance(v, dict) and isinstance(o.get(k), dict) else v
    return o

def write_script(reel, vdir):
    lines = []
    for l in reel['lines']:
        x = {k: v for k, v in l.items() if k not in ('shots', 'ref', 'ref_from') and k[0] != '_'}
        x['caption'] = ' '.join(p.strip() for p in l.get('caption', l['say']).split('|')); lines.append(x)
    json.dump({'title': reel['title'], 'lead': reel.get('lead', .12), 'gap': reel.get('gap', .16), 'tail': reel.get('tail', 2.5), 'lines': lines}, open(vdir/'script.json', 'w'), ensure_ascii=False, indent=1)

def voice(reel, vdir):
    import tts
    try: tts.kokoro_pipeline(reel.get('voice', 'af_heart'))
    except Exception: # no PyTorch Kokoro here: use the ONNX build of the same voice
        import kokoro_onnx
        m = Path(os.environ.get('KOKORO_ONNX', Path.home()/'Desktop/spiritual channel reel folder/studio/pipeline/models'))
        K = kokoro_onnx.Kokoro(str(m/'kokoro-v1.0.onnx'), str(m/'voices-v1.0.bin')); tts.kokoro_pipeline = lambda v: K
        tts.synth = lambda p, text, v, speed: p.create(text, voice=v, speed=speed, lang='en-gb' if v.startswith('b') else 'en-us')[0].astype('float32')
    tts.build(str(vdir/'script.json'), reel.get('voice', 'af_heart'), str(vdir))

def load_style(name): # a style may start with "extends": "<other style>" and list only what differs
    s = json.load(open(HERE/'styles'/f'{name}.json')); return merge(load_style(s['extends']), s) if 'extends' in s else s

def guess(reel): # no voice yet: 0.36 s a word, so the cut list and contact sheet work from the first draft
    t, seg = reel.get('lead', .12), []
    for l in reel['lines']: d = max(.6, .36 * len(l['say'].split())); seg.append({'id': l['id'], 'start': t, 'end': t + d}); t += d + l.get('pause_after', reel.get('gap', .16))
    print('no voice yet: timings are a guess'); return {'duration': round(t + reel.get('tail', 2.5), 2), 'segments': seg}

def plan(reel, vdir):
    style = load_style(reel['style']); tm = json.load(open(vdir/'timings.json')) if (vdir/'timings.json').exists() else guess(reel); seg = {s['id']: s for s in tm['segments']}
    total, lead, mn = tm['duration'], style['pacing']['cut_lead'], style['pacing']['min_shot']; snap = lambda t: round(round(t * FPS) / FPS, 4)
    caps, refs, shots, cues, warn = [], [], [], [], []
    ids = [l['id'] for l in reel['lines']]
    starts = [0.0] + [snap(seg[i]['start'] - lead) for i in ids[1:]]; last = seg[ids[-1]]['end'] + reel['lines'][-1].get('pause_after', .16); ends = starts[1:] + [snap(last)]
    one = reel.get('format') == 'one-take' # no shots: the story module moves one camera, only captions and sounds are planned here
    def lay(group, a, b):
        n = sum(s.get('w', 1) for s in group); t = a
        for k, s in enumerate(group):
            e = snap(b) if k == len(group) - 1 else snap(t + (b - a) * s.get('w', 1) / n)
            if e - t < mn - 1e-6: warn.append(f"shot at {t:.2f}s lasts only {e - t:.2f}s")
            s = merge(reel.get('defaults', {}).get(s['set'], {}), s); s.update(t0=t, t1=e); shots.append(s)
            for c in s.get('sfx', []): name, _, off = c.partition('@'); cues.append({'sfx': name, 't': round(t + float(off or 0), 3)})
            t = e
    for l, a, b in zip(reel['lines'], starts, ends):
        s = seg[l['id']]; parts = [p.strip() for p in l.get('caption', l['say']).split('|')]; w = [len(p) + 2 for p in parts]; t = s['start'] - lead; dur = s['end'] - s['start']
        for k, p in enumerate(parts): # a caption stays up until the next one starts, or a moment after the last word
            e = t + dur * w[k] / sum(w) + (lead if k == 0 else 0); hold = min(b, s['end'] + .35) if k == len(parts) - 1 else e; caps.append({'text': p, 't0': snap(t), 't1': snap(hold)})
            if l.get('ref') and (k == 0 and not l.get('ref_from') or l.get('ref_from') and l['ref_from'] in p): refs.append({'text': l['ref'], 't0': snap(t), 't1': snap(min(b, s['end'] + .35))})
            t = e
        if one: cues.extend({'sfx': c.partition('@')[0], 't': round(max(0, a + float(c.partition('@')[2] or 0)), 3)} for c in l.get('sfx', []))
        else: lay(l['shots'], a, b)
    caps[0]['t0'] = 0.0
    if one: pass
    elif reel.get('tail_shots'): lay(reel['tail_shots'], ends[-1], total)
    else: shots[-1]['t1'] = total
    if reel.get('tail_caption'): caps.append({'text': reel['tail_caption'], 't0': snap(ends[-1] + .45), 't1': snap(total)})
    json.dump({'title': reel['title'], 'style': reel['style'], 'look': style, 'duration': total, 'cover': reel.get('cover'), 'cast': reel.get('cast', {}), 'shots': shots, 'captions': caps, 'refs': refs, 'cues': cues, 'marks': {l['id']: a for l, a in zip(reel['lines'], starts)} | {'tail': ends[-1]}, 'ends': {i: seg[i]['end'] for i in ids}}, open(vdir/'timeline.json', 'w'), ensure_ascii=False, indent=1)
    shutil.copy(HERE/('world.html' if one else 'scene.html'), vdir/'scene.html')
    if one: print(f'one unbroken shot, {total:.1f}s | {len(cues)} sound cues'); return
    L = sorted(s['t1'] - s['t0'] for s in shots)
    print(f"{len(shots)} shots in {total:.1f}s | median {L[len(L)//2]:.2f}s, shortest {L[0]:.2f}s, longest {L[-1]:.2f}s | {len(cues)} sound cues"); [print('  note:', w) for w in warn]

def main():
    vdir = Path(sys.argv[1]).resolve(); mode = sys.argv[2] if len(sys.argv) > 2 else ''; reel = json.load(open(vdir/'reel.json'))
    todo = [l['id'] for l in reel['lines'] if 'TEMPLATE' in l['say']]
    if todo and mode != '--plan': sys.exit(f"still template text in: {', '.join(todo)}")
    write_script(reel, vdir)
    if not mode: voice(reel, vdir)
    plan(reel, vdir)
    if mode != '--plan':
        import mix; mix.mix(vdir, reel)
if __name__ == '__main__': main()
