#!/usr/bin/env python3
"""Free Mac storage: delete a Reel's heavy local files once it is live on BOTH YouTube and Instagram.

  python3 tools/cleanup_local.py              # delete what is safe to delete
  python3 tools/cleanup_local.py --dry-run    # only say what it would delete

A Reel is cleaned only when ALL of these are true, otherwise it is left alone:
  1. GitHub's posted/<id>/result.json has a YouTube id AND an Instagram id, and posted_at is over 1 hour ago
  2. YouTube still answers for that video (it is really up)
Deleted: the videos, sound files and pictures inside videos/<id>/ and the reviewer's frames in reviews/<id>/.
Kept: scripts, story, captions, timings, APPROVED.json, so the Reel can be rendered again.
Reels that are waiting, skipped, blocked or never queued are never touched. Needs no password or token.
"""
import datetime as dt
import json
import shutil
import subprocess
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = "https://raw.githubusercontent.com/growtharcco-sudo/lampandclay-studio/main/posted/"
BUFFER = dt.timedelta(hours=1)
HEAVY = {".mp4", ".mov", ".wav", ".mp3", ".png", ".jpg", ".jpeg"}
DRY = "--dry-run" in sys.argv


def get(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read()


def live_since(vid):
    """When both posts were confirmed live, or None with a reason."""
    try:
        res = json.loads(get(f"{RAW}{vid}/result.json"))
    except urllib.error.HTTPError as e:
        return None, "not posted yet" if e.code == 404 else f"GitHub answered {e.code}"
    except Exception as e:
        return None, f"could not check ({type(e).__name__})"
    if not (res.get("yt_video_id") and res.get("ig_media_id") and res.get("posted_at")):
        return None, "not live on both yet"
    try:
        get(f"https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v={res['yt_video_id']}")
    except Exception as e:
        return None, f"YouTube did not confirm the video ({type(e).__name__})"
    return dt.datetime.fromisoformat(res["posted_at"]), ""


def main():
    now, freed = dt.datetime.now(dt.timezone.utc), 0
    ls = subprocess.run(["git", "ls-files", "-z", "videos", "reviews"], cwd=ROOT, capture_output=True, text=True)
    if ls.returncode:
        sys.exit(f"git could not list the project's files, so nothing was deleted: {ls.stderr.strip()[:200]}")
    tracked = {ROOT / f for f in ls.stdout.split("\0") if f}   # files saved in the project itself are never deleted
    for d in sorted((ROOT / "videos").iterdir()):
        if not d.is_dir() or d.is_symlink():
            continue
        files = [f for f in d.rglob("*") if f.is_file() and not f.is_symlink() and f.suffix.lower() in HEAVY and f not in tracked]
        rev = ROOT / "reviews" / d.name
        evidence = [x for x in rev.iterdir() if x.is_dir() and not x.is_symlink() and not any(x in t.parents for t in tracked)] if rev.is_dir() else []
        size = sum(f.stat().st_size for f in files) + sum(f.stat().st_size for e in evidence for f in e.rglob("*") if f.is_file())
        if size < 1_000_000:
            continue
        since, why = live_since(d.name)
        if since and now - since < BUFFER:
            since, why = None, "live for less than an hour"
        if not since:
            print(f"keep   {d.name} ({size / 1e6:.0f} MB): {why}")
            continue
        print(f"{'would delete' if DRY else 'delete'} {d.name}: {size / 1e6:.0f} MB, live since {since:%d %b %H:%M} UTC")
        if not DRY:
            for f in files:
                f.unlink()
            for e in evidence:
                shutil.rmtree(e)
        freed += size
    print(f"{now:%Y-%m-%d %H:%M} UTC: {'would free' if DRY else 'freed'} {freed / 1e6:.0f} MB")


if __name__ == "__main__":
    main()
