# -*- coding: utf-8 -*-
"""Linguistic comparison: AI audio-guide corpus vs human travel/architecture writing.

Outputs to linguistic-study/results/:
  summary.json            all metrics, both corpora
  metrics.csv             metric x corpus table
  punctuation.csv         per-mark density per corpus
  markers.csv             per-word/phrase counts per corpus
  top10grams.csv          top-30 10-char substrings (count>=5) per corpus
  examples-candidates.txt candidate example sentences for manual selection
"""
import csv
import glob
import json
import os
import re
import statistics
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AI_DIR = os.path.join(ROOT, "linguistic-study", "ai-corpus")
HUMAN_DIR = os.path.join(ROOT, "linguistic-study", "human-corpus")
OUT = os.path.join(ROOT, "linguistic-study", "results")
os.makedirs(OUT, exist_ok=True)

HANZI = re.compile(r"[一-鿿]")
SENT_SPLIT = re.compile(r"[。！？；!?;]")


def load_corpus(d, strip_meta=False):
    """Return (files: {name: text}, full_text)."""
    files = {}
    for p in sorted(glob.glob(os.path.join(d, "*.txt"))):
        name = os.path.basename(p)
        with open(p, encoding="utf-8") as f:
            t = f.read()
        if strip_meta:  # drop '# 作者' '# 来源' header lines
            t = "\n".join(l for l in t.splitlines() if not l.startswith("#"))
        files[name] = t
    return files, "\n".join(files.values())


def hanzi_only(text):
    return "".join(HANZI.findall(text))


def sentences_of(text):
    """Split on 。！？； (also half-width), strip, keep nonempty."""
    parts = SENT_SPLIT.split(text)
    return [p.strip() for p in parts if hanzi_only(p)]


def pct(sorted_vals, q):
    if not sorted_vals:
        return 0
    k = (len(sorted_vals) - 1) * q
    lo, hi = int(k), min(int(k) + 1, len(sorted_vals) - 1)
    return round(sorted_vals[lo] + (sorted_vals[hi] - sorted_vals[lo]) * (k - lo), 2)


def per1000(count, hanzi_n):
    return round(count * 1000.0 / hanzi_n, 3) if hanzi_n else 0


# ---------- metric word lists ----------
PERSON = {"你/您": ["你", "您"], "我": ["我"], "我们": ["我们"], "大家": ["大家"]}

IMPERATIVE = {  # sentence-initial markers
    "句首_请": "请", "句首_别": "别", "句首_先": "先", "句首_再": "再",
    "句首_看": "看", "句首_听": "听",
}

FILLER = ["好了", "其实", "然后", "所以", "但是", "不过", "呢", "吧", "啊", "呀", "嘛", "对吧", "就是"]

HEDGE = ["据说", "一说", "传为", "存疑", "大概", "可能", "好像", "似乎", "约"]

EVAL = ["值得", "最", "真正", "非常", "特别", "重要"]

ANTITHESIS = {
    "不是X而是Y": re.compile(r"不是[^。！？]{1,20}[，,](?:而)?是"),
    "只是X才是Y": re.compile(r"只是[^。！？]{1,15}才是"),
    "是X才是Y": re.compile(r"[^。！？]{1,12}是[^。！？]{1,12}，[^。！？]{1,12}才是"),
}

PUNCT = {
    "句号。": "。",
    "问号？": "？",
    "感叹号！": "！",
    "冒号：": "：",
}


def count_dash(text):
    return text.count("——")


def count_ellipsis(text):
    """Count ellipsis occurrences: each …… or lone … counts once."""
    n_double = text.count("……")
    rest = text.replace("……", "")
    return n_double + rest.count("…") + rest.count("...")


def ngram_stats(han_str, n=10, min_count=5):
    """All n-grams of the hanzi-only stream; return (counter, coverage_pct)."""
    c = Counter(han_str[i:i + n] for i in range(len(han_str) - n + 1))
    qual = {g for g, k in c.items() if k >= min_count}
    covered = 0
    L = len(han_str)
    seen = bytearray(L)
    for g in qual:
        start = 0
        while True:
            i = han_str.find(g, start)
            if i < 0:
                break
            for j in range(i, i + n):
                if not seen[j]:
                    seen[j] = 1
                    covered += 1
            start = i + 1
    pct_cov = round(100.0 * covered / L, 2) if L else 0
    return c, qual, pct_cov


def moving_ttr(han_str, window=5000, step=2500):
    vals = []
    for i in range(0, max(1, len(han_str) - window + 1), step):
        w = han_str[i:i + window]
        if len(w) < window // 2:
            continue
        vals.append(len(set(w)) / len(w))
    if not vals and han_str:
        vals.append(len(set(han_str)) / len(han_str))
    return round(statistics.mean(vals), 4) if vals else 0


def load_idioms():
    path = os.path.join(ROOT, "linguistic-study", "THUOCL_chengyu.txt")
    idioms = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            parts = line.split()
            if parts and len(parts[0]) == 4:
                idioms.append(parts[0])
    return idioms


def idiom_stats(text, han_n):
    """四字格/成语: THUOCL 成语表子串匹配（jieba 默认词表几乎不切四字词，故改用成语表）。"""
    idioms = load_idioms()
    total, types, hit_chars = 0, 0, 0
    for w in idioms:
        c = text.count(w)
        if c:
            total += c
            types += 1
            hit_chars += c * 4
    return {
        "方法": "THUOCL成语表(8519条)子串匹配",
        "成语出现次数": total,
        "成语每千字": per1000(total, han_n),
        "成语种类数": types,
        "成语覆盖字数_pct": round(100.0 * hit_chars / han_n, 2) if han_n else 0,
    }


def analyze(name, files, text):
    han = hanzi_only(text)
    hn = len(han)
    sents = sentences_of(text)
    slens = sorted(len(hanzi_only(s)) for s in sents)
    r = {"corpus": name, "文件数": len(files), "总字数(汉字)": hn, "句子数": len(sents)}

    r["句长"] = {
        "mean": round(statistics.mean(slens), 2),
        "std": round(statistics.pstdev(slens), 2),
        "p10": pct(slens, 0.10), "p50": pct(slens, 0.50), "p90": pct(slens, 0.90),
    }

    punct_detail = {}
    for k, ch in PUNCT.items():
        punct_detail[k] = {"count": text.count(ch), "per1000": per1000(text.count(ch), hn)}
    punct_detail["破折号——"] = {"count": count_dash(text), "per1000": per1000(count_dash(text), hn)}
    punct_detail["省略号……"] = {"count": count_ellipsis(text), "per1000": per1000(count_ellipsis(text), hn)}
    r["标点密度"] = punct_detail

    def count_all(words):
        return sum(text.count(w) for w in words)

    person = {}
    for k, ws in PERSON.items():
        c = count_all(ws)
        person[k] = {"count": c, "per1000": per1000(c, hn)}
    r["人称"] = person

    imp = {}
    for k, ch in IMPERATIVE.items():
        c = sum(1 for s in sents if hanzi_only(s).startswith(ch))
        imp[k] = {"count": c, "per1000": per1000(c, hn)}
    r["祈使标记"] = imp

    def word_group(label, words):
        d, tot = {}, 0
        for w in words:
            c = text.count(w)
            d[w] = {"count": c, "per1000": per1000(c, hn)}
            tot += c
        d["_合计"] = {"count": tot, "per1000": per1000(tot, hn)}
        return d

    r["口语填充"] = word_group("口语填充", FILLER)
    r["存疑模糊"] = word_group("存疑模糊", HEDGE)
    r["评价词"] = word_group("评价词", EVAL)

    anti = {}
    for k, rg in ANTITHESIS.items():
        m = rg.findall(text)
        anti[k] = {"count": len(m), "per1000": per1000(len(m), hn)}
    anti["_合计"] = {"count": sum(v["count"] for v in anti.values()),
                    "per1000": per1000(sum(v["count"] for v in anti.values()), hn)}
    r["对仗反转"] = anti

    r["四字格"] = idiom_stats(text, hn)

    c10, qual, cov = ngram_stats(han, 10, 5)
    ranked = sorted(((g, c10[g]) for g in qual), key=lambda x: -x[1])
    top30_raw = ranked[:30]
    # dedupe overlapping windows: a candidate is dropped if it shares any
    # 6-char substring with an already-accepted representative
    rep, rep6 = [], set()
    for g, k in ranked:
        subs = {g[i:i + 5] for i in range(6)}
        if subs & rep6:
            continue
        rep.append({"gram": g, "count": k})
        rep6 |= subs
        if len(rep) >= 30:
            break
    r["模板复用"] = {
        "ngram_len": 10, "min_count": 5,
        "种类数": len(qual),
        "覆盖率_pct": cov,
        "top30": [{"gram": g, "count": k} for g, k in top30_raw],
        "top30_dedup": rep,
    }

    bigrams = [han[i:i + 2] for i in range(len(han) - 1)]
    r["词汇多样性"] = {
        "不同汉字数": len(set(han)),
        "汉字TTR": round(len(set(han)) / hn, 4),
        "不同二字组数": len(set(bigrams)),
        "二字组TTR": round(len(set(bigrams)) / len(bigrams), 4) if bigrams else 0,
        "movingTTR_5000字窗": moving_ttr(han),
    }
    return r, sents


def main():
    ai_files, ai_text = load_corpus(AI_DIR)
    hu_files, hu_text = load_corpus(HUMAN_DIR, strip_meta=True)

    ai, ai_sents = analyze("AI导览", ai_files, ai_text)
    hu, hu_sents = analyze("人类写作", hu_files, hu_text)

    with open(os.path.join(OUT, "summary.json"), "w", encoding="utf-8") as f:
        json.dump({"AI导览": ai, "人类写作": hu}, f, ensure_ascii=False, indent=1)

    # metrics.csv: flat metric rows
    rows = []

    def add(metric, sub, group=""):
        a = ai[group][sub] if group else ai[sub]
        h = hu[group][sub] if group else hu[sub]
        if isinstance(a, dict):
            rows.append((group, metric, a.get("per1000", a.get("count", "")), h.get("per1000", h.get("count", "")), "per1000字"))
        else:
            rows.append((group, metric, a, h, ""))

    add("文件数", "文件数"); add("总字数(汉字)", "总字数(汉字)"); add("句子数", "句子数")
    for k in ai["句长"]:
        rows.append(("句长", k, ai["句长"][k], hu["句长"][k], "汉字"))
    for k in ai["标点密度"]:
        rows.append(("标点密度", k, ai["标点密度"][k]["per1000"], hu["标点密度"][k]["per1000"], "每千汉字"))
    for k in ai["人称"]:
        rows.append(("人称", k, ai["人称"][k]["per1000"], hu["人称"][k]["per1000"], "每千汉字"))
    for k in ai["祈使标记"]:
        rows.append(("祈使标记", k, ai["祈使标记"][k]["per1000"], hu["祈使标记"][k]["per1000"], "每千汉字"))
    for grp in ["口语填充", "存疑模糊", "评价词", "对仗反转"]:
        for k in ai[grp]:
            rows.append((grp, k, ai[grp][k]["per1000"], hu[grp][k]["per1000"], "每千汉字"))
    for k in ai["四字格"]:
        if k == "方法":
            continue
        unit = "%" if k.endswith("_pct") else ("每千汉字" if k.endswith("每千字") else "")
        rows.append(("四字格(成语表)", k, ai["四字格"][k], hu["四字格"][k], unit))
    rows.append(("模板复用", "10字串种类数(>=5次)", ai["模板复用"]["种类数"], hu["模板复用"]["种类数"], ""))
    rows.append(("模板复用", "覆盖率%", ai["模板复用"]["覆盖率_pct"], hu["模板复用"]["覆盖率_pct"], "%"))
    for k in ai["词汇多样性"]:
        rows.append(("词汇多样性", k, ai["词汇多样性"][k], hu["词汇多样性"][k], ""))

    with open(os.path.join(OUT, "metrics.csv"), "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["指标组", "指标", "AI导览", "人类写作", "单位"])
        w.writerows(rows)

    with open(os.path.join(OUT, "top10grams.csv"), "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["语料", "10字串(去重代表)", "次数"])
        for corpus, r in (("AI导览", ai), ("人类写作", hu)):
            for item in r["模板复用"]["top30_dedup"]:
                w.writerow([corpus, item["gram"], item["count"]])

    # example candidates
    HEDGE_RE = re.compile(r"据说|一说|传为|存疑|大概|可能|好像|似乎|约莫|也许")
    SENSORY_RE = re.compile(r"(声音|听见|听到|闻|光|色|冷|暖|风|雪|雨|火|影)")
    EMO_RE = re.compile(r"(我觉得|我感到|心里|忧郁|悲伤|感动|害怕|喜欢|不忍|惊喜)")
    ANTI_RE = re.compile(r"不是[^。！？]{1,20}[，,](?:而)?是|只是[^。！？]{1,15}才是")
    METAPHOR_RE = re.compile(r"(仿佛|好像|宛如|如同|就像|像是|犹如)")
    EVAL_CLOSE_RE = re.compile(r"(值得|才是|最美|最好的|真正的|重要|意义|故事)")

    def pick(sents, pred, limit=40):
        out = []
        for s in sents:
            hs = hanzi_only(s)
            if 8 <= len(hs) < 80 and pred(s):
                out.append(re.sub(r"\s+", "", s))
        return out[:limit]

    with open(os.path.join(OUT, "examples-candidates.txt"), "w", encoding="utf-8") as f:
        f.write("=== 人类: 长句(>=45字) ===\n")
        for s in hu_sents:
            hs = hanzi_only(s)
            if 45 <= len(hs) < 80:
                f.write(re.sub(r"\s+", "", s) + "\n")
        f.write("\n=== 人类: 存疑/不确定 ===\n" + "\n".join(pick(hu_sents, lambda s: HEDGE_RE.search(s))))
        f.write("\n\n=== 人类: 感官细节 ===\n" + "\n".join(pick(hu_sents, lambda s: SENSORY_RE.search(s))))
        f.write("\n\n=== 人类: 个人情绪 ===\n" + "\n".join(pick(hu_sents, lambda s: EMO_RE.search(s))))
        f.write("\n\n=== AI: 对仗判断句 ===\n" + "\n".join(pick(ai_sents, lambda s: ANTI_RE.search(s))))
        f.write("\n\n=== AI: 隐喻 ===\n" + "\n".join(pick(ai_sents, lambda s: METAPHOR_RE.search(s))))
        f.write("\n\n=== AI: 评价收尾 ===\n" + "\n".join(pick(ai_sents, lambda s: EVAL_CLOSE_RE.search(s))))

    print("AI hanzi:", ai["总字数(汉字)"], "human hanzi:", hu["总字数(汉字)"])
    print("sent lens AI mean/p50:", ai["句长"]["mean"], ai["句长"]["p50"],
          "| human:", hu["句长"]["mean"], hu["句长"]["p50"])
    print("template coverage AI:", ai["模板复用"]["覆盖率_pct"], "human:", hu["模板复用"]["覆盖率_pct"])
    print("done ->", OUT)


if __name__ == "__main__":
    main()
