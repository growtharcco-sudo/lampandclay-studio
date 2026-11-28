"""Print seconds until the earliest pending post (YouTube or Instagram part) that is not skipped.
0 if one is already due, -1 if nothing is queued."""
import datetime as dt
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def pending_times(d, post):
    """The times still to post for one queued Reel: YouTube at post_at, Instagram at ig_post_at (or post_at)."""
    rp = os.path.join(d, "result.json")
    res = json.load(open(rp)) if os.path.exists(rp) else {}
    out = []
    retry = dt.datetime.fromisoformat(res["retry_after"]) if res.get("retry_after") else None
    if "yt_video_id" not in res:
        out.append(dt.datetime.fromisoformat(post["post_at"]))
    if "ig_media_id" not in res:
        out.append(dt.datetime.fromisoformat(post.get("ig_post_at") or post["post_at"]))
    return [max(t, retry) for t in out] if retry else out


if __name__ == "__main__":
    q = os.path.join(ROOT, "queue")
    now = dt.datetime.now(dt.timezone.utc)
    best = None
    for v in os.listdir(q) if os.path.isdir(q) else []:
        d = os.path.join(q, v)
        p = os.path.join(d, "post.json")
        if not os.path.exists(p) or os.path.exists(os.path.join(d, "SKIP")) or os.path.exists(os.path.join(d, "BLOCKED")):
            continue
        for when in pending_times(d, json.load(open(p))):
            s = (when - now).total_seconds()
            best = s if best is None else min(best, s)
    print(-1 if best is None else max(0, int(best)))
