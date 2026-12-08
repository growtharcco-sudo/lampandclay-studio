#!/usr/bin/env python3
"""Cut AI-generated clips (Meta AI, Flow...) into a Lamp & Clay Reel with our narration, captions and music.

usage: python3 tools/clip_reel.py videos/<id>/cut.json

cut.json:
{
 "out": "LampAndClay_X01_Title.mp4",
 "shots": [ {"clip": "clips/1.mp4", "from": 0, "to": 10, "start": 0, "end": 10.2}, ... ],
     # each shot plays clip[from..to] stretched to fill [start..end] of the Reel; shots must be back to back
 "headline": {"text": "Line one|Line two", "until": 3.6},           # big hook text at the top
 "label": {"text": "MARK 4:37-41 · WORLD ENGLISH BIBLE", "from": 4, "to": 31},
 "logo_from": 38.4                                                   # logo card fades in at the end
}
Needs videos/<id>/timings.json (tts.py) and audio.wav (music.py + loudnorm) in the same folder.
"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = "/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf"
W, H = 1080, 1920


def text_png(path, lines, size, y, fill=(255, 255, 255), fill2=None, stroke=10, pill=False):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = ImageFont.truetype(FONT, size)
    for i, line in enumerate(lines):
        bw = d.textbbox((0, 0), line, font=f, stroke_width=stroke)
        tw, th = bw[2] - bw[0], bw[3] - bw[1]
        x, yy = (W - tw) // 2, y + i * int(size * 1.18)
        if pill:
            d.rounded_rectangle((x - 34, yy - 16, x + tw + 34, yy + th + 22), radius=(th + 38) // 2, fill=(255, 248, 235, 235))
            d.text((x, yy), line, font=f, fill=(80, 46, 20))
        else:
            d.text((x, yy), line, font=f, fill=(fill2 if (fill2 and i == 1) else fill),
                   stroke_width=stroke, stroke_fill=(20, 14, 10))
    img.save(path)


def wrap(text, f, maxw):
    words, lines, cur = text.split(), [], ""
    d = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) > maxw and cur:
            lines.append(cur); cur = w
        else:
            cur = t
    lines = lines + ([cur] if cur else [])
    if len(lines) == 2:  # balance two lines so no word sits alone
        ws = text.split()
        best = min(range(1, len(ws)), key=lambda k: abs(d.textlength(" ".join(ws[:k]), font=f) - d.textlength(" ".join(ws[k:]), font=f)))
        lines = [" ".join(ws[:best]), " ".join(ws[best:])]
    return lines


def main():
    cut_path = Path(sys.argv[1]).resolve()
    vdir = cut_path.parent
    cut = json.loads(cut_path.read_text())
    tim = json.loads((vdir / "timings.json").read_text())
    dur = tim["duration"]
    tmp = vdir / "_cut"; tmp.mkdir(exist_ok=True)

    # 1. shots -> one silent 1080x1920 30 fps video
    parts = []
    for i, s in enumerate(cut["shots"]):
        src_len, dst_len = s["to"] - s["from"], s["end"] - s["start"]
        out = tmp / f"shot{i}.mp4"
        vf = (f"trim={s['from']}:{s['to']},setpts=(PTS-STARTPTS)*{dst_len / src_len:.5f},"
              f"scale={W}:{H}:flags=lanczos,fps=30,format=yuv420p")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(vdir / s["clip"]), "-vf", vf, "-an",
                        "-t", f"{dst_len:.3f}", "-c:v", "libx264", "-crf", "16", "-preset", "medium", str(out)], check=True)
        parts.append(out)
    lst = tmp / "list.txt"; lst.write_text("".join(f"file '{p}'\n" for p in parts))
    base = tmp / "base.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(base)], check=True)

    # 2. overlays: captions per chunk, headline, label, logo
    ovs = []  # (png, t0, t1)
    capf = ImageFont.truetype(FONT, 68)
    for seg in tim["segments"]:
        for j, ch in enumerate(seg["chunks"]):
            p = tmp / f"cap_{seg['id']}_{j}.png"
            lines = wrap(ch["text"], capf, 900)
            text_png(p, lines, 68, 1330 - (len(lines) - 1) * 40)
            ovs.append((p, ch["start"], ch["end"]))
    if cut.get("headline"):
        hl = cut["headline"]; p = tmp / "headline.png"
        text_png(p, hl["text"].split("|"), 92, 230, fill2=(255, 205, 80), stroke=12)
        ovs.append((p, 0, hl["until"]))
    labels = cut.get("labels") or ([cut["label"]] if cut.get("label") else [])
    for li, lb in enumerate(labels):  # several entries = the same label hidden over some shots
        p = tmp / f"label{li}.png"
        text_png(p, [lb["text"]], 36, 200, pill=True)
        ovs.append((p, lb["from"], lb["to"]))
    logo_from = cut.get("logo_from")
    if logo_from is not None:
        logo = Image.open(ROOT / "brand/logo-800.png").convert("RGBA").resize((520, 520))
        mask = Image.new("L", (520, 520), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 519, 519), radius=120, fill=255)
        logo.putalpha(mask)
        card = Image.new("RGBA", (W, H), (12, 8, 20, 215)); card.alpha_composite(logo, (280, 520))
        cd = ImageDraw.Draw(card)
        for txt, size, y, col in (("Lamp & Clay", 96, 1110, (255, 236, 200)), ("A Bible story every day", 52, 1240, (255, 255, 255))):
            ft = ImageFont.truetype(FONT, size); tw = cd.textlength(txt, font=ft)
            cd.text(((W - tw) / 2, y), txt, font=ft, fill=col, stroke_width=6, stroke_fill=(20, 14, 10))
        p = tmp / "logo.png"; card.save(p)
        ovs.append((p, logo_from, dur + 1))

    inputs, chain, last = ["-i", str(base)], [], "[0:v]"
    for k, (p, t0, t1) in enumerate(ovs, start=1):
        looped = p.name == "headline.png" and t0 > 0  # logo card cuts in (a fade let its tile pass over faces)
        inputs += (["-loop", "1", "-framerate", "30", "-t", f"{dur + 1:.3f}", "-i", str(p)] if looped else ["-i", str(p)])
        fade = f"[{k}:v]format=rgba,fade=in:st={t0}:d=0.6:alpha=1[o{k}];" if looped else ""
        src = f"[o{k}]" if fade else f"[{k}:v]"
        chain.append(f"{fade}{last}{src}overlay=0:0:enable='between(t,{t0:.3f},{t1:.3f})'[v{k}]")
        last = f"[v{k}]"
    fc = ";".join(chain)
    out = vdir / cut["out"]
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *inputs, "-i", str(vdir / "audio.wav"),
                    "-filter_complex", fc, "-map", last, "-map", f"{len(ovs) + 1}:a",
                    "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-t", f"{dur:.3f}", "-movflags", "+faststart", str(out)], check=True)
    # cover + thumbnail from the hook frame
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(cut.get("cover_t", 1.6)), "-i", str(out), "-frames:v", "1", str(vdir / "thumbnail.jpg")], check=True)
    print(f"done: {out} ({dur:.2f} s, {len(ovs)} overlays)")


if __name__ == "__main__":
    main()
