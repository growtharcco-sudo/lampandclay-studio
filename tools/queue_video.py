"""Queue one APPROVED video for automatic posting. Never posts anything itself.

  python3 tools/queue_video.py videos/<folder>

Needs in videos/<folder>/: the final .mp4, thumbnail.jpg and post.json (captions + post_at, see ROUTINE.md).
Steps: release-gate verify (GREEN or stop) -> caption rules check -> copy post.json + APPROVED.json into
queue/<id>/ -> put the video and cover on the media branch -> re-check the media branch has them.
Then commit and push (ROUTINE.md step 6); GitHub Actions posts at post_at.
"""
import json
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def run(*a):
    r = subprocess.run(a, cwd=ROOT, text=True, capture_output=True)
    print(r.stdout.strip() or r.stderr.strip())
    return r.returncode


def main():
    vdir = os.path.normpath(sys.argv[1])
    vid = os.path.basename(vdir)
    if run("python3", "tools/review_reel.py", "verify", vdir):
        raise SystemExit("Release gate is not GREEN: not queued.")
    src = os.path.join(ROOT, vdir, "post.json")
    if run("python3", "tools/check_post.py", src):
        raise SystemExit("Caption rules failed: fix post.json first.")
    mp4s = sorted((f for f in os.listdir(os.path.join(ROOT, vdir)) if f.endswith(".mp4")),
                  key=lambda f: os.path.getmtime(os.path.join(ROOT, vdir, f)), reverse=True)
    video = os.path.join(ROOT, vdir, mp4s[0])
    cover = os.path.join(ROOT, vdir, "thumbnail.jpg")
    if not os.path.exists(cover):
        raise SystemExit("thumbnail.jpg is missing")
    q = os.path.join(ROOT, "queue", vid)
    os.makedirs(q, exist_ok=True)
    shutil.copy(src, os.path.join(q, "post.json"))
    shutil.copy(os.path.join(ROOT, "reviews", vid, "APPROVED.json"), os.path.join(q, "APPROVED.json"))
    if run("python3", "poster/media_branch.py", "add", vid, video, cover):
        raise SystemExit("Could not put the video on the media branch.")
    r = subprocess.run(["python3", "poster/media_branch.py", "check", vid], cwd=ROOT, text=True, capture_output=True)
    if "on media branch" not in r.stdout:
        raise SystemExit("Media branch re-check failed: video is MISSING.")
    post = json.load(open(src))
    print(f"Queued {vid}: YouTube {post['post_at']}, Instagram {post.get('ig_post_at', post['post_at'])}.")
    print("Now commit and push queue/ (ROUTINE.md step 6).")


if __name__ == "__main__":
    main()
