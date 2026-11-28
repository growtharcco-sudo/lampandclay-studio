"""One-time: get the YouTube key for the Lamp & Clay channel and store it straight in GitHub Secrets.

Run on your Mac (it opens a browser to sign in). At sign-in, pick the Google account that owns the channel
and, when Google asks which channel, choose **Lamp & Clay · Bible Stories** (not The Unhyped).

  .venv/bin/python tools/get_youtube_token.py ~/Downloads/client_secret_XXXX.json --github growtharcco-sudo/lampandclay-studio

With --github the three values go directly into the repo's Actions secrets via the GitHub CLI and are never
printed. Without it, nothing is stored and nothing is printed except a reminder (keys never go in a chat).
Scopes: youtube.upload (post Shorts, set thumbnails) and youtube.force-ssl (lets the deep check delete its
own test upload and read its visibility).
"""
import json
import subprocess
import sys

from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = ["https://www.googleapis.com/auth/youtube.upload",
          "https://www.googleapis.com/auth/youtube.force-ssl"]


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    secret_file = sys.argv[1]
    repo = sys.argv[sys.argv.index("--github") + 1] if "--github" in sys.argv else None
    if not repo:
        raise SystemExit("Add --github <owner/repo> so the keys go straight into GitHub Secrets.")
    flow = InstalledAppFlow.from_client_secrets_file(secret_file, SCOPES)
    creds = flow.run_local_server(port=0, prompt="consent select_account", access_type="offline")
    cfg = json.load(open(secret_file))
    cfg = cfg.get("installed") or cfg.get("web")
    if not creds.refresh_token:
        raise SystemExit("Google did not return a refresh token. Run again and accept every screen.")
    for name, value in (("YT_CLIENT_ID", cfg["client_id"]), ("YT_CLIENT_SECRET", cfg["client_secret"]),
                        ("YT_REFRESH_TOKEN", creds.refresh_token)):
        r = subprocess.run(["gh", "secret", "set", name, "--repo", repo], input=value, text=True,
                           capture_output=True)
        print(f"{name}: {'saved to GitHub Secrets' if r.returncode == 0 else 'FAILED ' + r.stderr.strip()[:200]}")
    print("Done. Next: GitHub > Actions > Check keys > Run workflow.")


if __name__ == "__main__":
    main()
