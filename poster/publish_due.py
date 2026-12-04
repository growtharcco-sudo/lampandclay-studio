"""Post every queued Reel whose time has come. Runs in GitHub Actions.

queue/<id>/post.json      captions, titles, post_at (YouTube) and ig_post_at (Instagram), ISO times with timezone
queue/<id>/APPROVED.json  the Reel Reviewer's green flag, bound to the video's SHA-256 (the release gate)
queue/<id>/SKIP           if present, the post is cancelled (the veto)
queue/<id>/BLOCKED        written by this script when the release gate fails or a post fails 3 times; nothing
                          more is tried until it is fixed and the file is deleted
media branch <id>/video.mp4 and <id>/cover.jpg, served at $PAGES_BASE/<id>/...

Release gate: the video served from Pages is downloaded and hashed BEFORE anything is posted. If it does not
match APPROVED.json byte for byte, nothing is posted and the run fails loudly.
Never posts twice (4 Dec 2026: a lost save once let a second run post the same Reel again):
  1. result.json is committed and pushed straight after EACH platform post (save_now, with retries);
     if that push fails, the run stops at once and does not restart itself.
  2. Before posting, Instagram (same caption, last 72 h) and YouTube (same title among recent uploads) are
     asked whether the Reel is already live; if it is, that post is recorded instead of posting again.
"""
import datetime as dt
import hashlib
import json
import os
import shutil
import sys
import tempfile
import time
import subprocess
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DRY = "--dry-run" in sys.argv
BREAKING_ONLY = "--breaking-only" in sys.argv          # used by the instant "post now" workflow
PAGES = os.environ.get("PAGES_BASE", "").rstrip("/")
MAX_ATTEMPTS = 3
RETRY_SECONDS = 600


class GateError(RuntimeError):
    """The served video is not the approved one: never retry automatically."""


def wait_public(url, tries=30):
    """GitHub Pages can take a few minutes to serve a freshly pushed file."""
    for _ in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=20) as r:
                if r.status == 200:
                    return True
        except Exception:
            pass
        time.sleep(10)
    raise RuntimeError(f"not reachable yet: {url}")


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def gate(d, local_video):
    """The release gate: the exact bytes being posted must be the ones the reviewer approved."""
    ap = os.path.join(d, "APPROVED.json")
    if not os.path.exists(ap):
        raise GateError("no APPROVED.json: the Reel Reviewer has not given this video a green flag")
    rec = json.load(open(ap))
    got = sha256(local_video)
    if rec.get("sha256") != got:
        raise GateError(f"video does not match the approved file (approved {rec.get('sha256', '')[:12]}, "
                           f"served {got[:12]}). Re-review needed.")
    return got


class SaveError(RuntimeError):
    """result.json could not be pushed: stop, so no later run can post the same Reel again."""


def save_now(msg):
    """Commit and push queue/ and posted/ right away; retry through races with other pushes."""
    if DRY or not os.environ.get("GITHUB_ACTIONS"):
        return
    g = lambda *a: subprocess.run(["git", "-c", "user.name=lampandclay-bot", "-c", "user.email=lampandclay-bot@users.noreply.github.com", *a],
                                 cwd=ROOT, capture_output=True, text=True)
    g("add", "-A", "queue", "posted")
    if g("diff", "--cached", "--quiet").returncode == 0:
        return
    g("commit", "-q", "-m", msg)
    for i in range(6):
        if g("pull", "-q", "--rebase", "origin", "main").returncode != 0:
            g("rebase", "--abort")
        if g("push", "-q", "origin", "HEAD:main").returncode == 0:
            print("  saved:", msg)
            return
        time.sleep(5 + 5 * i)
    raise SaveError("could not push result.json after 6 tries")


def main():
    now = dt.datetime.now(dt.timezone.utc)
    if not PAGES and not DRY:
        raise SystemExit("PAGES_BASE is not set")
    qdir = os.path.join(ROOT, "queue")
    failures, changed = 0, False
    os.makedirs(os.path.join(ROOT, "posted"), exist_ok=True)
    for vid in sorted(os.listdir(qdir)) if os.path.isdir(qdir) else []:
        d = os.path.join(qdir, vid)
        pj = os.path.join(d, "post.json")
        if not os.path.exists(pj):
            continue
        post = json.load(open(pj))
        if os.path.exists(os.path.join(d, "SKIP")):
            print(f"{vid}: skipped (veto)")
            shutil.move(d, os.path.join(ROOT, "posted", vid + "__skipped"))
            changed = True
            continue
        if os.path.exists(os.path.join(d, "BLOCKED")):
            print(f"{vid}: BLOCKED ({open(os.path.join(d, 'BLOCKED')).read().strip()})")
            continue
        if BREAKING_ONLY and not post.get("breaking"):
            continue
        yt_at = dt.datetime.fromisoformat(post["post_at"])
        ig_at = dt.datetime.fromisoformat(post.get("ig_post_at") or post["post_at"])
        rp = os.path.join(d, "result.json")
        res = json.load(open(rp)) if os.path.exists(rp) else {}
        if res.get("retry_after") and dt.datetime.fromisoformat(res["retry_after"]) > now:
            print(f"{vid}: waiting to retry after {res['retry_after']}")
            continue
        yt_due = "yt_video_id" not in res and yt_at <= now
        ig_due = "ig_media_id" not in res and ig_at <= now
        if not (yt_due or ig_due):
            nxt = min([t for t, done in ((yt_at, "yt_video_id" in res), (ig_at, "ig_media_id" in res)) if not done],
                      default=None)
            print(f"{vid}: not due until {nxt.isoformat() if nxt else '?'}")
            continue
        video_url, cover_url = f"{PAGES}/{vid}/video.mp4", f"{PAGES}/{vid}/cover.jpg"
        print(f"{vid}: due ({'YouTube ' if yt_due else ''}{'Instagram' if ig_due else ''}). video {video_url}")
        if DRY:
            continue
        local = os.path.join(tempfile.gettempdir(), f"{vid}.mp4")
        try:
            wait_public(video_url)
            urllib.request.urlretrieve(video_url, local)
            res["sha256"] = gate(d, local)
            print("  release gate: GREEN (served video matches the approved file)")
            if yt_due:
                import youtube
                found = youtube.find_recent(post["youtube_title"])
                if isinstance(found, dict):
                    print("  YouTube: already live, not posting again:", found["yt_url"])
                    res.update(found); json.dump(res, open(rp, "w"), indent=1); save_now(f"{vid}: YouTube already live")
                    yt_due = False
            if yt_due:
                res.update(youtube.upload_short(local, post["youtube_title"], post["youtube_description"],
                                                post.get("youtube_tags")))
                json.dump(res, open(rp, "w"), indent=1)
                save_now(f"{vid}: posted to YouTube")
                print("  YouTube:", res["yt_url"], res.get("yt_privacy"))
                try:                                     # thumbnail = the cover; never blocks the post
                    cov = os.path.join(tempfile.gettempdir(), f"{vid}_cover.jpg")
                    urllib.request.urlretrieve(cover_url, cov)
                    res["yt_thumbnail"] = youtube.set_thumbnail(res["yt_video_id"], cov)
                except Exception as e:
                    res["yt_thumbnail"] = f"failed ({type(e).__name__})"
                print("  YouTube thumbnail:", res.get("yt_thumbnail"))
                json.dump(res, open(rp, "w"), indent=1)
            if ig_due:
                import instagram
                found = instagram.find_recent(post["instagram_caption"])
                if found:
                    print("  Instagram: already live, not posting again:", found["ig_permalink"])
                    res.update(found)
                else:
                    res.update(instagram.publish_reel(video_url, post["instagram_caption"], cover_url))
                json.dump(res, open(rp, "w"), indent=1)
                save_now(f"{vid}: posted to Instagram")
                print("  Instagram:", res.get("ig_permalink"))
            changed = True
            if "yt_video_id" in res and "ig_media_id" in res:
                res["posted_at"] = now.isoformat()
                json.dump(res, open(rp, "w"), indent=1)
                try:                                     # keep the cover so a thumbnail can be retried later
                    urllib.request.urlretrieve(cover_url, os.path.join(d, "cover.jpg"))
                except Exception:
                    pass
                shutil.move(d, os.path.join(ROOT, "posted", vid))
        except SaveError as e:                           # never carry on: a later run might post it again
            print(f"  STOPPED: {e}")
            open(os.path.join(ROOT, ".changed"), "w").write("1")
            open(os.path.join(ROOT, ".save_failed"), "w").write(str(e))
            sys.exit(2)
        except Exception as e:                           # record and keep going; the run is marked failed at the end
            failures += 1
            res["last_error"] = f"{now.isoformat()} {e}"
            res["attempts"] = res.get("attempts", 0) + 1
            res["retry_after"] = (now + dt.timedelta(seconds=RETRY_SECONDS)).isoformat()
            if isinstance(e, GateError) or res["attempts"] >= MAX_ATTEMPTS:
                why = "release gate failed" if isinstance(e, GateError) else f"failed {res['attempts']} times"
                open(os.path.join(d, "BLOCKED"), "w").write(f"{why}: {e}\n")
                print(f"  BLOCKED: {why}. Fix it, then delete queue/{vid}/BLOCKED to try again.")
            json.dump(res, open(rp, "w"), indent=1)
            changed = True
            print(f"  FAILED: {e}")
        finally:
            if os.path.exists(local):
                os.remove(local)
    open(os.path.join(ROOT, ".changed"), "w").write("1" if changed else "0")
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    main()
