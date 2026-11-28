"""Check a post.json against the channel's caption rules. Exit 1 if anything breaks a rule.

  python3 tools/check_post.py queue/<id>/post.json

Rules: no em dashes or en dashes anywhere; the Instagram caption's last line before the hashtags is a real
question; exactly 5 Instagram hashtags including #lampandclay; the YouTube description has a "Sources:" list
and exactly 3 hashtags including #Shorts; title under 100 characters; valid post times with a timezone.
"""
import datetime as dt
import json
import re
import sys

BRAND = "#lampandclay"


def check(post):
    errs = []
    for k, v in post.items():
        if isinstance(v, str) and ("—" in v or "–" in v):
            errs.append(f"{k}: contains an em dash or en dash")
        if isinstance(v, list) and any(isinstance(x, str) and ("—" in x or "–" in x) for x in v):
            errs.append(f"{k}: contains an em dash or en dash")
    cap = post.get("instagram_caption", "")
    lines = [l.strip() for l in cap.strip().splitlines() if l.strip()]
    tags = re.findall(r"#\w+", lines[-1]) if lines else []
    if len(tags) != 5 or lines[-1].replace(" ", "") != "".join(tags):
        errs.append(f"instagram_caption: last line must be exactly 5 hashtags (found {len(tags)})")
    if BRAND not in [t.lower() for t in tags]:
        errs.append(f"instagram_caption: hashtags must include {BRAND}")
    if len(lines) < 2 or not lines[-2].endswith("?"):
        errs.append("instagram_caption: the line before the hashtags must be a question ending in '?'")
    if any("#" in l for l in lines[:-1]):
        errs.append("instagram_caption: hashtags only on the last line")
    desc = post.get("youtube_description", "")
    if "Sources:" not in desc:
        errs.append("youtube_description: needs a 'Sources:' list")
    yt_tags = re.findall(r"#\w+", desc)
    if len(yt_tags) != 3 or "#Shorts" not in yt_tags:
        errs.append(f"youtube_description: exactly 3 hashtags including #Shorts (found {yt_tags})")
    title = post.get("youtube_title", "")
    if not title or len(title) > 100 or "#" in title:
        errs.append("youtube_title: 1 to 100 characters, no hashtags")
    for k in ("post_at", "ig_post_at"):
        if k in post:
            t = dt.datetime.fromisoformat(post[k])
            if t.tzinfo is None:
                errs.append(f"{k}: needs a timezone (+05:30)")
    if "post_at" not in post:
        errs.append("post_at: missing")
    return errs


if __name__ == "__main__":
    bad = 0
    for p in sys.argv[1:]:
        errs = check(json.load(open(p)))
        print(p, "OK" if not errs else "PROBLEMS:")
        for e in errs:
            print("  -", e)
        bad += bool(errs)
    sys.exit(1 if bad else 0)
