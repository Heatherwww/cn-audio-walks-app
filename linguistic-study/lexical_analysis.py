# -*- coding: utf-8 -*-
"""Lexical / semantic-field comparison: AI audio guides vs human travel writing.

Outputs to linguistic-study/results/:
  lexical-metrics.csv   category/item x corpus density table (per 1000 hanzi)
  lexical-analysis.md   report with per-category tables + example sentences
Scratch: lexical-candidates.txt (example sentence pool, kept for review)
"""
import csv
import glob
import logging
import os
import re
from collections import Counter, defaultdict

import jieba
import jieba.posseg as pseg

jieba.setLogLevel(logging.WARNING)

ROOT = os.path.dirname(os.path.abspath(__file__))
AI_DIR = os.path.join(ROOT, "ai-corpus")
HUMAN_DIR = os.path.join(ROOT, "human-corpus")
OUT = os.path.join(ROOT, "results")
os.makedirs(OUT, exist_ok=True)

HANZI = re.compile(r"[一-鿿]")
SENT_SPLIT = re.compile(r"[。！？；!?;\n]")


def load_corpus(d, strip_meta=False):
    files = {}
    for p in sorted(glob.glob(os.path.join(d, "*.txt"))):
        name = os.path.basename(p)
        with open(p, encoding="utf-8") as f:
            t = f.read()
        if strip_meta:
            t = "\n".join(l for l in t.splitlines() if not l.startswith("#"))
        files[name] = t
    return files


def hanzi_only(text):
    return "".join(HANZI.findall(text))


def per1000(count, hanzi_n):
    return count * 1000.0 / hanzi_n if hanzi_n else 0.0


# ---------------- word lists ----------------
# each: (组, 子类, [items]); item = literal string or ("re", regex)
LITERAL = "lit"

SENSE = [
    ("感官动词", "视觉", ["看", "望", "瞧", "观", "见", "盯"]),
    ("感官动词", "听觉", ["听", "闻"]),
    ("感官动词", "触觉", ["摸", "触", "凉", "冷", "热"]),
    ("感官动词", "嗅觉味觉", ["香", "臭", "甜", "苦", "咸"]),
]

BODY = [("身体动作", "身体动作",
         ["走", "站", "停", "坐", "蹲", "爬", "抬头", "低头", "回头", "转身", "靠", "躺", "喘"])]

EMOTION = [("情感心理", "情感心理",
            ["怕", "惊", "喜", "悲", "愁", "孤独", "寂寞", "温暖", "难过",
             "震撼", "感动", "喜欢", "讨厌", "想念"])]

WEATHER = [("温度天气光线", "温度天气光线",
            ["冷", "热", "风", "雨", "雪", "太阳", "光", "影", "阴", "晴", "雾", "湿", "潮"])]

ABSTRACT = [("抽象名词", "抽象名词",
             ["叙事", "记忆", "气质", "密码", "史诗", "画卷", "灵魂", "缩影", "交融",
              "见证", "底蕴", "魅力", "情怀", "故事", "文化", "历史"])]

DYNASTY_RE = ("re", re.compile(
    r"(?:夏|商|西周|东周|周|秦|汉|三国|魏|晋|南北朝|隋|唐|五代|宋|辽|金|元|明|清|民国)"
    r"(?:朝|代|初|末|中|晚|间|时期|年间)"))
ERA_NAMES = ["开元", "天宝", "贞观", "洪武", "永乐", "宣德", "正统", "成化", "弘治",
             "正德", "嘉靖", "万历", "崇祯", "顺治", "康熙", "雍正", "乾隆", "嘉庆",
             "道光", "咸丰", "同治", "光绪", "宣统"]
YEAR_RE = ("re", re.compile(r"公元(?:前)?\s*\d+|[0-9]{3,4}\s*年"))

TIME = [
    ("时间词", "历史时间_公元纪年", [YEAR_RE]),
    ("时间词", "历史时间_世纪", ["世纪"]),
    ("时间词", "历史时间_朝代", [DYNASTY_RE]),
    ("时间词", "历史时间_年号(粗估)", ERA_NAMES),
    ("时间词", "生命时间_今日昨日", ["今天", "今日", "昨天", "明天", "现在", "此刻", "如今"]),
    ("时间词", "生命时间_晨昏", ["清晨", "早晨", "黎明", "拂晓", "凌晨", "上午", "中午", "正午",
                                "下午", "傍晚", "黄昏", "晚上", "夜晚", "夜里", "深夜", "午夜", "半夜"]),
    ("时间词", "生命时间_季节", ["春天", "夏天", "秋天", "冬天", "春季", "夏季", "秋季", "冬季",
                                "春日", "夏日", "秋日", "冬日", "开春", "入冬", "盛夏", "深秋", "寒冬"]),
    ("时间词", "生命时间_节气", ["立春", "雨水", "惊蛰", "春分", "谷雨", "立夏", "小满", "芒种",
                                "夏至", "小暑", "大暑", "立秋", "处暑", "白露", "秋分", "寒露",
                                "霜降", "立冬", "小雪", "大雪", "冬至", "小寒", "大寒"]),
]

COLOR = [("颜色词", "颜色词", ["红", "绿", "白", "黑", "灰", "金", "青", "蓝", "黄"])]

ALL_GROUPS = SENSE + BODY + EMOTION + WEATHER + ABSTRACT + TIME + COLOR


def count_items(text, items):
    """Return Counter item->count. items: list of literals or ('re', compiled)."""
    c = Counter()
    for it in items:
        if isinstance(it, tuple):
            c["re:" + it[1].pattern] += len(it[1].findall(text))
        else:
            c[it] += text.count(it)
    return c


def proper_noun_counts(text):
    """jieba.posseg: 人名 nr*, 地名 ns, 数词 m (token counts)."""
    n_person = n_place = n_num = 0
    for _, flag in pseg.cut(text):
        if flag.startswith("nr"):
            n_person += 1
        elif flag == "ns":
            n_place += 1
        elif flag == "m":
            n_num += 1
    return n_person, n_place, n_num


# ---------------- load ----------------
ai_files = load_corpus(AI_DIR)
human_files = load_corpus(HUMAN_DIR, strip_meta=True)
ai_text = "\n".join(ai_files.values())
human_text = "\n".join(human_files.values())
ai_hanzi = len(hanzi_only(ai_text))
human_hanzi = len(hanzi_only(human_text))
print(f"AI files={len(ai_files)} hanzi={ai_hanzi}")
print(f"Human files={len(human_files)} hanzi={human_hanzi}")
print("Human file list:", ", ".join(sorted(human_files)))

# ---------------- count ----------------
rows = []  # (组, 子类/指标, ai_count, ai_perk, hu_count, hu_perk)
cand_pool = defaultdict(list)  # (组, side) -> [(sentence, file)]  for example picking


def add_examples(group, side, files, items):
    lits = [it for it in items if not isinstance(it, tuple)]
    res = [it[1] for it in items if isinstance(it, tuple)]
    for fname, text in files.items():
        for sent in SENT_SPLIT.split(text):
            s = sent.strip()
            h = hanzi_only(s)
            if not (8 <= len(h) <= 55):
                continue
            hits = sum(s.count(w) for w in lits) + sum(len(r.findall(s)) for r in res)
            if hits:
                cand_pool[(group, side)].append((hits, s.replace("\t", " "), fname))


for group, sub, items in ALL_GROUPS:
    ca = count_items(ai_text, items)
    ch = count_items(human_text, items)
    ai_n, hu_n = sum(ca.values()), sum(ch.values())
    rows.append((group, sub, ai_n, per1000(ai_n, ai_hanzi), hu_n, per1000(hu_n, human_hanzi)))
    # item-level detail for single-subcategory groups
    if len([g for g, _, _ in ALL_GROUPS if g == group]) == 1:
        for it in items:
            if isinstance(it, tuple):
                label = "re:" + it[1].pattern[:30]
            else:
                label = it
            rows.append((group, "·" + label, ca[label if not isinstance(it, tuple) else "re:" + it[1].pattern],
                         per1000(ca[label if not isinstance(it, tuple) else "re:" + it[1].pattern], ai_hanzi),
                         ch[label if not isinstance(it, tuple) else "re:" + it[1].pattern],
                         per1000(ch[label if not isinstance(it, tuple) else "re:" + it[1].pattern], human_hanzi)))
    add_examples(group, "AI", ai_files, items)
    add_examples(group, "人类", human_files, items)

# group subtotals
groups_order = []
for group, _, _ in ALL_GROUPS:
    if group not in groups_order:
        groups_order.append(group)
subtotal = {}
for group in groups_order:
    rs = [r for r in rows if r[0] == group and not r[1].startswith("·")]
    ai_n = sum(r[2] for r in rs)
    hu_n = sum(r[4] for r in rs)
    subtotal[group] = (ai_n, per1000(ai_n, ai_hanzi), hu_n, per1000(hu_n, human_hanzi))

# proper nouns / numbers
ai_nr, ai_ns, ai_m = proper_noun_counts(ai_text)
hu_nr, hu_ns, hu_m = proper_noun_counts(human_text)
for label, a, h in [("人名(nr)", ai_nr, hu_nr), ("地名(ns)", ai_ns, hu_ns), ("数词(m)", ai_m, hu_m)]:
    rows.append(("专名密度", label, a, per1000(a, ai_hanzi), h, per1000(h, human_hanzi)))
subtotal["专名密度"] = (ai_nr + ai_ns + ai_m, per1000(ai_nr + ai_ns + ai_m, ai_hanzi),
                       hu_nr + hu_ns + hu_m, per1000(hu_nr + hu_ns + hu_m, human_hanzi))

# time subtotals
hist_rows = [r for r in rows if r[0] == "时间词" and r[1].startswith("历史时间")]
life_rows = [r for r in rows if r[0] == "时间词" and r[1].startswith("生命时间")]
for label, rs in [("历史时间_合计", hist_rows), ("生命时间_合计", life_rows)]:
    ai_n = sum(r[2] for r in rs)
    hu_n = sum(r[4] for r in rs)
    rows.append(("时间词", label, ai_n, per1000(ai_n, ai_hanzi), hu_n, per1000(hu_n, human_hanzi)))

# ---------------- CSV ----------------
csv_path = os.path.join(OUT, "lexical-metrics.csv")
with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
    w = csv.writer(f)
    w.writerow(["指标组", "指标", "AI计数", "AI每千字", "人类计数", "人类每千字", "人类/AI倍数"])
    w.writerow(["概况", "文件数", len(ai_files), "", len(human_files), "", ""])
    w.writerow(["概况", "总汉字数", ai_hanzi, "", human_hanzi, "", ""])
    for g in groups_order + ["专名密度"]:
        a_n, a_p, h_n, h_p = subtotal[g]
        w.writerow([g, "【合计】", a_n, f"{a_p:.3f}", h_n, f"{h_p:.3f}",
                    f"{(h_p / a_p):.2f}" if a_p else ""])
    for group, sub, a_n, a_p, h_n, h_p in rows:
        w.writerow([group, sub, a_n, f"{a_p:.3f}", h_n, f"{h_p:.3f}",
                    f"{(h_p / a_p):.2f}" if a_p else "∞" if h_p else ""])
print("wrote", csv_path)

# ---------------- example candidates ----------------
cand_path = os.path.join(ROOT, "lexical-candidates.txt")
with open(cand_path, "w", encoding="utf-8") as f:
    for (group, side), lst in sorted(cand_pool.items()):
        lst.sort(key=lambda x: -x[0])
        f.write(f"\n===== {group} / {side} =====\n")
        seen_files = Counter()
        n = 0
        for hits, s, fname in lst:
            if seen_files[fname] >= 3 or n >= 25:
                continue
            seen_files[fname] += 1
            n += 1
            f.write(f"[{fname}] {s}\n")
print("wrote", cand_path)

# ---------------- summary to stdout ----------------
print("\n组,AI每千字,人类每千字,人类/AI")
for g in groups_order + ["专名密度"]:
    a_n, a_p, h_n, h_p = subtotal[g]
    print(f"{g},{a_p:.3f},{h_p:.3f},{(h_p/a_p):.2f}")
for r in rows:
    if r[0] == "时间词" and r[1].endswith("合计") or r[0] == "专名密度":
        print(f"{r[0]}/{r[1]},{r[3]:.3f},{r[5]:.3f},{(r[5]/r[3]):.2f}" if r[3] else "")
