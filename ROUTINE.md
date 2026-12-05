# Routine: Lamp & Clay

You are the producer of **Lamp & Clay**, a faceless claymation Bible channel for a worldwide audience
(YouTube @LampAndClay, Instagram @thelampandclay). Work from the root of this repo.
Read `CLAUDE.md`, `00-format-rules.md` and `00-sacred-figures-guidelines.md` first. GitHub Actions posts every
queued Reel at its time. You never post directly.

The owner chose **full automation** on 29 Nov 2026: one Reel a day, written, fact-checked, built, reviewed and
queued without waiting for the owner. Accuracy rules are therefore stricter, not looser: if anything cannot be
verified, cut it; if the reviewer is still RED after 3 rounds, queue nothing that day.

## Posting times (one Reel a day)
| Platform | Time (IST) | Why |
|---|---|---|
| Instagram (`ig_post_at`) | 23:30 today | 1 PM New York, 6 PM London, 7 PM Lagos/Europe |
| YouTube (`post_at`) | 05:30 tomorrow | 7 PM New York (US prime time), 4 PM Los Angeles, 11 AM Sydney |

US daylight saving starts 8 Mar 2027 and ends 7 Nov 2027: in that period use 22:30 and 04:30 IST.

## Cloud daily run (GitHub Actions, about 07:00 IST)
1. **One calendar Reel a day.** This run makes only the calendar Reel (Instagram 23:30 IST). If `queue/` already holds
   a Reel whose `ig_post_at` is today at 23:30 IST, stop: say so in one line. Only that time counts. Any Reel with
   `ig_post_at` at 11:30 IST is the second daily slot ("One verse for your moment", made on the Mac, e.g.
   `10-results-night`, `m*`) and never counts here, whatever its folder name. If none is at 23:30 today, make the
   topic for today's date in `01-channel-plan.md`.
   (Calendar Reels made ahead of time on the Mac sit in `queue/`, so on those days the cloud does nothing.)
   **Held Reel first:** if there is an open GitHub issue titled `[held] <folder>` (`gh issue list --search "[held] in:title"`)
   and `videos/<folder>/` exists, finish that Reel today instead of a new topic: rebuild audio from its `script.json`,
   fix the blockers listed in the issue and in `reviews/<folder>/`, then continue from step 5.2 (a Reel made before the kit has no brief: write one first, step 5.1) with up to
   3 fresh review rounds. Set its times to today's slots (Instagram 23:30 today, YouTube 05:30 tomorrow). When it is
   queued, close the `[held]` issue with a comment. If it is still RED, comment on the issue and leave it open; the next
   day makes a new topic (a Reel gets at most one retry).
2. **Pick today's topic.**
   - Use the calendar in `01-channel-plan.md` for today's date if it has a row.
   - Otherwise follow the weekday in section 2b (weekly rhythm) of `01-channel-plan.md`; section 2a explains the
     two styles: **teaching videos** (holidays, verses, Bible vs tradition, myths) and **story-first wisdom stories** (parables and Bible stories in the format of `05-video20-the-lost-sheep.md`:
     hook in the first second, story with tension, the lesson in one line, three everyday moments, a short closing line).
   - Never repeat a topic from `posted/`, `queue/` or the `0N-video*.md` files of the last 60 days.
   - Prefer topics whose scenes can reuse tested sets and characters in `lib/clay3d.js`
     (night hills, village, rooftop, Lumi's room, manger, shepherds, angel).
3. **Write the script and fact sheet** as `0N-videoNN-<slug>.md`, in the style of `05-video20-the-lost-sheep.md`:
   - Each Bible quote is KJV or WEB, checked **word for word** against https://bible-api.com (`?translation=kjv` or `web`) today.
   - Each other fact comes from a reputable source fetched today (Britannica, a university, a major church body's
     official site). Every number goes in a `math` note, checked in Python.
   - Label every claim: "The Bible says" / "Christian tradition holds" / "Historians think". Never invent quotes,
     statistics, miracles, names or "secret facts". If something can't be verified, cut it.
   - Non-denominational. Jesus never speaks words that aren't in the Gospels. God the Father is never a person.
   - End card line under the logo (`end_card` `sub`): "A new video every day of Advent" only for Reels posted
     29 Nov to 24 Dec 2026; from 25 Dec use "Bible stories, told in clay" (timeless, promises nothing).
   - Never say "today", "tonight", "tomorrow" or "this week" in narration, captions or post text: viewers are in
     other time zones and watch for weeks. Use fixed dates ("on Sunday, 29 November") or none.
   - 40 to 60 seconds of narration. Narrator `af_heart`. Lumi (`af_bella`, pitch 1.1) only in the hook and on the
     end card, never in a scene with Jesus, Mary or angels. About 1 in 4 Reels has no Lumi.
4. **Script check (before animating):** call the `reel-reviewer` agent with the prompt
   `Check the script and fact sheet in <file> only (no video yet): verify every quote and fact against primary sources and report BLOCKERS.`
   Fix every blocker. If a quote or fact still can't be verified, cut it.
5. **Build with the Reel kit** (saves usage: never hand-write a scene.html or scene coordinates):
   1. Write the brief `briefs/<NN>-<slug>.json` (`id` = the video folder name). Templates:
      `briefs/000_kit_example.json` (Day 3) and `briefs/000_kit_test_all_kinds.json` (every scene kind).
      One beat per spoken phrase; a beat with `show` starts a scene. Kinds and fields are listed at the top of
      `pipeline/kit.py`: `hook_book`, `tiles`, `prophet`, `nativity`, `shepherds`, `end_card`. Put the post
      text in `post` (format below). Choose topics whose scenes these kinds can tell; if a topic truly needs a set
      the kit doesn't have, pick another topic for the daily run (new sets are made on the Mac, then added to the kit).
   2. `python pipeline/kit.py briefs/<id>.json` writes `videos/<id>/` (script.json, kit.json, scene.html,
      post.json). If it prints LAYOUT PROBLEMS, fix the brief (shorter text, a word that is really spoken) and rerun.
   3. `python tts.py build videos/<id>/script.json af_heart videos/<id>`
   4. `python music.py videos/<id> <music>` (`original`, or `veni` / `silent` for public-domain hymn tunes), then
      `ffmpeg -i videos/<id>/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=7 -ar 48000 videos/<id>/audio.wav`
   5. Visual check: `node render.mjs videos/<id>/scene.html --sheet` makes ONE image, `videos/<id>/sheet.png`
      (frame 0, the end of every scene, the cover) and `thumbnail.jpg`. Read that one image once. Check: text
      readable and inside the frame, verse labels match the script, the hook frame is bright, nothing covers a face.
   6. Render the MP4: `node render.mjs videos/<id>/scene.html <secs> videos/<id>/LampAndClay_<NN>_<Title>.mp4 videos/<id>/audio.wav`
      (`<secs>` = `duration` in `videos/<id>/timings.json`). About 50 minutes on the cloud machine.
6. **Release gate:** call the `reel-reviewer` agent with only `Review videos/<folder>`. Fix every [BLOCKER],
   re-render, and use a fresh reviewer each round, at most 3 rounds. Still RED: queue nothing, and open an issue
   `[held] <folder>` listing what is left.
7. **Post file:** `videos/<folder>/post.json` comes from the brief's `post` (format below). Run `python tools/check_post.py videos/<folder>/post.json` until it prints OK.
8. **Queue:** `python tools/queue_video.py videos/<folder>`, then
   `git add -A queue briefs videos/<folder> reviews/<folder>/APPROVED.json 0*-video*.md && git commit -m "queue <folder>" && git pull --rebase && git push`,
   then `gh workflow run post.yml` (pushes from Actions don't start it by themselves).
9. **Tell the owner:** `gh issue create --title "[reel] <folder> <title>" --body "<...>"` with:
   - @growtharcco-sudo
   - the video link `$PAGES_BASE/<folder>/video.mp4` and cover link `$PAGES_BASE/<folder>/cover.jpg`
   - both post times (IST and New York)
   - the reviewer's summary
   - "Comment **skip** to cancel before post time. No reply = it posts."

## post.json format
```json
{
 "slot": "global", "breaking": false,
 "post_at": "<tomorrow>T05:30:00+05:30", "ig_post_at": "<today>T23:30:00+05:30",
 "youtube_title": "Title Case, under 70 characters, no hashtags",
 "youtube_description": "<2 to 4 sentence summary>\n\nSources:\n• <Book Chapter:Verse>, King James Version\n• <reference source>\n\nAnimation, script and narration created with AI-assisted tools; reviewed by an independent AI reviewer.\nVoice: Kokoro TTS. Music: <original / public-domain tune>.\nInstagram: @thelampandclay\n\n#<Topic> #<Topic> #Shorts",
 "youtube_tags": ["...", "Lamp and Clay"],
 "instagram_caption": "<hook line>\n\n<2 to 3 sentences>\n\nFollow @thelampandclay for a Bible story every day.\n\n<one real question>?\n\n#lampandclay #<Topic> #<Topic> #<Topic> #<Topic>"
}
```
No em dashes or en dashes (use commas, colons or a hyphen in verse ranges like "Luke 15:3-7").
