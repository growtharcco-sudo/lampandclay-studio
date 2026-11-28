"""Set the saved cover as the YouTube thumbnail for posted Shorts that don't have one yet."""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "poster"))
import youtube  # noqa: E402

for vid in sorted(os.listdir(os.path.join(ROOT, "posted"))):
    d = os.path.join(ROOT, "posted", vid)
    rp, cov = os.path.join(d, "result.json"), os.path.join(d, "cover.jpg")
    if not (os.path.exists(rp) and os.path.exists(cov)):
        continue
    res = json.load(open(rp))
    if not res.get("yt_video_id") or res.get("yt_thumbnail") == "set":
        continue
    res["yt_thumbnail"] = youtube.set_thumbnail(res["yt_video_id"], cov, tries=1)
    print(vid, res["yt_video_id"], "->", res["yt_thumbnail"])
    json.dump(res, open(rp, "w"), indent=1)
