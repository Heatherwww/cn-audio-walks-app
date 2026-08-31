# -*- coding: utf-8 -*-
"""句法层面对比：AI 导览文稿 vs 人类旅行写作。

复用 analyze.py 的语料加载 / 断句 / 汉字提取函数（只 import，不修改）。
输出:
  results/syntax-metrics.csv   全部句法指标（两语料并列）
其余原始结果（句首词 top30、长句样例、疑问句明细）打印到 stdout，
供撰写 results/syntax-analysis.md 使用。

口径说明:
  - 断句与 analyze.py 一致：按 。！？；!?; 切分，保留含汉字的片段为一句。
  - "每千句" = 次数 / 总句数 × 1000；"占比%" = 次数 / 总句数 × 100；
    "每千字" = 次数 / 总汉字数 × 1000。
  - 词性标注用 jieba.posseg 默认词典，两语料同法同偏。
"""
import csv
import os
import re
import statistics
import sys
from collections import Counter

import jieba
import jieba.posseg as pseg

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from analyze import load_corpus, hanzi_only, sentences_of, per1000, AI_DIR, HUMAN_DIR, OUT

TOKEN_OK = re.compile(r"[0-9A-Za-z一-鿿]")
DIGIT_RE = re.compile(r"[0-9０-９]+(?:[.．][0-9０-９]+)?")
DELIM = re.compile(r"([。！？；!?;])")
SUIRAN_RE = re.compile(r"虽(?!然)")  # “虽”单用（非“虽然”）

PIVOT_V = {"让", "使", "令", "请", "叫", "派", "劝", "逼", "催", "留", "选", "邀"}
PROBE_CHARS = ["看", "听", "先", "再", "这", "你"]
SELF_ANS_HEAD = ("是", "因为", "答案", "原来", "其实", "由于", "正是", "不")
FANWEN_RE = re.compile(r"难道|岂不|何尝|怎能|岂")

SHI_KEYS = ["含是句_字面", "是字句_独立词", "含把句_字面", "把字句_介词",
            "被字句", "有字句", "含着句_字面", "兼语句proxy_使令动词"]
CONJ_KEYS = ["因为…所以", "因为_无所以", "虽然…但是_严", "虽(然)…但/却/可是/然而_宽",
             "虽(然)_无转折呼应", "如果…就", "如果_无就", "不仅/不但_总计",
             "不仅/不但…而且", "不仅/不但…更", "不仅/不但…还/也", "不仅/不但_无呼应"]


def sent_tokens(s):
    """jieba.posseg 切词，丢掉纯标点 token，保留数字/字母/汉字 token。"""
    return [p for p in pseg.lcut(s) if TOKEN_OK.search(p.word)]


def analyze_corpus(name, files):
    full_text = "\n".join(files.values())
    hn = len(hanzi_only(full_text))
    sents_all = sentences_of(full_text)
    n_sent = len(sents_all)

    d = {"corpus": name, "文件数": len(files), "总字数(汉字)": hn, "句子数": n_sent}
    slens = sorted(len(hanzi_only(s)) for s in sents_all)
    d["句长mean"] = round(statistics.mean(slens), 2)
    d["句长p50"] = slens[len(slens) // 2]

    first_word, first_char, first2 = Counter(), Counter(), Counter()
    verb_init = 0
    comma_dist = Counter()          # key: 0,1,2,3(=3+)
    ge3de = 0
    cnt = Counter()                 # 句式计数
    conj = Counter()                # 连词成对
    digit_groups = 0
    m_tok = m_tok_noyi = 0
    nr = ns_ = nt = nz = 0
    long_pool = []                  # (file, clean_sent, hanzi_len)
    q_list = []                     # (file, q_clean, next_sent_hanzi_head)

    for fname, ftext in files.items():
        for s in sentences_of(ftext):
            h = hanzi_only(s)
            L = len(h)
            toks = sent_tokens(s)
            if toks:
                f0 = toks[0]
                first_word[f0.word] += 1
                if f0.flag.startswith("v"):
                    verb_init += 1
            if h:
                first_char[h[0]] += 1
                if len(h) >= 2:
                    first2[h[:2]] += 1

            c = s.count("，") + s.count(",")
            comma_dist[c if c < 3 else 3] += 1
            if s.count("的") >= 3:
                ge3de += 1

            words = [t.word for t in toks]
            wset = set(words)
            if "是" in s:
                cnt["含是句_字面"] += 1
            if "是" in wset:
                cnt["是字句_独立词"] += 1
            if "把" in s:
                cnt["含把句_字面"] += 1
            if any(t.word == "把" and t.flag.startswith("p") for t in toks):
                cnt["把字句_介词"] += 1
            if "被" in wset:
                cnt["被字句"] += 1
            if "有" in wset:
                cnt["有字句"] += 1
            if "着" in s:
                cnt["含着句_字面"] += 1
            if any(t.word in PIVOT_V and t.flag.startswith("v") for t in toks):
                cnt["兼语句proxy_使令动词"] += 1

            yinwei, suoyi = "因为" in s, "所以" in s
            if yinwei and suoyi:
                conj["因为…所以"] += 1
            if yinwei and not suoyi:
                conj["因为_无所以"] += 1
            suiran = ("虽然" in s) or bool(SUIRAN_RE.search(s))
            zhuangzhe = any(x in s for x in ("但", "却", "可是", "然而"))
            if suiran and "但是" in s:
                conj["虽然…但是_严"] += 1
            if suiran and zhuangzhe:
                conj["虽(然)…但/却/可是/然而_宽"] += 1
            if suiran and not zhuangzhe:
                conj["虽(然)_无转折呼应"] += 1
            ruguo, jiu = "如果" in s, "就" in s
            if ruguo and jiu:
                conj["如果…就"] += 1
            if ruguo and not jiu:
                conj["如果_无就"] += 1
            bujin = ("不仅" in s) or ("不但" in s)
            if bujin:
                conj["不仅/不但_总计"] += 1
                if "而且" in s:
                    conj["不仅/不但…而且"] += 1
                if "更" in s:
                    conj["不仅/不但…更"] += 1
                if ("还" in s) or ("也" in s):
                    conj["不仅/不但…还/也"] += 1
                if not any(x in s for x in ("而且", "更", "还", "也")):
                    conj["不仅/不但_无呼应"] += 1

            digit_groups += len(DIGIT_RE.findall(s))
            for t in toks:
                if t.flag == "m":
                    m_tok += 1
                    if t.word != "一":
                        m_tok_noyi += 1
                elif t.flag == "nr":
                    nr += 1
                elif t.flag == "ns":
                    ns_ += 1
                elif t.flag == "nt":
                    nt += 1
                elif t.flag == "nz":
                    nz += 1

            if L >= 40:
                long_pool.append((fname, re.sub(r"\s+", "", s), L))

        # 疑问句：带分隔符切分，保留下一句开头用于设问判定
        parts = DELIM.split(ftext)
        segs = [(parts[i], parts[i + 1]) for i in range(0, len(parts) - 1, 2)]
        for j, (seg, dm) in enumerate(segs):
            if dm in "？?" and hanzi_only(seg):
                nxt = ""
                for k in range(j + 1, len(segs)):
                    if hanzi_only(segs[k][0]):
                        nxt = hanzi_only(segs[k][0])
                        break
                q_list.append((fname, re.sub(r"\s+", "", seg), nxt))

    d["句首词"] = first_word
    d["句首字"] = first_char
    d["句首二字"] = first2
    d["动词开头句数"] = verb_init
    d["逗号分布"] = comma_dist
    d["的>=3句数"] = ge3de
    d["句式"] = cnt
    d["连词"] = conj
    d["数字串个数"] = digit_groups
    d["数词m"] = m_tok
    d["数词m_不含一"] = m_tok_noyi
    d["专名"] = {"nr人名": nr, "ns地名": ns_, "nt机构": nt, "nz其他": nz}
    d["长句池"] = long_pool
    d["疑问句"] = q_list
    return d


def pct(x, n):
    return round(100.0 * x / n, 2) if n else 0


def p1000s(x, n):
    return round(1000.0 * x / n, 2) if n else 0


def pick_long(pool, k=10, per_file_cap=2):
    pool = sorted(pool, key=lambda x: -x[2])
    picked, seen = [], Counter()
    for f, s, L in pool:
        if seen[f] >= per_file_cap:
            continue
        picked.append((f, s, L))
        seen[f] += 1
        if len(picked) >= k:
            break
    return picked


def main():
    jieba.setLogLevel(20)
    ai_files, _ = load_corpus(AI_DIR)
    hu_files, _ = load_corpus(HUMAN_DIR, strip_meta=True)
    ai = analyze_corpus("AI导览", ai_files)
    hu = analyze_corpus("人类写作", hu_files)
    A, H = ai["句子数"], hu["句子数"]

    rows = []

    def row(grp, metric, av, hv, unit):
        rows.append((grp, metric, av, hv, unit))

    row("语料规模", "文件数", ai["文件数"], hu["文件数"], "")
    row("语料规模", "总字数(汉字)", ai["总字数(汉字)"], hu["总字数(汉字)"], "")
    row("语料规模", "句子数", A, H, "")
    row("语料规模", "平均句长", ai["句长mean"], hu["句长mean"], "汉字")
    row("语料规模", "句长中位数", ai["句长p50"], hu["句长p50"], "汉字")

    # 1 句首词集中度
    ai_top30 = ai["句首词"].most_common(30)
    hu_top30 = hu["句首词"].most_common(30)
    for r_ in range(30):
        av = f"{ai_top30[r_][0]}:{ai_top30[r_][1]}" if r_ < len(ai_top30) else ""
        hv = f"{hu_top30[r_][0]}:{hu_top30[r_][1]}" if r_ < len(hu_top30) else ""
        row("句首词top30", f"#{r_ + 1}", av, hv, "词:次数")
    for kk in (1, 5, 10, 30):
        row("句首集中度", f"句首词top{kk}累计占比",
            pct(sum(c for _, c in ai["句首词"].most_common(kk)), A),
            pct(sum(c for _, c in hu["句首词"].most_common(kk)), H), "%")
    for ch in PROBE_CHARS:
        row("句首探测字", f"句首[{ch}]",
            p1000s(ai["句首字"].get(ch, 0), A), p1000s(hu["句首字"].get(ch, 0), H), "每千句")
    row("句首探测字", "句首[好了]",
        p1000s(ai["句首二字"].get("好了", 0), A), p1000s(hu["句首二字"].get("好了", 0), H), "每千句")

    # 2 动词开头
    row("主语省略proxy", "动词开头句占比",
        pct(ai["动词开头句数"], A), pct(hu["动词开头句数"], H), "%")
    row("主语省略proxy", "动词开头句密度",
        p1000s(ai["动词开头句数"], A), p1000s(hu["动词开头句数"], H), "每千句")

    # 3 特殊句式
    for k in SHI_KEYS:
        row("特殊句式", k + "_密度", p1000s(ai["句式"].get(k, 0), A), p1000s(hu["句式"].get(k, 0), H), "每千句")
        row("特殊句式", k + "_占比", pct(ai["句式"].get(k, 0), A), pct(hu["句式"].get(k, 0), H), "%")

    # 4 从句/包孕
    for key, label in ((0, "0逗号句"), (1, "1逗号句"), (2, "2逗号句"), (3, "3+逗号句")):
        row("逗号分布", label + "_占比",
            pct(ai["逗号分布"].get(key, 0), A), pct(hu["逗号分布"].get(key, 0), H), "%")
    row("包孕proxy", "的>=3句_占比", pct(ai["的>=3句数"], A), pct(hu["的>=3句数"], H), "%")
    row("包孕proxy", "的>=3句_密度", p1000s(ai["的>=3句数"], A), p1000s(hu["的>=3句数"], H), "每千句")
    for k in CONJ_KEYS:
        row("连词成对", k, p1000s(ai["连词"].get(k, 0), A), p1000s(hu["连词"].get(k, 0), H), "每千句")
        row("连词成对", k + "_次数", ai["连词"].get(k, 0), hu["连词"].get(k, 0), "次")

    # 5 信息密度
    row("信息密度", "阿拉伯数字串_每句", round(ai["数字串个数"] / A, 3), round(hu["数字串个数"] / H, 3), "个/句")
    row("信息密度", "数词m词数_每句", round(ai["数词m"] / A, 3), round(hu["数词m"] / H, 3), "个/句")
    row("信息密度", "数词m(不含一)_每句", round(ai["数词m_不含一"] / A, 3), round(hu["数词m_不含一"] / H, 3), "个/句")
    for k in ai["专名"]:
        row("信息密度", k + "_每句", round(ai["专名"][k] / A, 3), round(hu["专名"][k] / H, 3), "个/句")
        row("信息密度", k + "_每千字", per1000(ai["专名"][k], ai["总字数(汉字)"]),
            per1000(hu["专名"][k], hu["总字数(汉字)"]), "每千字")

    # 6 疑问句
    def qstats(dd):
        qs = dd["疑问句"]
        n = len(qs)
        self_ans = sum(1 for _, _, nx in qs if nx.startswith(SELF_ANS_HEAD))
        fanwen = sum(1 for _, q, _ in qs if FANWEN_RE.search(q))
        perfile = Counter(f for f, _, _ in qs)
        return n, self_ans, fanwen, perfile

    qa, qsa, qfa, qpfa = qstats(ai)
    qh, qsh, qfh, qpfh = qstats(hu)
    row("疑问句", "疑问句总数", qa, qh, "个")
    row("疑问句", "疑问句密度", p1000s(qa, A), p1000s(qh, H), "每千句")
    row("疑问句", "设问(下句以是/因为/答案等开头)", qsa, qsh, "个")
    row("疑问句", "设问占疑问句", pct(qsa, qa) if qa else 0, pct(qsh, qh) if qh else 0, "%")
    row("疑问句", "真问(其余)", qa - qsa, qh - qsh, "个")
    row("疑问句", "其中含反问标记(难道/岂不/怎能等)", qfa, qfh, "个")
    row("疑问句", "设问占比_逐条人工复核粗估", "≈100", "≈18", "%(明细见md)")

    # 7 长句
    row("长句", "≥40字句数", len(ai["长句池"]), len(hu["长句池"]), "个")
    row("长句", "≥40字句占比", pct(len(ai["长句池"]), A), pct(len(hu["长句池"]), H), "%")
    row("长句", "最长句字数",
        max((L for _, _, L in ai["长句池"]), default=0),
        max((L for _, _, L in hu["长句池"]), default=0), "汉字")

    def dup_rate(pool):
        c = Counter(s for _, s, _ in pool)
        extra = sum(k - 1 for k in c.values() if k > 1)
        return round(100.0 * extra / len(pool), 1) if pool else 0

    row("长句", "≥40字句中原样重复的冗余占比", dup_rate(ai["长句池"]), dup_rate(hu["长句池"]), "%")

    csv_path = os.path.join(OUT, "syntax-metrics.csv")
    with open(csv_path, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["指标组", "指标", "AI导览", "人类写作", "单位"])
        w.writerows(rows)

    # ---------- stdout: 撰写 md 所需的原始结果 ----------
    print("== 规模 ==")
    print("AI:", ai["文件数"], "文件,", ai["总字数(汉字)"], "字,", A, "句, 句长mean/p50:",
          ai["句长mean"], ai["句长p50"])
    print("HU:", hu["文件数"], "文件,", hu["总字数(汉字)"], "字,", H, "句, 句长mean/p50:",
          hu["句长mean"], hu["句长p50"])

    for lab, dd in (("AI", ai), ("HU", hu)):
        n = dd["句子数"]
        print(f"\n== 句首词 top30 ({lab}) ==")
        for w_, c in dd["句首词"].most_common(30):
            print(f"{w_}\t{c}\t{pct(c, n)}%")
        print(f"== 句首字 top15 ({lab}) ==")
        for w_, c in dd["句首字"].most_common(15):
            print(f"{w_}\t{c}\t{pct(c, n)}%")

    print("\n== 探测字句首密度(每千句) AI/HU ==")
    for ch in PROBE_CHARS:
        print(ch, p1000s(ai["句首字"].get(ch, 0), A), "/", p1000s(hu["句首字"].get(ch, 0), H),
              "| 次数", ai["句首字"].get(ch, 0), "/", hu["句首字"].get(ch, 0))
    print("好了", p1000s(ai["句首二字"].get("好了", 0), A), "/", p1000s(hu["句首二字"].get("好了", 0), H),
          "| 次数", ai["句首二字"].get("好了", 0), "/", hu["句首二字"].get("好了", 0))

    print("\n== 动词开头 == AI", ai["动词开头句数"], pct(ai["动词开头句数"], A), "% | HU",
          hu["动词开头句数"], pct(hu["动词开头句数"], H), "%")

    print("\n== 句式(次数 | 每千句 AI/HU) ==")
    for k in SHI_KEYS:
        print(k, ai["句式"].get(k, 0), "/", hu["句式"].get(k, 0), "|",
              p1000s(ai["句式"].get(k, 0), A), "/", p1000s(hu["句式"].get(k, 0), H))

    print("\n== 逗号分布(占比%) AI/HU ==")
    for key, label in ((0, "0逗号"), (1, "1逗号"), (2, "2逗号"), (3, "3+逗号")):
        print(label, pct(ai["逗号分布"].get(key, 0), A), "/", pct(hu["逗号分布"].get(key, 0), H))
    print("的>=3 句:", ai["的>=3句数"], "/", hu["的>=3句数"], "|",
          pct(ai["的>=3句数"], A), "/", pct(hu["的>=3句数"], H), "%")

    print("\n== 连词(次数 | 每千句 AI/HU) ==")
    for k in CONJ_KEYS:
        print(k, ai["连词"].get(k, 0), "/", hu["连词"].get(k, 0), "|",
              p1000s(ai["连词"].get(k, 0), A), "/", p1000s(hu["连词"].get(k, 0), H))

    print("\n== 信息密度 ==")
    print("数字串/句", round(ai["数字串个数"] / A, 3), "/", round(hu["数字串个数"] / H, 3),
          "| 总次数", ai["数字串个数"], "/", hu["数字串个数"])
    print("m词/句", round(ai["数词m"] / A, 3), "/", round(hu["数词m"] / H, 3),
          "不含一", round(ai["数词m_不含一"] / A, 3), "/", round(hu["数词m_不含一"] / H, 3))
    print("专名/句", {k: (round(ai["专名"][k] / A, 3), round(hu["专名"][k] / H, 3)) for k in ai["专名"]})
    print("专名总次数", ai["专名"], hu["专名"])

    print("\n== 疑问句 ==")
    print("AI:", qa, "设问:", qsa, "真问:", qa - qsa, "反问标记:", qfa, "密度/千句:", p1000s(qa, A))
    print("HU:", qh, "设问:", qsh, "真问:", qh - qsh, "反问标记:", qfh, "密度/千句:", p1000s(qh, H))
    print("HU 疑问句分文件:", dict(qpfh))
    print("-- HU 疑问句明细（句 | 下句开头）--")
    for f_, q, nx in hu["疑问句"]:
        print(f"[{f_}] {q[-38:]} || {nx[:10]}")
    print("-- AI 疑问句明细（句 | 下句开头）--")
    for f_, q, nx in ai["疑问句"]:
        print(f"[{f_}] {q[-38:]} || {nx[:10]}")

    print("\n== 长句 ==")
    for lab, dd in (("AI", ai), ("HU", hu)):
        pool = dd["长句池"]
        print(f"{lab}: ≥40字 {len(pool)} 句 ({pct(len(pool), dd['句子数'])}%), 最长",
              max((L for _, _, L in pool), default=0))
        for f_, s, L in pick_long(pool):
            print(f"[{f_}|{L}字] {s}")

    print("\ncsv ->", csv_path)


if __name__ == "__main__":
    main()
