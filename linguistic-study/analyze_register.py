# -*- coding: utf-8 -*-
"""按语域分组的三方对照：AI 导览 vs 人类书面散文 vs 人类口述整理。

复用 analyze.py 的全部指标计算逻辑（import，不复制）。
人类语料分组规则：
  1. 文件头有 `# 语域: 书面散文` / `# 语域: 口述整理` 标注的，以标注为准；
  2. 无标注时回退启发式：`# 作者` 行含 访谈/口述/讲述/整理 的归"口述整理"，其余归"书面散文"。

输出到 linguistic-study/results/：
  register-comparison.csv   指标 x (AI / 人类书面 / 人类口述) 对照表
  register-summary.json     三组完整指标
注：10 字串模板复用仅在 AI vs 人类书面之间对比（口述组字少，n-gram 无意义），
    口述组该列留空。
"""
import csv
import glob
import json
import os
import re

import analyze as A

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AI_DIR = os.path.join(ROOT, "linguistic-study", "ai-corpus")
HUMAN_DIR = os.path.join(ROOT, "linguistic-study", "human-corpus")
OUT = os.path.join(ROOT, "linguistic-study", "results")
os.makedirs(OUT, exist_ok=True)

REGISTER_RE = re.compile(r"^#\s*语域[:：]\s*(\S+)", re.M)
ORAL_HINT = re.compile(r"访谈|口述|讲述|整理")

# 连词密度词表
CONJ = ["因为", "所以", "但是", "然而", "不过", "于是",
        "因此", "而且", "如果", "虽然", "即使", "只是"]

REGISTER_WRITTEN = "书面散文"
REGISTER_ORAL = "口述整理"


def classify(path, text):
    """Return 书面散文 / 口述整理 for a human-corpus file."""
    m = REGISTER_RE.search(text)
    if m:
        reg = m.group(1).strip()
        return REGISTER_ORAL if "口述" in reg else REGISTER_WRITTEN
    author = ""
    for line in text.splitlines():
        if line.startswith("#") and "作者" in line:
            author = line
            break
    if ORAL_HINT.search(author):
        return REGISTER_ORAL
    return REGISTER_WRITTEN


def load_human_by_register():
    """Split human corpus into register groups (meta lines stripped)."""
    groups = {REGISTER_WRITTEN: {}, REGISTER_ORAL: {}}
    for p in sorted(glob.glob(os.path.join(HUMAN_DIR, "*.txt"))):
        name = os.path.basename(p)
        with open(p, encoding="utf-8") as f:
            t = f.read()
        reg = classify(p, t)
        stripped = "\n".join(l for l in t.splitlines() if not l.startswith("#"))
        groups[reg][name] = stripped
    return groups


def conj_stats(text, hn):
    d, tot = {}, 0
    for w in CONJ:
        c = text.count(w)
        d[w] = {"count": c, "per1000": A.per1000(c, hn)}
        tot += c
    d["_合计"] = {"count": tot, "per1000": A.per1000(tot, hn)}
    return d


def run():
    ai_files, ai_text = A.load_corpus(AI_DIR)
    groups = load_human_by_register()

    ai, _ = A.analyze("AI导览", ai_files, ai_text)
    wr, _ = A.analyze("人类书面散文", groups[REGISTER_WRITTEN], "\n".join(groups[REGISTER_WRITTEN].values()))
    oral, _ = A.analyze("人类口述整理", groups[REGISTER_ORAL], "\n".join(groups[REGISTER_ORAL].values()))

    # 附加指标：连词密度
    for r, files in ((ai, ai_files), (wr, groups[REGISTER_WRITTEN]), (oral, groups[REGISTER_ORAL])):
        text = "\n".join(files.values())
        r["连词密度"] = conj_stats(text, r["总字数(汉字)"])

    corpora = [ai, wr, oral]
    with open(os.path.join(OUT, "register-summary.json"), "w", encoding="utf-8") as f:
        json.dump({c["corpus"]: c for c in corpora}, f, ensure_ascii=False, indent=1)

    # comparison csv
    NA = ""  # 口述组不参与模板复用对比
    rows = []

    def row(group, metric, a, w, o, unit=""):
        rows.append((group, metric, a, w, o, unit))

    row("基本", "文件数", ai["文件数"], wr["文件数"], oral["文件数"])
    row("基本", "总字数(汉字)", ai["总字数(汉字)"], wr["总字数(汉字)"], oral["总字数(汉字)"])
    row("基本", "句子数", ai["句子数"], wr["句子数"], oral["句子数"])
    for k in ai["句长"]:
        row("句长", k, ai["句长"][k], wr["句长"][k], oral["句长"][k], "汉字")
    for grp in ["标点密度", "人称", "祈使标记", "口语填充", "存疑模糊", "评价词", "对仗反转", "连词密度"]:
        for k in ai[grp]:
            row(grp, k, ai[grp][k]["per1000"], wr[grp][k]["per1000"], oral[grp][k]["per1000"], "每千汉字")
    for k in ai["四字格"]:
        if k == "方法":
            continue
        unit = "%" if k.endswith("_pct") else ("每千汉字" if k.endswith("每千字") else "")
        row("四字格(成语表)", k, ai["四字格"][k], wr["四字格"][k], oral["四字格"][k], unit)
    row("模板复用", "10字串种类数(>=5次)", ai["模板复用"]["种类数"], wr["模板复用"]["种类数"], NA)
    row("模板复用", "覆盖率%", ai["模板复用"]["覆盖率_pct"], wr["模板复用"]["覆盖率_pct"], NA, "%")
    for k in ai["词汇多样性"]:
        row("词汇多样性", k, ai["词汇多样性"][k], wr["词汇多样性"][k], oral["词汇多样性"][k])

    with open(os.path.join(OUT, "register-comparison.csv"), "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["指标组", "指标", "AI导览", "人类书面散文", "人类口述整理", "单位"])
        w.writerows(rows)

    print("分组:", REGISTER_WRITTEN, len(groups[REGISTER_WRITTEN]), "篇 /",
          REGISTER_ORAL, len(groups[REGISTER_ORAL]), "篇:",
          list(groups[REGISTER_ORAL]))
    print("hanzi AI/书面/口述:", ai["总字数(汉字)"], wr["总字数(汉字)"], oral["总字数(汉字)"])
    print("句长mean AI/书面/口述:", ai["句长"]["mean"], wr["句长"]["mean"], oral["句长"]["mean"])
    print("连词/千字 合计:", ai["连词密度"]["_合计"]["per1000"],
          wr["连词密度"]["_合计"]["per1000"], oral["连词密度"]["_合计"]["per1000"])
    print("done ->", OUT)


if __name__ == "__main__":
    run()
