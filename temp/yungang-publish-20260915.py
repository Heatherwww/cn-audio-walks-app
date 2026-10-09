#!/usr/bin/env python3
"""Scoped Yungang asset publication to Heatherwww/cn-audio-walks via GitHub git-data API.

Creates one atomic commit with exactly the 9 allowlisted paths on top of current
refs/heads/main (force=false). Aborts without writing if HEAD moved from the
reviewed base or if any created blob sha differs from the local git hash-object.
Auth: gh CLI keyring (no credential handling here).
"""
import base64
import json
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = "Heatherwww/cn-audio-walks"
EXPECTED_BASE = "132c96c03ac255007890efadb928ba2d3cd94f08"
COMMIT_MESSAGE = "yungang: publish detail JSON + audio 20260914-full-v02 (scoped asset upload)"

ROOT = Path(__file__).resolve().parents[1]
FILES = [
    "miniprogram-data/yungang.json",
    "audio-assets/yungang/20260914-full-v02/intro.mp3",
    "audio-assets/yungang/20260914-full-v02/stop-01.mp3",
    "audio-assets/yungang/20260914-full-v02/stop-02.mp3",
    "audio-assets/yungang/20260914-full-v02/stop-03.mp3",
    "audio-assets/yungang/20260914-full-v02/stop-04-009-013-caves.mp3",
    "audio-assets/yungang/20260914-full-v02/stop-05.mp3",
    "audio-assets/yungang/20260914-full-v02/stop-06-museum.mp3",
    "audio-assets/yungang/20260914-full-v02/manifest.json",
]
EXPECTED_BLOBS = {
    "miniprogram-data/yungang.json": "c4254e747dcb46697345836764ce0e08fa7f06c7",
    "audio-assets/yungang/20260914-full-v02/intro.mp3": "90848088b830888824e33bd990e60ded63eec927",
    "audio-assets/yungang/20260914-full-v02/stop-01.mp3": "5469645311d22185ed7308e0c1d700874227afe4",
    "audio-assets/yungang/20260914-full-v02/stop-02.mp3": "de87b2792efda41b1b0aedca0c1364f5de078c7e",
    "audio-assets/yungang/20260914-full-v02/stop-03.mp3": "3147749d941f3887de2d575112bd0881068ff3b9",
    "audio-assets/yungang/20260914-full-v02/stop-04-009-013-caves.mp3": "5bd40823654b0fd9d08eddab0b6d80204f628732",
    "audio-assets/yungang/20260914-full-v02/stop-05.mp3": "552349f69683deaeb7ece84bc55044437256a243",
    "audio-assets/yungang/20260914-full-v02/stop-06-museum.mp3": "a5ee129dc02df0dff1a3632d325a0eb328cf280d",
    "audio-assets/yungang/20260914-full-v02/manifest.json": "141518e82f1acac040123d554c19980aeb2598ab",
}


def gh(args, payload=None):
    cmd = ["gh", "api"] + args
    input_file = None
    try:
        if payload is not None:
            input_file = tempfile.NamedTemporaryFile(
                mode="w", suffix=".json", delete=False, encoding="utf-8")
            json.dump(payload, input_file)
            input_file.close()
            cmd += ["--input", input_file.name]
        r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode != 0:
            raise RuntimeError(f"gh api {' '.join(args[:2])} failed: {r.stderr.strip()[:400]}")
        return json.loads(r.stdout) if r.stdout.strip() else {}
    finally:
        if input_file is not None:
            Path(input_file.name).unlink(missing_ok=True)


def main():
    ref = gh([f"repos/{REPO}/git/refs/heads/main"])
    head = ref["object"]["sha"]
    if head != EXPECTED_BASE:
        print(json.dumps({"status": "ABORT_HEAD_MOVED", "expected": EXPECTED_BASE, "actual": head}))
        sys.exit(2)
    commit = gh([f"repos/{REPO}/git/commits/{head}"])
    base_tree = commit["tree"]["sha"]

    blob_shas = {}
    for rel in FILES:
        raw = (ROOT / rel).read_bytes()
        blob = gh([f"repos/{REPO}/git/blobs"],
                  {"content": base64.b64encode(raw).decode("ascii"), "encoding": "base64"})
        sha = blob["sha"]
        if sha != EXPECTED_BLOBS[rel]:
            print(json.dumps({"status": "ABORT_BLOB_MISMATCH", "path": rel,
                              "expected": EXPECTED_BLOBS[rel], "actual": sha}))
            sys.exit(3)
        blob_shas[rel] = sha
        print(f"blob ok {rel} {sha} ({len(raw)} bytes)", flush=True)

    tree = gh([f"repos/{REPO}/git/trees"], {
        "base_tree": base_tree,
        "tree": [{"path": rel, "mode": "100644", "type": "blob", "sha": blob_shas[rel]}
                 for rel in FILES],
    })
    tree_sha = tree["sha"]
    print(f"tree ok {tree_sha} (base {base_tree})", flush=True)

    new_commit = gh([f"repos/{REPO}/git/commits"], {
        "message": COMMIT_MESSAGE, "tree": tree_sha, "parents": [head],
    })
    commit_sha = new_commit["sha"]
    print(f"commit ok {commit_sha}", flush=True)

    r = subprocess.run(
        ["gh", "api", "-X", "PATCH", f"repos/{REPO}/git/refs/heads/main",
         "-f", f"sha={commit_sha}", "-F", "force=false"],
        capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        print(json.dumps({"status": "ABORT_REF_UPDATE", "commit": commit_sha,
                          "error": r.stderr.strip()[:400]}))
        sys.exit(4)

    print(json.dumps({"status": "PUBLISHED", "commit": commit_sha, "tree": tree_sha,
                      "base": head, "paths": FILES}))


if __name__ == "__main__":
    main()
