#!/usr/bin/env python3
"""Start a new Reel from a storytelling flow.
  python3 reelkit/new.py <id> --flow strange-act --who joseph --set village [--title "..."] [--seconds 60]
  python3 reelkit/new.py --list            flows, and the Bible stories that fit each
Writes videos/<id>/reel.json with every beat, camera, action, sound and music mood in place. Replace each TEMPLATE line, then run build.py."""
import argparse, json, sys; from pathlib import Path
HERE = Path(__file__).resolve().parent; a = argparse.ArgumentParser(); a.add_argument('id', nargs='?'); a.add_argument('--flow', default='quiet-hero'); a.add_argument('--who', default='joseph'); a.add_argument('--set', default='village'); a.add_argument('--title', default='TEMPLATE title'); a.add_argument('--seconds', type=float, default=60); a.add_argument('--style', default='clay-cuts'); a.add_argument('--list', action='store_true'); a = a.parse_args()
if a.list or not a.id:
    for f in sorted((HERE/'flows').glob('*.json')): j = json.load(open(f)); print(f"{j['id']:20} {j['use_when']}\n{'':20} {j['shape']}\n{'':20} fits: {'; '.join(j['fits'])}\n")
    sys.exit()
F = json.load(open(HERE/'flows'/f'{a.flow}.json')); d = HERE.parent/'videos'/a.id; out = d/'reel.json'
if out.exists(): sys.exit(f'{out} already exists')
lines, music, mood = [], [], None
for b in F['beats']:
    shots = []
    for s in b['shots']: s = dict(s); who = s.pop('who', a.who); act = s.pop('act'); shots.append({'set': s.pop('set', a.set), 'on': who, **s, 'act': {who: [act]}})
    say = b['say'] if b['say'].startswith('TEMPLATE') else 'TEMPLATE, like: ' + b['say']
    lines.append({'id': b['id'], 'say': say, 'caption': say, '_job': b['job'], '_seconds': round(b['share'] * a.seconds, 1), 'shots': shots})
    if b['mood'] != mood: music.append({'at': b['id'], 'mood': b['mood']}); mood = b['mood']
last = lines[-1]['shots'][-1]; music.append({'at': 'tail', 'mood': 'final'})
reel = {'title': a.title, 'style': a.style, 'flow': a.flow, 'voice': 'af_heart', 'lead': .12, 'gap': .16, 'tail': 2.7, 'cover': {'lines': ['TWO TO', 'SIX WORDS'], 'shot': {**lines[0]['shots'][-1], 'cam': 'bust', 'shift': -.2, 'dist': 3.5}}, 'music': music, 'lines': lines, 'tail_caption': F['tail_caption'], 'tail_shots': [{**{k: v for k, v in last.items() if k != 'sfx'}, 'tap': {'at': .35, 'x': -.01, 'y': -.12}, 'sfx': ['pop@0.45', 'tap@1.3', 'ignite@1.32']}]}
d.mkdir(parents=True, exist_ok=True); json.dump(reel, open(out, 'w'), indent=1, ensure_ascii=False); print(f"{out.relative_to(HERE.parent)}: {len(lines)} beats, {sum(len(l['shots']) for l in lines)} shots. See it without a voice: python3 reelkit/build.py videos/{a.id} --plan && python3 reelkit/contact.py videos/{a.id}")
