"""Reel kit: turn a short brief into a ready-to-render Reel folder, using tested scene kinds (lib/kit.js).

Why: hand-writing a 300-line scene.html and checking ~20 stills per Reel is what costs Claude usage. With the kit
a Reel is a short brief; sets, characters, lighting and camera moves are fixed and already passed review.

  python pipeline/kit.py briefs/<id>.json      -> videos/<id>/{script.json, kit.json, scene.html, post.json}

Brief format (briefs/<id>.json):
{
  "id": "04-slug", "title": "Short title", "music": "original",          # music: original | veni | silent
  "beats": [                                                           # one beat = one spoken phrase
    {"id": "hook", "say": "...", "cap": "...", "pause": 0.5,            # id, cap and pause optional
     "lumi": true,                                                     # Lumi's voice (hook / end card only)
     "show": {"kind": "hook_book", ...fields}},                        # starts a new scene at this beat
    ...
  ],
  "cover": {"t": 1.4, "lines": ["IS IT IN", "THE BIBLE?"]},             # thumbnail frame + 2 big lines
  "post": {...}                                                        # copied as-is to post.json
}
Scene kinds and fields ("ref" = a word/phrase spoken in this scene, or a number = beat index in the scene):
  hook_book  tile (the word on the rising tile, short), pills
  tiles      tiles=[{text, at: ref (not for the first tile), plate: gold|cream}] (1 to 3), pills
  prophet    names=[{text, at: ref}] (0 to 5), read_at: ref (optional), pills
  nativity   close_at: ref (optional, cut to the manger close-up), pills
  shepherds  angel_at: ref (required), quote_at: ref (optional), pills
  end_card   sub (line under the logo), wave_at: ref (default "follow"), lumi: false (lantern alone, "no Lumi" days), pills
  temple     the sanctuary (Luke 1): Zacharias at the golden altar of incense; with angel_at the angel (Gabriel)
             appears; quote_at / doubt_at / gabriel_at cut to the angel / to Zacharias / to the angel. pills
  temple_court  the people wait outside the Temple; Zacharias comes out and can only make signs. pills
  home       Zacharias and Elisabeth in their house; joy: true = they turn to each other, warm light. pills
  wedding_night  Matthew 25: ten young women with oil lamps by a wedding house at night (bridegroom never shown);
             refs foolish_at, sleep_at, cry_at, out_at, leave_at, come_at, shut_at, watch_at. pills
  night_room "One verse for your moment" series: Mateo sitting up in bed at night with his phone. shot: wide|close,
             clock (bedside clock text), notes=[[who, text]] (phone lock screen), calm_at: ref (warm dawn light,
             he looks up and smiles; or calm: true for the whole scene), lamp: true (calm comes from a warm
             bedside lamp and the window stays night: for stories that end at night), captionTop. pills
  phone_screen  his phone face-up on the duvet, seen from above: clock, date, notes=[[who, text]] (max 3). pills
  wreath     Advent wreath on a table, candles lit one by one: scale, lit=[{i: 0-3, at: ref|"start"}], shot: wide|close. pills
  verse_card the verse pressed into a clay tablet lit by a clay oil lamp: text (the exact verse, HTML-escaped),
             ref ("1 PETER 5:7 (WEB)"); captions hidden. Keep the verse under about 110 characters.
  pills = [{text, from: ref, to: ref, place: top|bottom}]  (verse labels at the top, hook/CTA at the bottom;
          from defaults to the scene start, to to the scene end; a number "to" means the end of that beat)
Beat 0 must have a show; the hook's pills are on screen from frame 0.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "node_modules/@fontsource/nunito/files/nunito-latin-800-normal.woff")
LUMI_KINDS = {"hook_book", "end_card"}          # format rule: Lumi only in the hook and on the end card
REQUIRED = {"hook_book": ["tile"], "tiles": ["tiles"], "prophet": [], "nativity": [], "shepherds": ["angel_at"], "end_card": ["sub"],
            "temple": [], "temple_court": [], "home": [], "wedding_night": [],
            "wreath": [], "night_room": [], "phone_screen": ["notes"], "verse_card": ["text", "ref"], "bus_stop": [], "small_flat": []}
# visible frame width (world units) where each kind's tiles sit, at the tightest camera position
TILE_ROOM = {"tiles": 1.80, "prophet": 2.58}
TILE_SIZE = {"tiles": [0.3, 0.26, 0.2]}
BANNED = re.compile(r"\b(today|tonight|tomorrow|this week)\b", re.I)


def _font(px):
    from PIL import ImageFont
    return ImageFont.truetype(FONT, px)


def tile_width(text, height):
    """Same maths as buildTile in lib/clay3d.js: height * (text px + 80) / (110 * 1.45) * 0.92."""
    return height * (_font(110).getlength(text) + 80) / (110 * 1.45) * 0.92


def build(brief):
    beats = brief["beats"]
    if not beats or not beats[0].get("show"):
        raise SystemExit("beat 0 must have a 'show' (the hook scene)")
    ids = [b.get("id") or f"b{i}" for i, b in enumerate(beats)]
    lines = []
    for i, (b, bid) in enumerate(zip(beats, ids)):
        ln = {"id": bid, "say": b["say"], "caption": b.get("cap", b["say"])}
        if b.get("lumi"):
            ln.update(speaker="lumi", voice="af_bella", speed=1.0, pitch=1.1)
        if i < len(beats) - 1:
            ln["pause_after"] = b.get("pause", 0.5)
        lines.append(ln)
    script = {"title": brief["title"], "lead": 0.35, "gap": 0.55, "tail": 2.2, "lines": lines}
    starts = [i for i, b in enumerate(beats) if b.get("show")]
    scenes = []
    for k, s in enumerate(starts):
        e = starts[k + 1] if k + 1 < len(starts) else len(beats)
        sh = dict(beats[s]["show"]); kind = sh.pop("kind")
        scenes.append({"kind": kind, "beats": ids[s:e], "f": sh})
    kit = {"id": brief["id"], "title": brief["title"], "cover": brief.get("cover", {}), "scenes": scenes}
    return script, kit


def layout_check(brief, script, kit):
    """Catch layout and rule mistakes before rendering: text too wide, unknown words, Lumi in the wrong scene."""
    probs = []
    caps = {ln["id"]: ln["caption"] for ln in script["lines"]}
    pill_f, sub_f, cover_f = _font(48), _font(40), _font(150)
    for n, sc in enumerate(kit["scenes"]):
        kind, f = sc["kind"], sc["f"]
        if kind not in REQUIRED:
            probs.append(f"scene {n}: unknown kind '{kind}'"); continue
        for req in REQUIRED[kind]:
            if req not in f: probs.append(f"scene {n} ({kind}): missing field '{req}'")
        text = " ".join(caps[b] for b in sc["beats"]).lower()

        def ref_ok(ref, what):
            if ref is None or isinstance(ref, int):
                if isinstance(ref, int) and ref >= len(sc["beats"]): probs.append(f"scene {n} ({kind}): {what} beat {ref} does not exist")
                return
            if str(ref).lower() not in text:
                probs.append(f'scene {n} ({kind}): {what} "{ref}" is not in this scene\'s captions')
        for key in ("close_at", "angel_at", "quote_at", "read_at", "wave_at", "doubt_at", "gabriel_at", "wise_at", "foolish_at", "sleep_at", "cry_at", "out_at", "leave_at", "come_at", "shut_at", "watch_at", "calm_at"):
            if key in f: ref_ok(f[key], key)
        if kind == "end_card" and "wave_at" not in f and "follow" not in text:
            probs.append(f'scene {n} (end_card): no "follow" in the captions; set wave_at')
        for p in f.get("pills", []):
            w = pill_f.getlength(p["text"]) + 86
            if p.get("place") == "headline":  # big hook headline, up to 2 lines of 960px at 92px
                w = 0 if _font(92).getlength(__import__("html").unescape(re.sub(r"<[^>]+>", "", p["text"]))) + 60 <= 1800 else 9999
            if w > 940: probs.append(f'pill too wide ({int(w)}px > 940): "{p["text"]}"')
            ref_ok(p.get("from"), "pill from"); ref_ok(p.get("to"), "pill to")
            if p.get("place", "top") not in ("top", "bottom", "headline"): probs.append(f'pill place must be top, bottom or headline: "{p["text"]}"')
        if kind == "tiles":
            if not 1 <= len(f.get("tiles", [])) <= 3: probs.append(f"scene {n} (tiles): 1 to 3 tiles")
            for i, t in enumerate(f.get("tiles", [])[:3]):
                w = tile_width(t["text"], t.get("size", TILE_SIZE["tiles"][i]))
                if w > 0.92 * TILE_ROOM["tiles"]: probs.append(f'tile too wide ({w:.2f} > {0.92 * TILE_ROOM["tiles"]:.2f}): "{t["text"]}"')
                if i > 0: ref_ok(t.get("at"), "tile at")
        if kind == "prophet":
            if len(f.get("names", [])) > 5: probs.append(f"scene {n} (prophet): at most 5 names")
            for t in f.get("names", []):
                w = tile_width(t["text"], 0.26)
                if w > 0.92 * TILE_ROOM["prophet"]: probs.append(f'name tile too wide ({w:.2f}): "{t["text"]}"')
                ref_ok(t.get("at"), "name at")
        if kind == "hook_book" and tile_width(f.get("tile", ""), 0.075) > 0.6:
            probs.append(f'hook tile text too long (about 20 characters max): "{f.get("tile")}"')
        if kind == "end_card" and sub_f.getlength(f.get("sub", "")) > 900:
            probs.append(f'end card sub too wide: "{f.get("sub")}"')
        for b in sc["beats"]:
            ln = next(x for x in script["lines"] if x["id"] == b)
            if ln.get("speaker") == "lumi" and kind not in LUMI_KINDS:
                probs.append(f'beat "{b}": Lumi speaks only in hook_book and end_card scenes, not {kind}')
    for i, ln in enumerate(script["lines"]):
        for k in ("say", "caption"):
            if "—" in ln[k] or "–" in ln[k]: probs.append(f'beat "{ln["id"]}": em or en dash in {k}')
            if BANNED.search(ln[k]): probs.append(f'beat "{ln["id"]}": says "{BANNED.search(ln[k]).group(0)}" (use a fixed date)')
    for ln in (brief.get("cover", {}).get("lines") or []):
        if cover_f.getlength(ln) + 44 > 940: probs.append(f'cover line too wide: "{ln}"')
    if len(set(x["id"] for x in script["lines"])) != len(script["lines"]): probs.append("beat ids must be unique")
    return probs


STUB = """<!doctype html>
<html><head><meta charset="utf-8"><title>{title}</title>
<link rel="stylesheet" href="/lib/kit.css">
<script type="importmap">{{"imports":{{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}}}</script>
</head><body>
<div id="flash"></div><div id="fade"></div>
<div id="overlay"><div id="logo"><div class="cross"></div><div class="name">Lamp &amp; Clay</div><div class="sub"></div></div></div>
<!-- Built by pipeline/kit.py from briefs/{id}.json. Edit the brief, not this file. -->
<script type="module">{runner}</script>
</body></html>
"""


RUN3D = "import { runKit } from '/lib/kit.js'; await runKit();"
RUN2D = "import { runKit2D } from '/lib/kit2d.js'; await runKit2D();"  # brief "style": "2d" (lib/kit2d.js)
KINDS_2D = {"night_room", "phone_screen", "verse_card", "end_card", "bus_stop", "small_flat"}


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    brief = json.load(open(sys.argv[1]))
    script, kit = build(brief)
    probs = layout_check(brief, script, kit)
    if brief.get("style") == "2d":
        probs += [f"scene {n}: no 2D version of '{sc['kind']}' yet" for n, sc in enumerate(kit["scenes"]) if sc["kind"] not in KINDS_2D]
    out = os.path.join(ROOT, "videos", brief["id"]) if "--out" not in sys.argv else sys.argv[sys.argv.index("--out") + 1]
    os.makedirs(out, exist_ok=True)
    json.dump(script, open(os.path.join(out, "script.json"), "w"), indent=1, ensure_ascii=False)
    json.dump(kit, open(os.path.join(out, "kit.json"), "w"), indent=1, ensure_ascii=False)
    open(os.path.join(out, "scene.html"), "w").write(STUB.format(title=brief["title"].replace("<", ""), id=brief["id"], runner=RUN2D if brief.get("style") == "2d" else RUN3D))
    if "post" in brief:
        json.dump(brief["post"], open(os.path.join(out, "post.json"), "w"), indent=1, ensure_ascii=False)
    print("wrote", os.path.relpath(out, ROOT), "(script.json, kit.json, scene.html" + (", post.json)" if "post" in brief else ")"))
    if probs:
        print("LAYOUT PROBLEMS:\n  " + "\n  ".join(probs)); sys.exit(1)
    print("layout ok")


if __name__ == "__main__":
    main()
