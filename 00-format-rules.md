# Lamp & Clay: format rules (standing, approved by the channel owner)
These apply from Day 3 on, alongside `00-sacred-figures-guidelines.md`. Days 1 and 2 were made before these rules and are not changed.

## Lumi (mascot) rules
- **One consistent design.** Lumi is the channel's recurring host, with the same face, curly dark hair, teal shirt and yellow scarf in every video. Lumi **carries the lantern**, the channel's "light" symbol.
- **Hook and end card only.** Lumi appears only in:
  - the hook (the first ~2–3 s): a curious question in the viewer's voice, e.g. "Wait… who is that?"
  - the end card (the call to action).

  That's about 10% of the runtime. **Lumi never narrates the Bible story.**
- **The narrator tells the story.** The adult narrator (Kokoro `af_heart`) tells the story, about 80% of the runtime. Bible figures are the focus.
- **About 1 in 4 videos has no Lumi.** These open straight on a Bible scene with a strong visual hook, for variety and so the channel doesn't look like a repeated template. The no-Lumi days are marked in the calendar (`01-channel-plan.md`).
- **Written for teens and adults** (which also suits families). No toddler-level wording or baby-talk. This keeps the channel from being classified "made for kids", which would turn off comments, notifications and personalised ads. Every upload is marked **"No, it's not made for kids"**.
- **Tone and boundaries.** Lumi is curious and warm, never silly. Lumi is **never in scenes with sacred figures** (Jesus, Mary, angels) and stays in the modern framing only.
- **Signature habit.** On the end card, **Lumi's lantern glows brighter at the moment the hook question is answered** (a warm pulse with a soft bloom swell). Build it in every video that has Lumi.

## How this applies to the existing pipeline
- Lumi's voice for the hook question: Kokoro `af_bella`, pitch 1.1 (`speaker: "lumi"` in `script.json`). The narrator uses `af_heart`.
- On no-Lumi days, the first shot is a Bible scene with motion or light in the first second, plus an on-screen question pill as the hook. The end card shows the logo and the lantern alone, glowing brighter as the CTA starts.

## Supporting cast (modern scenes only)
- **Introduce slowly.** Over the coming weeks, add 3–4 recurring modern characters around Lumi, one at a time and only when a script naturally needs them. Lumi stays the main host.
- **Planned cast and debuts** (also marked in the calendar in `01-channel-plan.md`):

| Character | Who | Personality | Best for | Debut |
|---|---|---|---|---|
| **Nana** | Lumi's grandmother (same family as Lumi, from Africa) | warm, wise, patient, gentle humour | "verse meaning" videos | Day 10, Tue 8 Dec ("nothing shall be impossible") |
| **Kai** | Lumi's best friend, Filipino | curious, a little skeptical, asks "but how do we know?" | "Did you know?" videos | Day 12, Thu 10 Dec ("Bethlehem means house of bread") |
| **Mateo** | Lumi's teen cousin, Brazilian | thoughtful, older-audience questions | older-audience topics | Day 10, Tue 8 Dec ("Results Night", One verse for your moment No. 1; moved up 4 Dec 2026) |
| **Joy** | a friend from Europe or North America | warm, practical | rounds out the cast | January (after the Advent series) |

- **Represent Christians worldwide.** Together the cast covers Africa (Lumi, Nana), Asia (Kai), Latin America (Mateo) and Europe/North America (Joy), so viewers everywhere see someone like themselves. Every character is a real personality, never a stereotype: no accent jokes, no clichés, no costume-style "national dress".
- **One locked design each.** Every character gets one design, built as a reusable builder function in `lib/clay3d.js` (like `buildLumi`) on their debut day and reused unchanged after that. In 2D Reels the matching locked drawings are `drawMateo` / `drawLumi` in `lib/kit2d.js` (same look, same outfit).
- **Modern framing only.** Cast members appear only in the hook and end card, never in Bible scenes. The mascot screen-time limit applies to the whole cast together: **about 10–15% of runtime**.
- Bible figures are always Middle Eastern and historically accurate (sacred-figures rule 7), and kept separate from the modern cast.

## Series: "One verse for your moment" (owner's decision, 4 Dec 2026; a test, judged after 2 weeks)
A modern-life Reel of about 40 s: a big headline hook on one specific moment (`pills` with `place: "headline"`),
2 or 3 short story beats about a named, fictional cast member, the verse pressed into a clay tablet lit by a clay oil
lamp (`verse_card`: exact KJV or WEB text with reference and translation), then "What it means for you" (our
explanation, always labelled, never presented as the verse; point at the verse's own words), then a share line and
follow. Kit kinds: `night_room`, `phone_screen`, `verse_card`, `end_card`.
- **Our own version, not a copy** (owner, 4 Dec 2026): the format idea came from another faith page. Never reuse that
  page's story details, labels or share lines word for word. The hook may follow its proven pattern ("<moment>, and you
  can't sleep? The Bible has one verse for that."; owner OK'd it 4 Dec 2026); write everything after the hook fresh.
- **Drawn in 2D** (owner's decision in chat, 4 Dec 2026, after a side-by-side clay vs 2D test of "Results Night": "2D is
  still better"). This series uses `lib/kit2d.js` (brief `"style": "2d"`): flat illustration with soft light. The 2D
  designs are locked like the clay ones: Mateo = `drawMateo`, Lumi = `drawLumi` in `lib/kit2d.js`, same character,
  colours and outfit as the clay builders. The verse sits on a flat-drawn clay tablet lit by a clay oil lamp.
  Bible-story Reels stay in clay until the owner decides otherwise.
- Clocks and times on screen must match the story beat (night at 1:12, morning at dawn).
- **Exception to the cast rule:** in this series a cast member carries the story for most of the runtime. It has no Bible
  scenes and no sacred figures, so the reason for the "hook and end card only" limit does not apply. Lumi stays on the
  end card only. Mateo debuts here (4 Dec 2026, `buildMateo` in `lib/clay3d.js`, locked design).
- Number the series ("One verse for your moment · No. N"). The description says the character is fictional.
- A verse that starts mid-sentence is shown with a leading "..." and is never capitalised or completed.

## Visual QA (every video)
Before the final render, review stills every ~1.5 s, plus full-resolution crops of every character close-up, and fix anything below. Report each item to the user as **pass** or **fix**.
- **Anatomy and attachment:** arms, hands, heads and necks are connected in every pose (no floating capsules or gaps at the shoulder); no missing hair or scalp showing; no bald patches under coverings.
- **Clothing:** head coverings, veils and scarves sit properly on the head, with no holes, see-through back faces, dark rectangles or mask-like openings, and no limbs poking through robes.
- **Faces:** both eyes visible and aligned, a natural expression, beards and hair blending smoothly, and faces always lit (never muddy or black).
- **Clipping:** no objects intersecting (berries in candles, hands in props, feet in floors).
- **Props that are read** (scrolls, books, letters) face the character reading them. Only props being SHOWN to the viewer face the camera. Close-ups that need to show the writing use an over-the-shoulder angle instead of turning the prop toward the camera.
- **Sacred symbols:** crosses, halos and Bibles never overlap or sprout from heads, are never cut off awkwardly, upside down, or placed on the floor.
- **Text and graphics:** every pill and caption is fully opaque when shown, inside the safe area, never overlapping another graphic or a face, and never cut off at the frame edge. Transitions never reveal the wrong text (e.g. calendar pages).
- **Lighting:** the first frame is bright and clear (no fade-in from black); no blown-out white blobs hiding a figure's shape; no pure-black areas hiding details.
- **Proportions:** babies look like newborns, adults are taller than children, and angels are larger and majestic.

Tooling: `node render.mjs <scene> <secs> --stills 0,1.5,3,... --outdir qa/`, then tile the stills into a contact sheet with ffmpeg and inspect it, plus full-resolution crops of faces.

## Release gate: the independent Reel Reviewer (every video, no exceptions)
No video is uploaded, scheduled or marked "ready to post" until the independent **reel-reviewer** agent (`.claude/agents/reel-reviewer.md`) has given it a **green flag**. The maker's own Visual QA (above) still happens first, but it does **not** count as approval.

1. **Finish and self-QA** the video as usual.
2. **Call the reviewer.** Use the Agent tool with `subagent_type: "reel-reviewer"` and a prompt of just: `Review videos/<folder>`. Don't pass your own QA results or opinions. It must judge from the MP4, `script.json`, the fact-sheet doc and primary sources only.
3. **If it returns 🔴 RED FLAG:** fix every [BLOCKER] exactly as written, re-render, and call the reviewer again with a fresh agent, not a continuation.
   - Up to **3 rounds**. If it is still red after 3, **hold the video** and tell the owner, including the blocker list.
   - Don't argue a blocker away. If you believe a blocker is wrong, hold the video and ask the owner.
4. **If it returns 🟢 GREEN FLAG:** `reviews/<folder>/APPROVED.json` now exists, bound to the MP4's SHA-256.
   - Send the owner the review summary plus `reviews/<folder>/<ts>/sheet_01.png` (owner spot-check; required for the first 3 weeks, optional after that if no problems).
   - [POLISH] items go into a running `reviews/POLISH-BACKLOG.md` for future videos.
5. **Before any upload,** manual or automated, run:
   ```bash
   python3 tools/review_reel.py verify videos/<folder>
   ```
   Upload only if it prints **GREEN**.
   - Any re-render after approval (even a one-line fix) voids the green flag, and the reviewer must run again.
   - Every upload or scheduling script must call `verify` first and abort on a non-zero exit.

### Storage cleanup
Once a video is GREEN-approved **and the owner confirms it is posted**, delete its intermediates and keep only:
- the final MP4 and `thumbnail.jpg`;
- `scene.html`, `script.json`, `timings.json` and `UPLOAD.md`;
- `reviews/<folder>/APPROVED.json` and the final `REVIEW.md`.

Delete:
- `stills*/`, `thumb/`, and contact/check/fix/qa PNGs;
- `voice.wav`, `music.wav`, `mix.wav` and `audio.wav` (they can be regenerated from `script.json` with `tts.py` and `music.py`);
- `reviews/<folder>/<older timestamps>/frames` and `_crops`.

Loose QA PNGs at the top of `videos/` are scratch images and can be deleted at any time.
**Never delete a final MP4 that hasn't been posted.** Only clean up inside the project folder (move to the Trash, or delete inside the project), never outside it.
