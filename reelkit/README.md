# reelkit: fast-cut clay Reels from one file

A Reel is one file, `videos/<id>/reel.json`: the lines, and the shots under each line. Everything else lives here and is shared.
Why the format works: [FORMAT.md](FORMAT.md).

## Make a new Reel

```
python3 reelkit/new.py --list                                             # story flows and Bible stories that fit
python3 reelkit/new.py c02-widows-mite --flow quiet-hero --who mary --set village
python3 reelkit/build.py videos/c02-widows-mite --plan                    # cut list, no voice needed
python3 reelkit/contact.py videos/c02-widows-mite                         # one picture of every shot
python3 reelkit/build.py videos/c02-widows-mite                           # voice, cut list, music, sounds
node render.mjs videos/<id>/scene.html <seconds> videos/<id>/<id>.mp4 videos/<id>/audio.wav
node render.mjs "videos/<id>/scene.html?thumb" 1 --stills 0.5 --outdir videos/<id>   # the cover
```

`build.py` refuses to speak a line that still says TEMPLATE. After that the normal house steps apply: fact sheet, independent
review, green flag, queue.

## Change something once, change it everywhere

| I want to change | Edit |
|---|---|
| The whole look: colours, captions, clay, how choppy it moves, the cover title | `styles/clay-cuts.json` |
| The look for one Reel | copy `styles/winter-paper.json` (it lists only the differences) and set `"style"` in reel.json |
| A character | `cast.json` |
| A camera shot | `shots.json` |
| A place and its light | `engine/sets.js` |
| An object | `engine/props.js` |
| A movement | `engine/motion.js` |
| A sound effect | `sfx/make.py`, then run it |
| A music mood | the mood functions in `mix.py` |
| A storytelling shape | `flows/*.json` |

## What is in the library

- **Flows:** `quiet-hero`, `strange-act`, `impossible-problem`, `lost-and-found`
- **Cameras:** macro, eyes, face, bust, medium, full, wide, high, low, over
- **Places:** workshop, village, road, night, dream, manger, snow, living, kitchen. `"light"` picks a time of day where the place has one: dusk, night, day, morning, gold
- **Cast:** joseph, mary, angel, neighbor1, neighbor2, dad, mum, nana, kid (the last four are modern)
- **Movements:** live, look, face, shock, hammer, sand, inspect, slump, headInHands, sleep, wake, rise, walk, offer, fist, hand, whisper, belly, cradle, lay, hover, knock, scrape, screw, wash, peek, hug, shiver, nod
- **Faces:** neutral, worried, shocked, sad, tender, resolve, asleep, tired, warm, joy, calm
- **Props to hold:** mallet, scraper, screwdriver, sponge, lamp
- **Prop actions (`"fx"`):** malletFall, pegDrive, doorShut, wheelTurn
- **Music moods:** workshop, doubt, wonder, resolve, night, tender, home, lift, final
- **Sounds:** 54, listed with when to use each in `sfx/manifest.json`. `python3 reelkit/sfx/make.py --sheet` makes one demo file with all of them

All sounds and music are synthesized by our own code, so there is nothing to license or credit. The font is Fredoka (OFL).

## One line of a reel.json

```
{"id": "gotup", "say": "He got up.", "caption": "He got up.", "pause_after": 0.1,
 "shots": [{"w": 1, "set": "night", "cam": "full", "on": "joseph", "light": "morning",
            "act": {"joseph": ["rise", {"face": "resolve"}]}, "sfx": ["rise@0.05"]}]}
```

`w` is the shot's share of the line. `|` in a caption splits it into on-screen pieces. `ref` adds a verse reference. Any shot can
override a camera value (`yaw`, `pitch`, `dist`, `shift`, `push`) or the light. `name@0.2` plays a sound 0.2 s after the cut.

Cameras lock onto their subject on the first frame of a shot. If someone leans or walks in, aim at where they end up with `"off": [x, y, z]`.

Checks worth making on every contact sheet: one clear subject per shot, no face under a caption, hands attached, no two shots of
the same size in a row, frame one bright and already moving.

## One-take clay world (no cuts at all)

A second format. A little clay planet turns under one camera; places spring out of the clay as you reach them. First used in
`videos/c02-christmas-one-shot/`. Copy that folder to start a new one.

| File | What it holds |
|---|---|
| `reel.json` with `"format": "one-take"`, `"style": "clay-world"` | words, captions, sounds, music, as usual (no shots) |
| `story.js` | what stands where on the planet, who does what when, and the list of camera keys |
| `engine/world.js` | the planet, sky, light, camera and helpers below. Reuse it, don't copy it |
| `engine/nature.js` | sheep, campfire, temple, laurel wreath, small sky angel |

Times are written by line name, so they follow the voice: `'manger+1.1'`, `'q2.end'`, or `w.cue('great joy')` for a caption.

- `put(thing, degrees, { x, z, ry, s, pop, from, to })`: stand something on the planet; `pop` = when it springs up;
  `tease: 2.4` also shows it for the first 2.4 seconds, so the opening frame can hold the ending.
- `actor('joseph', { th, x, z, ry, acts })`: any cast member and any move from `motion.js`; positions can be functions of time.
- `word('NAZARETH', colour, degrees, { at, out, y, width })`: 3D clay place name, letter by letter (`out` = when it
  leaves; take it away before the camera goes behind it). `clayWord()` for words anywhere.
- `sky`: list of `[time, 'dawn'|'day'|'sunset'|'dusk'|'night'|'glory', seconds]`. Light, stars and windows follow.
- `camera`: keys with `rot` (which part of the world is on top), `yaw`, `pitch`, `dist`, `look`. The path between keys is always smooth.
- `bake(thing)`: melts many parts into a few, so a whole planet of houses renders fast. Use it for everything that does not move.

Check it with `python3 reelkit/strip.py videos/<id> --every 1.5` (whole Reel) or `--t 12,12.3,12.6` (one move, close up).
Watch for: roofs between the camera and the people, buildings standing on the road, and anyone seen only from behind.
