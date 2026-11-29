"""The `media` branch holds only the videos waiting to be posted, served by GitHub Pages.

It is rebuilt as a single fresh commit every time, so its history never grows.
  python3 poster/media_branch.py add <id> <video.mp4> <cover.jpg>   # queue a video
  python3 poster/media_branch.py check <id>                         # prints "on media branch" or "MISSING"
  python3 poster/media_branch.py prune                              # drop everything already posted
"""
import os
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOT = ("lampandclay-bot", "lampandclay-bot@users.noreply.github.com")


def sh(*a, cwd=None, check=True):
    r = subprocess.run(a, cwd=cwd, text=True, capture_output=True)
    if check and r.returncode:                          # show git's own reason, with any token hidden
        err = r.stderr.strip()[-600:]
        tok = os.environ.get("GITHUB_TOKEN")
        raise SystemExit(f"{' '.join(a[:3])} failed: {err.replace(tok, '***') if tok else err}")
    return r


def _url():
    """In GitHub Actions use the job's token; locally git's own credentials apply."""
    url = sh("git", "remote", "get-url", "origin", cwd=ROOT).stdout.strip()
    tok, repo = os.environ.get("GITHUB_TOKEN"), os.environ.get("GITHUB_REPOSITORY")
    if tok and repo:
        url = f"https://x-access-token:{tok}@github.com/{repo}.git"
    return url


def _checkout():
    url = _url()
    tmp = tempfile.mkdtemp()
    for i in range(4):
        r = sh("git", "clone", "--depth", "1", "--branch", "media", url, tmp, check=False)
        if r.returncode == 0:
            return tmp
        shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        time.sleep(10)
    # Never start an empty branch just because a download failed: that would wipe every queued video.
    exists = sh("git", "ls-remote", "--heads", url, "media", check=False)
    if exists.returncode or exists.stdout.strip():
        raise SystemExit("could not download the media branch (it exists); stopping so nothing is wiped")
    if True:                                            # first run ever: no media branch yet
        shutil.rmtree(tmp)
        os.makedirs(tmp)
        sh("git", "init", "-q", cwd=tmp)
        sh("git", "remote", "add", "origin", url, cwd=tmp)
    return tmp


def _publish(tmp):
    open(os.path.join(tmp, ".nojekyll"), "w").close()
    site = os.path.join(ROOT, "pages")                  # home, privacy and terms pages always stay on the site
    for f in os.listdir(site) if os.path.isdir(site) else []:
        shutil.copy(os.path.join(site, f), os.path.join(tmp, f))
    shutil.rmtree(os.path.join(tmp, ".git"), ignore_errors=True)
    url = _url()
    sh("git", "init", "-q", "-b", "media", cwd=tmp)
    sh("git", "config", "user.name", BOT[0], cwd=tmp)
    sh("git", "config", "user.email", BOT[1], cwd=tmp)
    sh("git", "add", "-A", cwd=tmp)
    sh("git", "commit", "-q", "-m", "media queue", "--allow-empty", cwd=tmp)
    for i in range(3):                                  # large pushes sometimes drop on the first try
        r = sh("git", "push", "-q", "-f", url, "media", cwd=tmp, check=(i == 2))
        if r.returncode == 0:
            break
        print("push failed, retrying:", r.stderr.strip()[-200:])
        time.sleep(15)


def add(vid, video, cover):
    """Add a video, then re-check it is really on the branch (another run may have pushed at the same moment)."""
    for _ in range(4):
        tmp = _checkout()
        d = os.path.join(tmp, vid)
        os.makedirs(d, exist_ok=True)
        shutil.copy(video, os.path.join(d, "video.mp4"))
        shutil.copy(cover, os.path.join(d, "cover.jpg"))
        _publish(tmp)
        time.sleep(5)
        chk = _checkout()
        if os.path.exists(os.path.join(chk, vid, "video.mp4")):
            print("media branch has", vid)
            return
        print("video was overwritten by a parallel run, retrying")
        time.sleep(10)
    raise SystemExit("could not add video to media branch")


def prune():
    tmp = _checkout()
    qd = os.path.join(ROOT, "queue")
    queued = set(os.listdir(qd)) if os.path.isdir(qd) else set()
    for name in os.listdir(tmp):
        if name.startswith((".", "_")) or name in queued or name.endswith(".html"):
            continue                                    # _test stays for the deep check
        shutil.rmtree(os.path.join(tmp, name), ignore_errors=True)
    _publish(tmp)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "add":
        add(*sys.argv[2:5])
    elif cmd == "check":
        print("on media branch" if os.path.exists(os.path.join(_checkout(), sys.argv[2], "video.mp4")) else "MISSING")
    elif cmd == "prune":
        prune()
