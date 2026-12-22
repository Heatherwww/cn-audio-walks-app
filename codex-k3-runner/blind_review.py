"""Run the same self-contained assignment in two isolated handoff copies."""
from concurrent.futures import ThreadPoolExecutor
import json
import secrets
import subprocess
import sys
import time

from model_policy import FLASH, PRO


def compare(root, phase):
    prompt = root / (phase + "-prompt.txt")
    if not prompt.is_file():
        raise SystemExit("Missing trial prompt")
    if (root / (phase + "-retry-state.json")).exists():
        raise SystemExit("Use a fresh phase to compare models")
    out = root.parent / "temp" / "qa" / "blind" / phase
    out.mkdir(parents=True, exist_ok=False)
    models = [FLASH, PRO]
    secrets.SystemRandom().shuffle(models)
    docs = {p.name: p.read_bytes() for p in (root / "collaboration").glob("*.md")}
    original = docs["KIMI-FEEDBACK.md"].decode("utf-8-sig").rstrip()

    def run(label, model):
        workspace = out / label
        folder = workspace / "codex-k3-runner" / "collaboration"
        folder.mkdir(parents=True)
        for name, content in docs.items():
            (folder / name).write_bytes(content)
        start = time.monotonic()
        with (out / (label + ".log")).open("wb") as log:
            proc = subprocess.run([sys.executable, "-X", "utf8", str(root / "run-k3.py"),
                                   phase + "-" + label, "--model", model, "--trial-dir", str(workspace)],
                                  cwd=root, stdout=log, stderr=subprocess.STDOUT)
        reply = (folder / "KIMI-FEEDBACK.md").read_text(encoding="utf-8-sig")
        answer = reply[len(original):].strip()
        ok = proc.returncode == 0 and reply.startswith(original) and bool(answer)
        if ok:
            (out / (label + ".md")).write_text(answer + "\n", encoding="utf-8")
        return {"model": model, "seconds": round(time.monotonic()-start, 1), "ok": ok}

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = dict(zip("AB", pool.map(run, "AB", models)))
    (out / "key.json").write_text(json.dumps(results), encoding="utf-8")
    if not all(row["ok"] for row in results.values()):
        raise SystemExit(f"Incomplete comparison. Inspect logs in {out}")
    print(f"Score A.md and B.md in {out} before opening key.json. No production files changed.")
    return 0
