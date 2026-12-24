#!/usr/bin/env python3
"""Contact sheet for a one-take Reel: python3 reelkit/strip.py videos/<id> [--every 1.5 | --t 1,2] [--cols 9] [--w 210] [--out x.jpg]. Runs 3 browsers at once."""
import argparse, json, os, shutil, signal, subprocess, time; from pathlib import Path
a = argparse.ArgumentParser(); a.add_argument('dir'); a.add_argument('--every', type=float, default=1.5); a.add_argument('--t'); a.add_argument('--cols', type=int, default=9); a.add_argument('--w', type=int, default=210); a.add_argument('--out', default='strip.jpg'); a.add_argument('--jobs', type=int, default=2); a = a.parse_args()
d = Path(a.dir); D = json.load(open(d/'timeline.json'))['duration']; ts = [float(x) for x in a.t.split(',')] if a.t else [round(i * a.every, 2) for i in range(int(D / a.every) + 1)]; tmp = d/f'_sheet{os.getpid()}'; shutil.rmtree(tmp, ignore_errors=True); n = min(a.jobs, len(ts))
ps = [subprocess.Popen(['node', 'render.mjs', str(d/'scene.html'), '1', '--stills', ','.join(map(str, ts[i::n])), '--outdir', str(tmp)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for i in range(n)]
import threading
seen = []
def watch(p): # a page error means the page never gets ready, so stop at once and say why
    for l in p.stdout:
        if l.startswith(('[pageerror]', '[page]')) and l not in seen: seen.append(l); print(l.strip()[:600])
        if l.startswith('[pageerror]'): [q.terminate() for q in ps]
[threading.Thread(target=watch, args=(p,), daemon=True).start() for p in ps]
# done as soon as every frame is on disk: a browser can hang while closing on a busy Mac, so close ours by hand
def stop():
    kids = {}
    for l in subprocess.check_output(['ps', '-Ao', 'pid=,ppid='], text=True).split('\n'):
        if l.strip(): c, p = map(int, l.split()); kids.setdefault(p, []).append(c)
    def walk(p):
        for k in kids.get(p, []): walk(k)
        try: os.kill(p, signal.SIGKILL)
        except ProcessLookupError: pass
    [walk(p.pid) for p in ps if p.poll() is None]
t0 = time.time()
while time.time() - t0 < 240 and any(p.poll() is None for p in ps) and not all((tmp/f'still_{t:.2f}.png').exists() for t in ts): time.sleep(.3)
time.sleep(.5); stop()
missing = [t for t in ts if not (tmp/f'still_{t:.2f}.png').exists()]
if missing: print('MISSING frames:', missing)
ts = [t for t in ts if (tmp/f'still_{t:.2f}.png').exists()]
if not ts: raise SystemExit('no frames were made')
(tmp/'l.txt').write_text('\n'.join(f"file 'still_{t:.2f}.png'" for t in ts)); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(tmp/'l.txt'), '-vf', f'scale={a.w}:-2,tile={a.cols}x{-(-len(ts) // a.cols)}:padding=4', '-frames:v', '1', a.out]); shutil.rmtree(tmp, ignore_errors=True); print(a.out, len(ts), 'frames')
