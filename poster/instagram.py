"""Publish a Reel with the official Instagram Graph API.

Needs: IG_USER_ID and IG_TOKEN: a Meta SYSTEM USER token (starts with EAA, never expires) with instagram_basic,
instagram_content_publish, pages_show_list, pages_read_engagement. The video must be reachable at a public URL
(GitHub Pages). The AI label is switched on for every Reel.
"""
import os, time, requests

VER = os.environ.get("IG_API_VERSION", "v26.0")


def _env(name):
    """Secrets pasted into GitHub sometimes carry the label ("IG_TOKEN = ...") or spaces: clean them."""
    v = os.environ.get(name, "").strip()
    if "=" in v and v.split("=", 1)[0].strip().upper() == name:
        v = v.split("=", 1)[1].strip()
    return v.strip().strip('"').strip("'").strip()


def _base(token):
    """Instagram-login tokens start with IG...; Facebook/Unified-login (system user) tokens start with EAA."""
    host = "graph.facebook.com" if token.startswith("EAA") else "graph.instagram.com"
    return f"https://{host}/{VER}"


def _check(r):
    if r.status_code >= 400:
        raise RuntimeError(f"Instagram API error {r.status_code}: {r.text[:500]}")
    return r.json()


def publish_reel(video_url, caption, cover_url=None, ai_label=True, token=None, user_id=None):
    token = token or _env("IG_TOKEN"); user_id = user_id or _env("IG_USER_ID")
    BASE = _base(token)
    data = {"media_type": "REELS", "video_url": video_url, "caption": caption, "share_to_feed": "true",
            "access_token": token}
    if cover_url: data["cover_url"] = cover_url
    if ai_label: data["is_ai_generated"] = "true"
    try:
        cid = _check(requests.post(f"{BASE}/{user_id}/media", data=data, timeout=60))["id"]
    except RuntimeError as e:
        if ai_label and "is_ai_generated" in str(e):      # older API versions: retry without the label field
            data.pop("is_ai_generated"); cid = _check(requests.post(f"{BASE}/{user_id}/media", data=data, timeout=60))["id"]
        else:
            raise
    # Instagram downloads and processes the video; poll for up to ~10 minutes
    for _ in range(40):
        st = _check(requests.get(f"{BASE}/{cid}", params={"fields": "status_code,status", "access_token": token},
                                 timeout=30))
        if st.get("status_code") == "FINISHED": break
        if st.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram could not process the video: {st}")
        time.sleep(15)
    else:
        raise RuntimeError("Instagram processing timed out")
    mid = _check(requests.post(f"{BASE}/{user_id}/media_publish",
                               data={"creation_id": cid, "access_token": token}, timeout=60))["id"]
    link = _check(requests.get(f"{BASE}/{mid}", params={"fields": "permalink", "access_token": token},
                               timeout=30)).get("permalink")
    return {"ig_media_id": mid, "ig_permalink": link}


def find_recent(caption, hours=72, token=None, user_id=None):
    """Duplicate guard: the Reel already on the account with this exact caption, posted in the last `hours`.
    Returns {"ig_media_id", "ig_permalink"} or None. Raises if Instagram can't be asked (then nothing is posted)."""
    import datetime as dt
    token = token or _env("IG_TOKEN"); user_id = user_id or _env("IG_USER_ID")
    r = _check(requests.get(f"{_base(token)}/{user_id}/media", timeout=30,
                            params={"fields": "id,caption,permalink,timestamp", "limit": 25, "access_token": token}))
    since = dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=hours)
    want = " ".join((caption or "").split())
    for m in r.get("data", []):
        ts = dt.datetime.strptime(m["timestamp"], "%Y-%m-%dT%H:%M:%S%z")
        if ts >= since and " ".join((m.get("caption") or "").split()) == want:
            return {"ig_media_id": m["id"], "ig_permalink": m.get("permalink")}
    return None


def refresh_token(token):
    """Instagram-login tokens last 60 days; refreshing returns a fresh 60-day token.
    Facebook/system-user tokens (EAA...) are refreshed differently or never expire, so they are returned unchanged."""
    if token.startswith("EAA"): return token
    r = requests.get("https://graph.instagram.com/refresh_access_token",
                     params={"grant_type": "ig_refresh_token", "access_token": token}, timeout=30)
    return _check(r)["access_token"]
