#!/usr/bin/env python3
"""One picture of every shot (or of given times): python3 reelkit/contact.py videos/<id> [--t 1.0,2.5] [--cols 10] [--w 200] [--out sheet.jpg]"""
import json, subprocess, sys, shutil, argparse; from pathlib import Path
a = argparse.ArgumentParser(); a.add_argument('dir'); a.add_argument('--t'); a.add_argument('--cols', type=int, default=10); a.add_argument('--w', type=int, default=200); a.add_argument('--out'); a.add_argument('--shots'); a = a.parse_args()
d = Path(a.dir); tl = json.load(open(d/'timeline.json')); pick = range(len(tl['shots']))
if a.shots: pick = [int(x) for x in a.shots.split(',')]
ts = [float(x) for x in a.t.split(',')] if a.t else [round(tl['shots'][i]['t0'] + (tl['shots'][i]['t1'] - tl['shots'][i]['t0']) * .6, 2) for i in pick]
tmp = d/'_sheet'; shutil.rmtree(tmp, ignore_errors=True)
r = subprocess.run(['node', 'render.mjs', str(d/'scene.html'), '1', '--stills', ','.join(map(str, ts)), '--outdir', str(tmp)], capture_output=True, text=True)
print('\n'.join(l for l in (r.stdout + r.stderr).splitlines() if not l.startswith(('wrote', 'GPU'))))
fs = [tmp/f'still_{t:.2f}.png' for t in ts]; (tmp/'l.txt').write_text('\n'.join(f"file '{f.name}'" for f in fs)); rows = -(-len(fs) // a.cols); out = a.out or str(d/'contact.png')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(tmp/'l.txt'), '-vf', f'scale={a.w}:-2,tile={a.cols}x{rows}:padding=4', '-frames:v', '1', out]); shutil.rmtree(tmp, ignore_errors=True); print(out, len(fs), 'frames')
