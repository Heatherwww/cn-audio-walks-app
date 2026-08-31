# -*- coding: utf-8 -*-
"""三方基线对比：受约束AI(ai-corpus) / 通用AI基线(ai-baseline-corpus) / 人类(human-corpus)。

统一指标 -> results/baseline-comparison.csv
排比分句示例 -> results/baseline-parallel-examples.txt（供人工抽查检测质量）

口径与 analyze.py 保持一致：字数只计汉字；句子按 。！？；!?; 切分；
密度一律换算为每千汉字；human-corpus 剔除以 # 开头的元信息行。

排比检测为启发式（见 parallel_stats 注释），结果为近似值。
"""
import csv
import os
import re
import statistics

from analyze import load_corpus, hanzi_only, sentences_of, per1000, pct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LS = os.path.join(ROOT, "linguistic-study")
DIRS = {
    "受约束AI": os.path.join(LS, "ai-corpus"),
    "通用AI": os.path.join(LS, "ai-baseline-corpus"),
    "人类": os.path.join(LS, "human-corpus"),
}
OUT = os.path.join(LS, "results")

# 分句：比句子更细一档，逗号/顿号/冒号/破折/省略号/换行都切开，用于排比检测
CLAUSE_SPLIT = re.compile(r"[，,、。！？；：!?;:…—\-\n\r]+")

# 不仅…更/而且：同一句（。！？；内）先"不仅"后"更/而且"
BUJIN_RE = re.compile(r"不仅[^。！？；!?;]{0,40}?(?:更|而且)")
# 是…也是…：同一句内"是X，也是Y"（含"既是…也是…"）
SHI_YESHI_RE = re.compile(r"(?:既)?是[^。！？；!?;]{0,20}?也是")

HEDGE = {"据说": "据说", "可能": "可能", "约": "约"}  # "约"为朴素计数，与 analyze.py 一致
EVAL = ["值得", "最", "真正"]

# 比喻标记：只取无歧义标记；"像/如"因"造像/如果"等同形干扰不计入密度，类型学部分人工筛样
SIMILE = ["仿佛", "宛如", "犹如", "如同", "好似", "好像", "像是", "恰似"]
SIMILE_LIKE_RE = re.compile(r"像[^。，！？；]{1,12}?(?:一样|一般|似的)")
# 拟人态度动词（主体需为建筑/山/水，密度为朴素计数，例句人工核对主体）
PERSONIFY = ["低头", "诉说", "见证", "守护", "沉睡", "等待"]


def clauses_of(text):
    out = []
    for c in CLAUSE_SPLIT.split(text):
        h = hanzi_only(c)
        if len(h) >= 2:
            out.append(h)
    return out


def _similar(a, b):
    """两个分句判为同句式：长度差<=1且最短>=4字；或共享2字前缀/后缀（最短>=3字）。"""
    la, lb = len(a), len(b)
    if min(la, lb) >= 4 and abs(la - lb) <= 1:
        return True
    if min(la, lb) >= 3 and (a[:2] == b[:2] or a[-2:] == b[-2:]):
        return True
    return False


def parallel_stats(text, max_examples=15):
    """滑动找极大相似分句链，链长>=3判为排比。返回(排比分句数, 总分句数, 示例链)。"""
    cl = clauses_of(text)
    n = len(cl)
    flag = [False] * n
    runs = []
    i = 0
    while i < n - 2:
        j = i
        while j + 1 < n and _similar(cl[j], cl[j + 1]):
            j += 1
        if j - i + 1 >= 3:
            for k in range(i, j + 1):
                flag[k] = True
            runs.append(cl[i:j + 1])
        i = j + 1
    return sum(flag), n, runs[:max_examples]


def analyze_corpus(name, d, strip_meta=False):
    files, text = load_corpus(d, strip_meta=strip_meta)
    han = hanzi_only(text)
    hn = len(han)
    sents = sentences_of(text)
    slens = sorted(len(hanzi_only(s)) for s in sents)
    m = {"文件数": len(files), "总字数": hn, "句子数": len(sents)}

    m["句长mean"] = round(statistics.mean(slens), 2)
    m["句长std"] = round(statistics.pstdev(slens), 2)
    m["句长p50"] = pct(slens, 0.50)
    m["句长p90"] = pct(slens, 0.90)

    m["问号"] = per1000(text.count("？") + text.count("?"), hn)
    m["感叹号"] = per1000(text.count("！") + text.count("!"), hn)
    m["破折号"] = per1000(text.count("——"), hn)
    m["冒号"] = per1000(text.count("：") + text.count(":"), hn)

    m["不仅…更/而且"] = per1000(len(BUJIN_RE.findall(text)), hn)
    m["是…也是…"] = per1000(len(SHI_YESHI_RE.findall(text)), hn)

    pflag, pcl, pruns = parallel_stats(text)
    m["排比分句占比%"] = round(100.0 * pflag / pcl, 2) if pcl else 0
    m["_排比示例"] = pruns

    m["你(含您)"] = per1000(text.count("你") + text.count("您"), hn)
    m["我"] = per1000(text.count("我"), hn)

    for w in EVAL:
        m["评价_" + w] = per1000(text.count(w), hn)
    m["值得/最/真正_合计"] = per1000(sum(text.count(w) for w in EVAL), hn)

    for w in HEDGE:
        m["存疑_" + w] = per1000(text.count(w), hn)
    m["存疑_合计"] = per1000(sum(text.count(w) for w in HEDGE), hn)

    sim_n = sum(text.count(w) for w in SIMILE) + len(SIMILE_LIKE_RE.findall(text))
    m["比喻标记_合计"] = per1000(sim_n, hn)
    for w in PERSONIFY:
        m["拟人_" + w] = per1000(text.count(w), hn)
    m["拟人动词_合计"] = per1000(sum(text.count(w) for w in PERSONIFY), hn)
    return m


def main():
    corpora = {
        "受约束AI": analyze_corpus("受约束AI", DIRS["受约束AI"]),
        "通用AI": analyze_corpus("通用AI", DIRS["通用AI"]),
        "人类": analyze_corpus("人类", DIRS["人类"], strip_meta=True),
    }

    rows = [
        ("语料规模", "文件数", "个"), ("语料规模", "总字数", "汉字"), ("语料规模", "句子数", "句"),
        ("句长", "句长mean", "汉字"), ("句长", "句长std", "汉字"),
        ("句长", "句长p50", "汉字"), ("句长", "句长p90", "汉字"),
        ("标点密度", "问号", "每千汉字"), ("标点密度", "感叹号", "每千汉字"),
        ("标点密度", "破折号", "每千汉字"), ("标点密度", "冒号", "每千汉字"),
        ("对举句式", "不仅…更/而且", "每千汉字"), ("对举句式", "是…也是…", "每千汉字"),
        ("排比", "排比分句占比%", "%"),
        ("人称", "你(含您)", "每千汉字"), ("人称", "我", "每千汉字"),
        ("评价词", "评价_值得", "每千汉字"), ("评价词", "评价_最", "每千汉字"),
        ("评价词", "评价_真正", "每千汉字"), ("评价词", "值得/最/真正_合计", "每千汉字"),
        ("存疑词", "存疑_据说", "每千汉字"), ("存疑词", "存疑_可能", "每千汉字"),
        ("存疑词", "存疑_约", "每千汉字"), ("存疑词", "存疑_合计", "每千汉字"),
        ("修辞标记", "比喻标记_合计", "每千汉字"), ("修辞标记", "拟人动词_合计", "每千汉字"),
        ("修辞标记", "拟人_低头", "每千汉字"), ("修辞标记", "拟人_诉说", "每千汉字"),
        ("修辞标记", "拟人_见证", "每千汉字"), ("修辞标记", "拟人_守护", "每千汉字"),
        ("修辞标记", "拟人_沉睡", "每千汉字"), ("修辞标记", "拟人_等待", "每千汉字"),
    ]

    with open(os.path.join(OUT, "baseline-comparison.csv"), "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["指标组", "指标", "受约束AI", "通用AI基线", "人类写作", "单位"])
        for grp, key, unit in rows:
            w.writerow([grp, key] + [corpora[c][key] for c in ("受约束AI", "通用AI", "人类")] + [unit])

    with open(os.path.join(OUT, "baseline-parallel-examples.txt"), "w", encoding="utf-8") as f:
        for c in ("受约束AI", "通用AI", "人类"):
            f.write(f"=== {c} 排比链示例（启发式检测，供抽查） ===\n")
            for run in corpora[c]["_排比示例"]:
                f.write(" / ".join(run) + "\n")
            f.write("\n")

    for grp, key, unit in rows:
        print(f"{grp:6s} {key:16s} " + " | ".join(f"{corpora[c][key]:>10}" for c in ("受约束AI", "通用AI", "人类")) + f"  {unit}")
    print("done ->", os.path.join(OUT, "baseline-comparison.csv"))


if __name__ == "__main__":
    main()
