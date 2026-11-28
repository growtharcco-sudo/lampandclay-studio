#!/usr/bin/env python3
"""Lamp & Clay: independent release-gate tooling for the Reel Reviewer agent.

Usage (run from the project root, with the system python3 that has faster_whisper):
  python3 tools/review_reel.py prepare videos/03-some-video
      -> extracts the evidence into reviews/03-some-video/<timestamp>/ and prints a summary
  python3 tools/review_reel.py crop videos/03-some-video <t> <x> <y> <w> <h>
      -> full-resolution crop of one frame (pixels in the 1080x1920 frame) for close inspection
  python3 tools/review_reel.py approve videos/03-some-video --review reviews/03-some-video/<ts>/REVIEW.md
      -> writes reviews/03-some-video/APPROVED.json bound to the MP4's SHA-256
  python3 tools/review_reel.py verify videos/03-some-video
      -> exit 0 only if APPROVED.json exists AND matches the current MP4 byte for byte

The approval is bound to the exact file. Any re-render changes the hash and voids the green flag.
"""
import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path.cwd()
FRAME_STEP = 1.5
UK_US = {
    "counsellor": "counselor", "saviour": "savior", "colour": "color", "honour": "honor",
    "favour": "favor", "neighbour": "neighbor", "labour": "labor", "behaviour": "behavior",
    "travelled": "traveled", "worshipped": "worshiped", "judgement": "judgment",
}


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def find_mp4(vdir: Path) -> Path:
    mp4s = sorted(vdir.glob("*.mp4"), key=lambda p: p.stat().st_mtime, reverse=True)
    if not mp4s:
        sys.exit(f"No .mp4 found in {vdir}")
    return mp4s[0]


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def probe(mp4: Path) -> dict:
    r = sh(["ffprobe", "-v", "error", "-show_entries",
            "format=duration:stream=codec_type,width,height,r_frame_rate",
            "-of", "json", str(mp4)])
    j = json.loads(r.stdout)
    v = next(s for s in j["streams"] if s["codec_type"] == "video")
    num, den = v["r_frame_rate"].split("/")
    return {
        "duration": float(j["format"]["duration"]),
        "width": v["width"], "height": v["height"],
        "fps": round(int(num) / int(den), 2),
        "has_audio": any(s["codec_type"] == "audio" for s in j["streams"]),
    }


def loudness(mp4: Path) -> dict:
    r = sh(["ffmpeg", "-hide_banner", "-i", str(mp4), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"])
    txt = r.stderr
    i = re.findall(r"^\s+I:\s+(-?[\d.]+) LUFS", txt, re.M)
    p = re.findall(r"^\s+Peak:\s+(-?[\d.]+) dBFS", txt, re.M)
    return {"lufs": float(i[-1]) if i else None, "true_peak_dbfs": float(p[-1]) if p else None}


def extract_frames(mp4: Path, dur: float, out: Path) -> list:
    out.mkdir(parents=True, exist_ok=True)
    times, t = [], 0.0
    while t < dur - 0.05:
        times.append(round(t, 2))
        t += FRAME_STEP
    times.append(round(dur - 0.1, 2))  # always inspect the last frame
    for k, t in enumerate(times):
        sh(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", str(mp4), "-frames:v", "1",
            "-vf", "scale=360:-1", str(out / f"f{k:03d}_{t:05.1f}.png")])
    return times


def contact_sheets(frames_dir: Path, out: Path) -> list:
    files = sorted(frames_dir.glob("f*.png"))
    sheets = []
    per = 12  # 6x2 per sheet keeps each frame large enough to judge faces
    for s in range(0, len(files), per):
        chunk = files[s:s + per]
        lst = out / f"_list{s}.txt"
        lst.write_text("".join(f"file '{f.resolve()}'\n" for f in chunk))
        dst = out / f"sheet_{s // per + 1:02d}.png"
        sh(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
            "-vf", "tile=6x2:color=black:padding=4", "-frames:v", "1", "-update", "1", str(dst)])
        lst.unlink()
        sheets.append(dst)
    return sheets


def transcribe(mp4: Path) -> list:
    os.environ.setdefault("HF_HUB_OFFLINE", "1")
    from faster_whisper import WhisperModel
    m = WhisperModel("medium", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(str(mp4), language="en")
    return [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()} for s in segs]


def norm_words(text: str) -> list:
    text = text.lower().replace("’", "'").replace("…", " ")
    text = re.sub(r"[^a-z0-9' ]+", " ", text)
    words = [w.strip("'") for w in text.split()]
    return [UK_US.get(w, w) for w in words if w]


def script_text(vdir: Path) -> str:
    sj = vdir / "script.json"
    if not sj.exists():
        return ""
    j = json.loads(sj.read_text())
    # captions use digits ("November 29") the way Whisper writes them; fall back to the spoken text
    return " ".join(l.get("caption") or l.get("say", "") for l in j.get("lines", []))


def compare(script: str, heard: str) -> dict:
    a, b = norm_words(script), norm_words(heard)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    diffs = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op != "equal":
            diffs.append({"op": op, "script": " ".join(a[i1:i2]), "heard": " ".join(b[j1:j2])})
    return {"match_ratio": round(sm.ratio(), 4), "differences": diffs}


def cmd_prepare(vdir: Path):
    mp4 = find_mp4(vdir)
    ts = datetime.now().strftime("%Y%m%d-%H%M%S")
    out = ROOT / "reviews" / vdir.name / ts
    frames = out / "frames"
    out.mkdir(parents=True, exist_ok=True)
    info = probe(mp4)
    info.update(loudness(mp4))
    times = extract_frames(mp4, info["duration"], frames)
    sheets = contact_sheets(frames, out)
    segs = transcribe(mp4)
    heard = " ".join(s["text"] for s in segs)
    cmp_ = compare(script_text(vdir), heard)
    report = {
        "video": str(mp4.relative_to(ROOT)), "sha256": sha256(mp4), "prepared_at": ts,
        **info, "frame_times": times, "contact_sheets": [str(s.relative_to(ROOT)) for s in sheets],
        "transcript": segs, "script_vs_audio": cmp_,
        "auto_flags": [],
    }
    if (info["width"], info["height"]) != (1080, 1920):
        report["auto_flags"].append(f"Resolution is {info['width']}x{info['height']}, expected 1080x1920")
    if not info["has_audio"]:
        report["auto_flags"].append("No audio stream")
    if info["lufs"] is not None and not (-16.0 <= info["lufs"] <= -12.0):
        report["auto_flags"].append(f"Loudness {info['lufs']} LUFS is outside -16..-12")
    if info["true_peak_dbfs"] is not None and info["true_peak_dbfs"] > -1.0:
        report["auto_flags"].append(f"True peak {info['true_peak_dbfs']} dBFS is above -1.0")
    if not (15 <= info["duration"] <= 60):
        report["auto_flags"].append(f"Duration {info['duration']:.1f}s is outside 15-60 s")
    if script_text(vdir) and cmp_["differences"]:
        report["auto_flags"].append(f"Audio differs from script in {len(cmp_['differences'])} place(s): listen-check each")
    (out / "evidence.json").write_text(json.dumps(report, indent=2, ensure_ascii=False))
    (out / "transcript.txt").write_text(heard + "\n")
    print(json.dumps({k: report[k] for k in ("video", "sha256", "duration", "width", "height", "fps",
                                             "lufs", "true_peak_dbfs", "contact_sheets", "auto_flags")}, indent=2))
    print("\nSCRIPT vs AUDIO:", json.dumps(cmp_, indent=2, ensure_ascii=False))
    print(f"\nEVIDENCE DIR: {out.relative_to(ROOT)}")


def cmd_crop(vdir: Path, t: str, x: str, y: str, w: str, h: str):
    mp4 = find_mp4(vdir)
    out = ROOT / "reviews" / vdir.name / "_crops"
    out.mkdir(parents=True, exist_ok=True)
    dst = out / f"crop_{float(t):05.1f}_{x}_{y}_{w}x{h}.png"
    sh(["ffmpeg", "-v", "error", "-y", "-ss", t, "-i", str(mp4), "-frames:v", "1",
        "-vf", f"crop={w}:{h}:{x}:{y}", str(dst)])
    print(dst.relative_to(ROOT))


def cmd_approve(vdir: Path, review: Path):
    if not review.is_absolute():
        review = ROOT / review
    if not review.exists():
        sys.exit(f"Review file not found: {review}")
    text = review.read_text()
    if not re.search(r"^VERDICT:\s*APPROVED\s*$", text, re.M):
        sys.exit("REVIEW.md does not contain the line 'VERDICT: APPROVED'. Not approving.")
    if re.search(r"^\s*-\s*\[BLOCKER\]", text, re.M):
        sys.exit("REVIEW.md still lists a [BLOCKER]. Not approving.")
    mp4 = find_mp4(vdir)
    rec = {
        "video": str(mp4.relative_to(ROOT)), "sha256": sha256(mp4),
        "approved_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "review": str(review.relative_to(ROOT)), "reviewer": "reel-reviewer",
    }
    dst = ROOT / "reviews" / vdir.name / "APPROVED.json"
    dst.write_text(json.dumps(rec, indent=2))
    print(f"GREEN FLAG written: {dst.relative_to(ROOT)}  sha256={rec['sha256'][:16]}…")


def cmd_verify(vdir: Path):
    ap = ROOT / "reviews" / vdir.name / "APPROVED.json"
    if not ap.exists():
        print(f"RED: no approval for {vdir.name}. Do not upload.")
        sys.exit(1)
    rec = json.loads(ap.read_text())
    mp4 = find_mp4(vdir)
    if rec.get("sha256") != sha256(mp4):
        print(f"RED: {mp4.name} changed after approval (re-rendered?). Review again before upload.")
        sys.exit(1)
    print(f"GREEN: {mp4.name} approved {rec['approved_at']} ({rec['review']})")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cmd, vdir = sys.argv[1], Path(sys.argv[2])
    if not vdir.is_absolute():
        vdir = ROOT / vdir
    if not vdir.is_dir():
        sys.exit(f"Not a folder: {vdir}")
    if cmd == "prepare":
        cmd_prepare(vdir)
    elif cmd == "crop" and len(sys.argv) == 8:
        cmd_crop(vdir, *sys.argv[3:8])
    elif cmd == "approve" and "--review" in sys.argv:
        cmd_approve(vdir, Path(sys.argv[sys.argv.index("--review") + 1]))
    elif cmd == "verify":
        cmd_verify(vdir)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
