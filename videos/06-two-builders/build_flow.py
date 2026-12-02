"""Lamp & Clay: The Two Builders. Flow clips cut to the af_heart narration, with hook pill, captions, lantern end card."""
import json, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, TMP, VO = (os.path.join(HERE, d) for d in ("src", "tmp", "voice"))
os.makedirs(TMP, exist_ok=True)
W, H = 1080, 1920
FONT = "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"
LOGO = "/Users/samritbhasin/Desktop/Bible in Clay/brand/logo-800.png"
OUT = os.path.join(HERE, "lamp_and_clay_two_builders.mp4")

tim = json.load(open(os.path.join(VO, "timings.json")))
seg = {s["id"]: s for s in tim["segments"]}
TOTAL = tim["duration"]

# clip -> (start on timeline, end on timeline); boundaries sit in the pauses between lines
cuts = [0.0,
        (seg["intro"]["end"] + seg["wise"]["start"]) / 2,
        (seg["wise"]["end"] + seg["fool"]["start"]) / 2,
        (seg["fool"]["end"] + seg["storm"]["start"]) / 2,
        (seg["storm"]["end"] + seg["fellnot"]["start"]) / 2,
        (seg["fell"]["end"] + seg["quote"]["start"]) / 2,
        (seg["quote"]["end"] + seg["modern"]["start"]) / 2,
        (seg["modern"]["end"] + seg["lesson"]["start"]) / 2,
        TOTAL]
END_CARD = seg["end"]["start"] - 0.2


def run(cmd):
    subprocess.run(cmd, check=True)


def text_png(path, text, size, y, pill=False, maxw=840):  # text stays between x 120 and x 960 (clear of the app buttons)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype(FONT, size)
    # wrap
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=font) > maxw and cur:
            lines.append(cur)
            cur = w
        else:
            cur = t
    lines.append(cur)
    lh = int(size * 1.18)
    if pill:
        tw = max(d.textlength(l, font=font) for l in lines)
        bh = lh * len(lines) + 44
        x0, y0 = (W - tw) / 2 - 44, y - 22
        d.rounded_rectangle([x0, y0, x0 + tw + 88, y0 + bh], radius=bh / 2 if len(lines) == 1 else 40,
                            fill=(255, 196, 70, 255))
        for k, l in enumerate(lines):
            lw = d.textlength(l, font=font)
            d.text(((W - lw) / 2, y + k * lh), l, font=font, fill=(52, 28, 14, 255))
    else:
        for k, l in enumerate(lines):
            lw = d.textlength(l, font=font)
            d.text(((W - lw) / 2, y + k * lh), l, font=font, fill=(255, 255, 255, 255),
                   stroke_width=7, stroke_fill=(40, 22, 12, 255))
    im.save(path)


def end_card(path_base, path_glow):
    """Round lantern logo + channel name; a separate warm glow layer that pulses brighter on the CTA."""
    base = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    logo = Image.open(LOGO).convert("RGB").resize((420, 420), Image.LANCZOS)
    mask = Image.new("L", (420, 420), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, 419, 419], fill=255)
    cx, cy = W // 2, 560
    ring = Image.new("RGBA", (452, 452), (0, 0, 0, 0))
    ImageDraw.Draw(ring).ellipse([0, 0, 451, 451], fill=(255, 214, 130, 255))
    base.alpha_composite(ring, (cx - 226, cy - 226))
    base.paste(logo, (cx - 210, cy - 210), mask)
    d = ImageDraw.Draw(base)
    for txt, size, yy in (("Lamp & Clay", 92, cy + 260), ("Bible stories, told in clay", 46, cy + 370)):
        f = ImageFont.truetype(FONT, size)
        tw = d.textlength(txt, font=f)
        d.text(((W - tw) / 2, yy), txt, font=f, fill=(255, 248, 230, 255), stroke_width=6,
               stroke_fill=(45, 22, 40, 255))
    base.save(path_base)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt((xx - cx) ** 2 + (yy - (cy + 40)) ** 2)
    a = np.exp(-(r / 300.0) ** 2) * 0.85
    glow = np.dstack([np.full_like(a, 255), np.full_like(a, 205), np.full_like(a, 110), a * 255]).astype(np.uint8)
    Image.fromarray(glow, "RGBA").save(path_glow)


def main():
    # captions from tts chunks (all narrator lines)
    caps = []
    for s in tim["segments"]:
        for c in s["chunks"]:
            caps.append((c["start"], c["end"], c["text"]))
    # extend each caption to the next one's start if the gap is small, so text doesn't flicker
    caps2 = []
    for k, (a, b, t) in enumerate(caps):
        nxt = caps[k + 1][0] if k + 1 < len(caps) else b + 0.3
        caps2.append((a, nxt if nxt - b < 0.45 else b + 0.15, t))
    cap_y = 1330
    pill = os.path.join(TMP, "pill.png")
    text_png(pill, "Which house is still standing?", 60, 250, pill=True, maxw=760)
    eb, eg = os.path.join(TMP, "end_base.png"), os.path.join(TMP, "end_glow.png")
    end_card(eb, eg)
    PILL = Image.open(pill)
    # the "fell not" shot is a crop that cuts off Flow's AI watermark: draw the same AI pill in the same place
    AIB = Image.new("RGBA", (W, H), (0, 0, 0, 0)); da = ImageDraw.Draw(AIB)
    da.rounded_rectangle([968, 1836, 1031, 1879], radius=21, fill=(240, 240, 240, 150))
    fa = ImageFont.truetype(FONT, 26); tw = da.textlength("AI", font=fa)
    da.text((999.5 - tw / 2, 1842), "AI", font=fa, fill=(70, 70, 70, 235))
    # channel logo over Flow's sparkle mark (owner's decision, 2 Dec 2026); an "AI" label stays on screen throughout
    BUG = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bl = Image.open(LOGO).convert("RGB").resize((96, 96), Image.LANCZOS)
    bm = Image.new("L", (96, 96), 0); ImageDraw.Draw(bm).ellipse([0, 0, 95, 95], fill=255)
    ImageDraw.Draw(BUG).ellipse([848, 1688, 952, 1792], fill=(255, 214, 130, 255))
    BUG.paste(bl, (852, 1692), bm)
    crop_a, crop_b = cuts[4], (seg["fellnot"]["end"] + seg["fell"]["start"]) / 2
    EB, EG = Image.open(eb), Image.open(eg)
    cap_imgs = []
    for k, (a, b, t) in enumerate(caps2):
        p = os.path.join(TMP, f"cap{k:02d}.png")
        text_png(p, t, 66, cap_y)
        cap_imgs.append(Image.open(p))
    pill_end = seg["hook"]["end"] + 0.4
    cta = seg["end"]["start"]

    def glow_level(t):
        if t < END_CARD:
            return 0.0
        base = 0.4 * min(1.0, (t - END_CARD) / 0.4)
        pulse = 0.9 * np.exp(-((t - (cta + 0.35)) / 0.6) ** 2)
        after = 0.25 if t > cta + 0.35 else 0.0
        return float(min(1.0, base + pulse + after))

    def frame_at(t):
        im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        g = glow_level(t)
        if g > 0:
            gl = EG.copy()
            gl.putalpha(gl.getchannel("A").point(lambda v: int(v * g)))
            im.alpha_composite(gl)
            fade = min(1.0, (t - END_CARD) / 0.4)
            e = EB.copy()
            e.putalpha(e.getchannel("A").point(lambda v: int(v * fade)))
            im.alpha_composite(e)
        im.alpha_composite(BUG)
        if t < pill_end:
            im.alpha_composite(PILL)
        im.alpha_composite(AIB)  # our own AI label on every shot (some Flow clips have none, the crop shot loses it)
        for (a, b, _), ci in zip(caps2, cap_imgs):
            if a <= t < b:
                im.alpha_composite(ci)
        return im

    # sample the overlay at 15 fps; consecutive identical states collapse into one image with a duration
    step = 1 / 15
    times = np.arange(0, TOTAL, step)
    keys, imgs, durs = [], [], []
    def key(t):
        cap = next((k for k, (a, b, _) in enumerate(caps2) if a <= t < b), -1)
        return (cap, t < pill_end, round(glow_level(t), 2), round(min(1.0, max(0.0, (t - END_CARD) / 0.4)), 2))
    for t in times:
        k = key(t)
        if keys and keys[-1] == k:
            durs[-1] += step
        else:
            keys.append(k); durs.append(step); imgs.append(t)
    lst = os.path.join(TMP, "overlay.txt")
    with open(lst, "w") as fo:
        for i, (t, d) in enumerate(zip(imgs, durs)):
            p = os.path.join(TMP, f"ov_{i:04d}.png")
            frame_at(t).save(p)
            fo.write(f"file '{p}'\nduration {d:.4f}\n")
        fo.write(f"file '{p}'\n")
    print("overlay states:", len(imgs))
    split_fell = (seg["fellnot"]["end"] + seg["fell"]["start"]) / 2
    c6len = cuts[6] - cuts[5]
    c4_fall = seg["fell"]["start"] - 0.3  # clip 4's collapse (source 4.6-6.0 s) starts as "fell" is spoken
    # (clip number, source start, source end, timeline length)
    pieces = [
        (1, 0.0, 8.04, cuts[1] - cuts[0]),
        (2, 0.0, 3.2, 3.2),                         # digging (he lets go of the pickaxe after 3.2 s in the source)
        (2, 0.4, 2.6, cuts[2] - cuts[1] - 3.2),     # a second swing; hands stay on the handle
        (3, 0.0, 8.04, cuts[3] - cuts[2]),
        (4, 0.0, 1.9, 1.9),                         # storm on both houses, both still standing
        (1, 3.0, 8.04, cuts[4] - cuts[3] - 1.9),    # the night storm and lightning (both standing)
        (4, 0.0, 1.9, split_fell - cuts[4], "crop=430:765:10:180"),  # "fell not": closer on the stone house only
        (4, 2.5, 6.1, cuts[5] - split_fell),         # "fell": the sand house cracks and collapses
        (6, 0.0, 2.3, 2.3),                         # wide doorway shot
        (6, 3.0, 8.04, c6len - 2.3),                # hard cut past the dissolve to the close-up
        (7, 0.0, 8.04, cuts[7] - cuts[6]),
        (8, 0.0, 8.04, cuts[8] - cuts[7]),
    ]
    inputs = []
    for c, *_ in pieces:  # pieces may carry a 5th item: an ffmpeg crop applied before scaling
        inputs += ["-i", os.path.join(SRC, f"c{c}.mp4")]
    NP = len(pieces)
    inputs += ["-i", os.path.join(VO, "mix.wav")]
    inputs += ["-f", "concat", "-safe", "0", "-i", lst]
    f = []
    for i, (c, s0, s1, need, *extra) in enumerate(pieces):
        crop = (extra[0] + ',') if extra else ''
        srclen = s1 - s0
        rate = min(1.0, srclen / need)
        pad = max(0.0, need - srclen / rate) + 0.1
        f.append(f"[{i}:v]trim={s0}:{s1},setpts=(PTS-STARTPTS)/{rate:.4f},fps=30,{crop}scale={W}:{H}:flags=lanczos,setsar=1,"
                 f"tpad=stop_mode=clone:stop_duration={pad:.2f},trim=0:{need:.3f},setpts=PTS-STARTPTS[v{i}]")
        f.append(f"[{i}:a]atrim={s0}:{s1},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,"
                 f"atempo={max(rate, 0.5):.4f},apad,atrim=0:{need:.3f},asetpts=PTS-STARTPTS,volume=0.32[s{i}]")
    f.append("".join(f"[v{i}]" for i in range(NP)) + f"concat=n={NP}:v=1:a=0[vcat]")
    f.append("".join(f"[s{i}]" for i in range(NP)) + f"concat=n={NP}:v=0:a=1[sfx]")
    f.append(f"[vcat]colorchannelmixer=rr=0.55:gg=0.5:bb=0.6:enable='gte(t,{END_CARD:.2f})'[vdim]")
    f.append(f"[{NP + 1}:v]fps=30,format=rgba,setpts=PTS-STARTPTS[ov]")
    f.append("[vdim][ov]overlay=0:0:format=auto:eof_action=pass,format=yuv420p[vout]")
    f.append(f"[{NP}:a]aresample=48000,aformat=channel_layouts=stereo[mix]")
    f.append("[mix][sfx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.8:level=0,volume=0.94[aout]")  # about -2.5 dB peak headroom
    run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(f),
         "-map", "[vout]", "-map", "[aout]", "-t", f"{TOTAL:.3f}", "-r", "30",
         "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", OUT])
    print("cuts", [round(c, 2) for c in cuts], "end card", round(END_CARD, 2), "->", OUT)


if __name__ == "__main__":
    main()
