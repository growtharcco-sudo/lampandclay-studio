# Lamp & Clay Studio

This repo makes and posts claymation Bible Reels for Lamp & Clay (YouTube @LampAndClay, Instagram @thelampandclay).
Every day the cloud workflow `daily-reel.yml` runs Claude to follow `ROUTINE.md` (section "Cloud daily run") step by step. Never post directly: queue it, and GitHub Actions posts at `post_at`.

Hard rules:
- Accuracy and respect first: `00-sacred-figures-guidelines.md` and `00-format-rules.md` (including Visual QA and
  the **release gate**: no video is queued without the independent reel-reviewer's GREEN flag, and the poster
  re-checks the video's SHA-256 against `APPROVED.json` before posting).
- Scripture quoted word for word from KJV or WEB only, checked against the text the same day. Every fact from a
  reputable source fetched the same day; every number in `math`, checked in Python.
- Full automation (owner's decision, 29 Nov 2026): scripts are fact-checked by the independent reviewer before animation
  instead of waiting for the owner. Descriptions say "reviewed by an independent AI reviewer" (never "by a human").
- No em dashes or en dashes in captions. Instagram caption ends with a real question, then exactly 5 hashtags
  including #lampandclay. YouTube description has a Sources list and 3 hashtags including #Shorts
  (`tools/check_post.py` enforces this).
- Voices: narrator Kokoro `af_heart`; Lumi `af_bella` at pitch 1.1 (hook and end card only).
- Instagram AI label and YouTube synthetic-content disclosure stay on.
- The owner cancels by commenting "skip" on the Reel's `[reel] <id>` issue (`skip.yml` creates `queue/<id>/SKIP`).
- Mac storage (owner's rule, 22 Dec 2026): once a Reel is live on both YouTube and Instagram for 1 hour, its local video, sound
  and picture files are deleted. `tools/cleanup_local.py` does it (a Mac background job runs it hourly). Never delete a
  Reel that is not live on both, and never delete scripts, sources or `APPROVED.json`.
- Never put tokens or passwords in files or chat: they live only in GitHub Secrets.
