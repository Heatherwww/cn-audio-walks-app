# 清洗后播读字数统计（JC-P010 时长口径）
# 口径：仅计 "## 正文" 区各章正文；去除【A数字】来源标记；
# 阿拉伯数字按逐字读法展开（每个数字 1 字，小数点作"点"1 字）；
# 不计标点、空白、拉丁字母。语速假设：约 240 字/分钟。
import re, sys, glob, os

def clean_count(text):
    text = re.sub(r"【[^】]*】", "", text)          # 来源标记
    n = 0
    for ch in text:
        if "一" <= ch <= "鿿":
            n += 1
        elif ch.isdigit():
            n += 1
        elif ch == ".":
            n += 1  # 小数点读"点"
    return n

def chapters(path):
    s = open(path, encoding="utf-8").read()
    m = re.search(r"^## 正文\s*$(.*?)^## ", s, re.S | re.M)
    if not m:
        return []
    body = m.group(1)
    parts = re.split(r"^### ", body, flags=re.M)
    out = []
    for p in parts[1:]:
        title = p.splitlines()[0].strip()
        cid = title.split()[0]
        out.append((cid, title, clean_count(p)))
    return out

total = 0
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "jinci-station?-20261006-v03.md"))):
    print("==", os.path.basename(f))
    for cid, title, n in chapters(f):
        total += n
        print(f"  {cid:5s} {n:5d} 字  ~{n/240:.1f} 分钟   {title}")
print("TOTAL", total, "字  ~%.1f 分钟" % (total / 240))
