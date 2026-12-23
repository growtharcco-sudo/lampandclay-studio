# The fast-cut clay format, taken apart

Two public Reels by @clayrified_ were measured frame by frame on 20 Dec 2026. We copy the craft (pace, shot grammar, story
shape), never their story, words, characters, sounds or pictures. Views are what Instagram showed that day.

| | Reference A (the link) | Reference B ("Make this line shorter") |
|---|---|---|
| Views | 44.5 million | 12.7 million |
| Length | 77.8 s | 67.4 s |
| Shots | 108 | 39 |
| Typical shot | 0.75 s (0.08 to 1.96) | 1.83 s (up to 3.04) |
| Story / modern part | about 2/3 and 1/3 | about 2/3 and 1/3 |

## What makes it work

1. **It opens in the middle of an action.** No title, no greeting. Present tense. The first line raises a question.
2. **Every cut is a hard cut.** No wipes, zooms or fades. The sense of motion comes from the cut, the change of shot size and the pose.
3. **Pace follows tension.** About 1 s a shot to set up, 0.2 to 0.4 s bursts at the peaks, 1 to 1.7 s when the answer lands.
4. **A caption line lives across 2 or 3 cuts**, so the eye has something steady while the picture changes.
5. **Shot order:** macro (hands, feet, a prop), then eyes or face, then two people, then wide or high. Two shots of the same size rarely touch.
6. **One prop keeps coming back**, first in the story and then in the modern part.
7. **Stop motion:** about a third of frames are held. Poses snap with a little overshoot, then live in small ways: blinks, eye darts, brows.
8. **Look:** big white eyes with lids, big noses, tool marks in the clay, strong colour pairs, shallow focus. Colours change with each act.
9. **Voice is nearly continuous** and far louder than the bed. A small sound sits on most cuts.
10. **Modern turn at two thirds,** then three everyday examples, then a single one-line instruction.
11. **The ending is a wordless joke:** a clay finger taps the profile badge. No logo card.
12. **Covers:** 2 to 6 giant clay words, often a question, over one wide-eyed face and the key prop.

How sure we are: cuts, lengths, loudness and timing were measured. The kinds of sound effect were worked out from the picture and
the sound spectrum, not by listening, so treat point 9's details as a good guess.

## Transitions

| Name | How to write it | When |
|---|---|---|
| Hard cut on the action | default; cuts land 0.04 s before the line | almost always |
| Punch | `"punch": true` | a shocked face |
| Flash | `"enter": "flash"` | light arrives, a dream begins |
| Dark | `"enter": "dark"` | night, sleep, waking |
| Match cut | same `cam`, `yaw`, `dist` in two shots, different `set` | story to modern life |
| Face burst | 3 shots of `eyes`, `"w"` equal, under 0.5 s each | the refrain |
| Slow push | `"push": 0.08` on a long shot | a verse, a birth, a hug |

## Our own rules on top

- Bible people never share a frame with modern people. Nobody sacred is the butt of a joke, so the gags stay in the modern part.
- Verses are word for word with the reference on screen. Outside the quote, say only what the text says.
- The wordless ending lights our oil lamp.
- The modern part is about 25 to 33% here. `00-format-rules.md` asks for less, so this format needs the owner's yes.
