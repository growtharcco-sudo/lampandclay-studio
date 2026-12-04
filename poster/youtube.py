"""Upload a Short with the official YouTube Data API v3.

Needs: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (scope youtube.upload), made while signed in to the
Lamp & Clay channel. Uploads go out PUBLIC with the "altered or synthetic content" disclosure on.
"""
import os
import time

from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload


def _env(name):
    """Secrets pasted into GitHub sometimes carry the label ("YT_CLIENT_ID = ...") or spaces: clean them."""
    v = os.environ.get(name, "").strip()
    if "=" in v and v.split("=", 1)[0].strip().upper() == name:
        v = v.split("=", 1)[1].strip()
    return v.strip().strip('"').strip("'").strip()


def _client():
    creds = Credentials(None, refresh_token=_env("YT_REFRESH_TOKEN"),
                        client_id=_env("YT_CLIENT_ID"), client_secret=_env("YT_CLIENT_SECRET"),
                        token_uri="https://oauth2.googleapis.com/token")   # no scopes: use all the token was granted
    return build("youtube", "v3", credentials=creds, cache_discovery=False)


def upload_short(path, title, description, tags=None, privacy=None):
    privacy = privacy or os.environ.get("YT_PRIVACY", "public")
    body = {"snippet": {"title": title[:100], "description": description[:4900], "tags": tags or [],
                        "categoryId": "27",                     # Education
                        "defaultLanguage": "en", "defaultAudioLanguage": "en"},
            "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False,
                       "containsSyntheticMedia": True}}         # the "altered or synthetic content" disclosure
    yt = _client()
    req = yt.videos().insert(part="snippet,status", body=body,
                             media_body=MediaFileUpload(path, mimetype="video/mp4", resumable=True,
                                                        chunksize=8 << 20))
    resp = None
    while resp is None:
        _, resp = req.next_chunk()
    return {"yt_video_id": resp["id"], "yt_url": f"https://youtube.com/shorts/{resp['id']}",
            "yt_privacy": resp.get("status", {}).get("privacyStatus")}


def find_recent(title, n=15):
    """Duplicate guard: a recent upload on the channel with this exact title, or None.
    Returns "unknown" if the token can't list uploads (upload-only scope); the caller then relies on result.json."""
    try:
        yt = _client()
        ch = yt.channels().list(part="contentDetails", mine=True).execute()
        up = ch["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
        items = yt.playlistItems().list(part="snippet", playlistId=up, maxResults=n).execute().get("items", [])
    except Exception:
        return "unknown"
    for it in items:
        sn = it["snippet"]
        if sn.get("title", "").strip() == title[:100].strip():
            vid = sn["resourceId"]["videoId"]
            return {"yt_video_id": vid, "yt_url": f"https://youtube.com/shorts/{vid}", "yt_privacy": "found existing"}
    return None


def set_thumbnail(video_id, image_path, tries=8, wait=45):
    """Use the cover as the Short's thumbnail. YouTube only applies it once the video has processed, so retry.
    Custom Shorts thumbnails are not enabled for every channel yet; a refusal never blocks the post."""
    yt = _client()
    mime = "image/png" if image_path.lower().endswith(".png") else "image/jpeg"
    for i in range(tries):
        try:
            yt.thumbnails().set(videoId=video_id, media_body=MediaFileUpload(image_path, mimetype=mime)).execute()
            return "set"
        except HttpError as e:
            code = e.resp.status
            if code == 403:
                return "not allowed yet (custom Shorts thumbnails not enabled for this channel)"
            if code in (400, 404, 409) and i < tries - 1:
                time.sleep(wait)
                continue                                         # still processing
            return f"failed ({code})"
        except Exception as e:
            return f"failed ({type(e).__name__})"
    return "failed (video still processing)"


def delete(video_id):
    """Only for the deep check's test upload (needs the upload scope's delete right; may be refused)."""
    _client().videos().delete(id=video_id).execute()
