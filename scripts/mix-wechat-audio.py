"""Render one seekable background track per WeChat narration, keeping dry tracks intact."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "temp/qa/wechat-mix"
OUT.mkdir(parents=True, exist_ok=True)
DATA = json.loads((ROOT / "miniprogram/miniprogram/data/routes.js").read_text(encoding="utf8").split("module.exports = ", 1)[1].strip().rstrip(";"))
TRACKS = {c["id"]: c.get("ambientTrack") or 1 for c in DATA["cities"]}
FILTER = "[0:a]volume=0.89[v];[1:a]volume=0.1068[m];[v][m]amix=inputs=2:duration=first:normalize=0"


def duration(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))


def mix(job):
    asset, track = job
    voice = ROOT / asset["src"]
    bed = ROOT / f"audio-assets/ambient/{track}.mp3"
    dest = OUT / "mixed" / voice.relative_to(ROOT / "audio-assets")
    dest.parent.mkdir(exist_ok=True, parents=True)
    digest = hashlib.sha256(voice.read_bytes() + bed.read_bytes() + FILTER.encode()).hexdigest()
    stamp = dest.with_suffix(".sha256")
    if not dest.exists() or not stamp.exists() or stamp.read_text() != digest:
        subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", voice,
                        "-stream_loop", "-1", "-i", bed, "-filter_complex", FILTER,
                        "-vn", "-map_metadata", "-1", "-ac", "1", "-ar", "22050", "-c:a", "libmp3lame",
                        "-b:a", "64k", "-compression_level", "7", dest], check=True, timeout=180)
        stamp.write_text(digest)
    delta = abs(duration(dest) - duration(voice))
    if delta > 0.16:
        raise ValueError((asset["src"], delta))
    return dest.relative_to(OUT).as_posix(), delta


if __name__ == "__main__":
    jobs = [(a, TRACKS[r["cityId"]]) for r in DATA["routes"]
            for a in [r["audio"]["intro"], *r["audio"]["stops"].values()]]
    assert len(set(a["src"] for a, _ in jobs)) == len(jobs)
    with concurrent.futures.ThreadPoolExecutor(5) as pool, (OUT / "verified.jsonl").open("w") as log:
        for i, result in enumerate(pool.map(mix, jobs), 1):
            print(json.dumps(result), file=log, flush=True)
            if i % 40 == 0 or i == len(jobs):
                print(i, len(jobs), flush=True)
