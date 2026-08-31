# -*- coding: utf-8 -*-
"""Task 1: build AI corpus by stripping timestamps from audio-assets transcripts.

Each route directory (audio-assets/<route>/) becomes one file:
linguistic-study/ai-corpus/<route>.txt  (intro.txt first, then stop-XX.txt in order)
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # cn rivers/
SRC = os.path.join(ROOT, "audio-assets")
DST = os.path.join(ROOT, "linguistic-study", "ai-corpus")

TS = re.compile(r"^\d{1,3}:\d{2}\s+")


def clean_file(path):
    """Strip leading timestamps; join continuation lines into their paragraph."""
    with open(path, encoding="utf-8") as f:
        raw_lines = f.read().splitlines()
    paras = []
    for line in raw_lines:
        line = line.strip()
        if not line:
            continue
        line = TS.sub("", line).strip()
        if not line:
            continue
        if TS.match(line):  # safety, shouldn't happen
            continue
        paras.append(line)
    return paras


def sort_key(fname):
    if fname == "intro.txt":
        return (0, 0)
    m = re.match(r"stop-(\d+)\.txt$", fname)
    return (1, int(m.group(1)) if m else 999)


def main():
    os.makedirs(DST, exist_ok=True)
    routes = sorted(d for d in os.listdir(SRC) if os.path.isdir(os.path.join(SRC, d)))
    n_files = 0
    total_chars = 0
    for route in routes:
        rdir = os.path.join(SRC, route)
        txts = sorted((f for f in os.listdir(rdir) if f.endswith(".txt")), key=sort_key)
        if not txts:
            continue
        parts = []
        for t in txts:
            paras = clean_file(os.path.join(rdir, t))
            if paras:
                parts.append("\n\n".join(paras))
        out = "\n\n".join(parts)
        with open(os.path.join(DST, route + ".txt"), "w", encoding="utf-8") as f:
            f.write(out + "\n")
        n_files += 1
        total_chars += len(out)
    print(f"routes written: {n_files}, total chars: {total_chars}")


if __name__ == "__main__":
    sys.exit(main())
