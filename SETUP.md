# Lamp & Clay Studio: one-time setup for automatic posting

Everything is free: a public GitHub repo, GitHub Actions and GitHub Pages.
Keys go only into GitHub's encrypted Secrets, never into a file or a chat. Claude guides each step one screen at a time.

## A. GitHub
1. Repo `growtharcco-sudo/lampandclay-studio`, **Public** (videos are hosted from it, so Instagram can fetch them).
2. If Claude can't push: github.com/settings/installations → Claude → Configure → add `lampandclay-studio`.
3. After Claude's first push: repo → Settings → Pages → Source *Deploy from a branch* → `media` / `(root)` → Save.
   The site is https://growtharcco-sudo.github.io/lampandclay-studio/ (home, privacy and terms pages).

## B. Instagram key (never expires): reuse the existing Meta app and system user
1. @thelampandclay must be a **Professional (Creator)** account, linked to a Facebook Page
   (Page "Lamp & Clay · Bible Stories"): Facebook Page → Settings → Linked accounts → Instagram → Connect.
2. business.facebook.com → your existing Business portfolio → Accounts → Pages → Add → the Lamp & Clay Page.
   Accounts → Instagram accounts → Add → @thelampandclay.
3. Business settings → Users → System users → your existing system user → **Assign assets**:
   the Lamp & Clay Page (Full control) and @thelampandclay (Full control). The app stays assigned as before.
4. Same system user → **Generate new token** → your existing app → expiration **Never** → tick:
   `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`.
   Copy the token (starts with EAA) and store it **in your own Terminal**, not in a chat:
   `gh secret set IG_TOKEN --repo growtharcco-sudo/lampandclay-studio` (paste when it asks, press Enter).
5. `IG_USER_ID`: leave it empty and run **Actions → Check keys**. It prints the Instagram account ID; then
   `gh secret set IG_USER_ID --repo growtharcco-sudo/lampandclay-studio` with that number.

## C. YouTube key: reuse the existing Google Cloud project and OAuth client, NEW refresh token
1. console.cloud.google.com → the existing project → APIs & Services → Credentials → the existing
   **Desktop** OAuth client → Download JSON (if it isn't already in Downloads).
2. On the Mac, in Terminal, from the project folder:
   `.venv/bin/python tools/get_youtube_token.py ~/Downloads/client_secret_XXXX.json --github growtharcco-sudo/lampandclay-studio`
   A browser opens: pick the Google account, then **choose the Lamp & Clay channel** (not The Unhyped), and allow.
   The three YouTube keys go straight into GitHub Secrets and are never printed.
3. Quota: the project's free 10,000 units a day are shared with The Unhyped. One upload costs about 1,650 units,
   so 3 Unhyped + 1 to 2 Lamp & Clay uploads a day fit.

## D. Secrets (all five)
`IG_TOKEN`, `IG_USER_ID`, `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`
(repo → Settings → Secrets and variables → Actions shows the names, never the values).

## E. Test before switching on (publishes nothing publicly)
1. Actions → **Check keys** → Run workflow: prints the Instagram username and ID and the YouTube channel name.
2. Actions → **Deep check** → Run workflow: Instagram processes a test Reel WITHOUT publishing it; YouTube gets an
   UNLISTED test upload, checked for ~5 minutes to see it stays unlisted, then deleted.
3. Only after both pass: one real end-to-end post (the first approved video), then the daily task is switched on.

## F. Daily scheduled task (Claude, on the Mac)
One local scheduled task follows `ROUTINE.md`. It runs on this Mac (our 3D renderer needs it), only while the
Claude app is open. It needs "Skip all approvals" on, and no connectors it doesn't use.
