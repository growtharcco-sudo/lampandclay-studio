"""End-to-end test of both upload paths. Publishes NOTHING publicly.

Instagram: creates a Reel container from the hosted test video and waits until Instagram has processed it
(proves token, permission, hosting and video format). The container is never published and expires in 24 h.
YouTube: uploads the test video as UNLISTED, watches its visibility for ~5 minutes (YouTube locks uploads
from unaudited API projects to private shortly after upload), then deletes it.
"""
import os
import sys
import time

import requests

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "poster"))
import instagram  # noqa: E402
import youtube    # noqa: E402

PAGES = os.environ["PAGES_BASE"].rstrip("/")
url = f"{PAGES}/_test/video.mp4"
ok = True

r = requests.head(url, timeout=30)
print("Hosting:", "OK" if r.ok else "FAILED", r.status_code, url)
ok &= r.ok

tok, uid = instagram._env("IG_TOKEN"), instagram._env("IG_USER_ID")
B = instagram._base(tok)
c = requests.post(f"{B}/{uid}/media", data={"media_type": "REELS", "video_url": url, "caption": "test",
                                             "share_to_feed": "false", "access_token": tok}, timeout=60)
if not c.ok:
    print("Instagram: FAILED to create container", c.status_code, c.text[:400])
    ok = False
else:
    cid = c.json()["id"]
    st = {}
    for _ in range(40):
        st = requests.get(f"{B}/{cid}", params={"fields": "status_code,status", "access_token": tok},
                          timeout=30).json()
        if st.get("status_code") in ("FINISHED", "ERROR", "EXPIRED"):
            break
        time.sleep(10)
    fin = st.get("status_code") == "FINISHED"
    print("Instagram: processed the test video ->", st.get("status_code"), "(NOT published)" if fin else st)
    ok &= fin

if os.environ.get("SKIP_YT") == "1":
    print("YouTube: skipped this run")
else:
    local = "/tmp/t.mp4"
    open(local, "wb").write(requests.get(url, timeout=120).content)
    try:
        res = youtube.upload_short(local, "Pipeline test (deleted automatically)", "Automated test upload.",
                                   privacy="unlisted")
        vid = res["yt_video_id"]
        print("YouTube: upload OK, requested unlisted, API says:", res["yt_privacy"])
        yt = youtube._client()
        status = None
        for _ in range(10):
            time.sleep(30)
            items = yt.videos().list(part="status", id=vid).execute().get("items", [])
            status = items[0]["status"]["privacyStatus"] if items else None
            if status == "private":
                break
        if status == "unlisted":
            print("YouTube visibility: STAYED UNLISTED -> public uploads will work")
        else:
            print(f"YouTube visibility: {status} -> LOCKED TO PRIVATE, the API project needs Google's audit")
            ok = False
        try:
            youtube.delete(vid)
            print("YouTube: test video deleted")
        except Exception as e:
            print("YouTube: could not delete the test video, delete it in YouTube Studio:", e)
    except Exception as e:
        print("YouTube: FAILED", e)
        ok = False

print("ALL OK" if ok else "SOMETHING FAILED")
sys.exit(0 if ok else 1)
