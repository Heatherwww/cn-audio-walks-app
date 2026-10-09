# 播读字数统计（PY-P018 / guidance v12）：对站稿正文区逐章清洗后计数
# 清洗规则：剔除（P…）来源标记与（此为…）编辑标记等全部圆括号组、Markdown 符号、空白；
# 数字按读法规范化为汉字后计入：四位年份逐字读（1823→一八二三），数量按数值读（116→一百一十六、3.6万→三点六万）。
# 结果仅为估计口径，语速假设见各稿制作备注。
import re, sys, unicodedata

D = "零一二三四五六七八九"

def int2cn(n):
    if n == 0: return "零"
    units = [(100000000, "亿"), (10000, "万"), (1000, "千"), (100, "百"), (10, "十")]
    out, rem = [], n
    for v, u in units:
        q, rem = divmod(rem, v)
        if q: out.append((D[q] if not (v == 10 and q == 1 and not out) else "") + u)
    if rem or not out: out.append(D[rem])
    s = "".join(out)
    s = re.sub("零(?=零)|零+$", "", s) if "零" in s else s
    return s

def norm_numbers(text):
    def repl(m):
        token = m.group(0)
        nxt = text[m.end():m.end()+1]
        if re.fullmatch(r"\d{4}", token) and nxt == "年":
            return "".join(D[int(c)] for c in token)
        if "." in token:
            a, b = token.split(".")
            return int2cn(int(a)) + "点" + "".join(D[int(c)] for c in b)
        return int2cn(int(token))
    return re.sub(r"\d+(?:\.\d+)?", repl, text)

def clean(body):
    body = re.sub("（[^）]*）", "", body)   # 来源标记/编辑标记均为非播读
    body = re.sub(r"\([^)]*\)", "", body)
    body = re.sub(r"[#*>`\-|]", "", body)
    body = norm_numbers(body)
    return body

def count_file(path):
    text = open(path, encoding="utf-8").read()
    lines = text.splitlines()
    chapters, cur, buf = [], None, []
    for ln in lines:
        if re.match(r"^## \d+\.\d+ ", ln):
            if cur: chapters.append((cur, "\n".join(buf)))
            cur, buf = ln[3:].strip(), []
        elif cur and (ln.startswith("## ") or ln.startswith("---")):
            chapters.append((cur, "\n".join(buf))); cur, buf = None, []
        elif cur:
            buf.append(ln)
    if cur: chapters.append((cur, "\n".join(buf)))
    total = 0
    print(f"# {path}")
    for title, body in chapters:
        n = len(re.findall(r"[一-鿿]", clean(body)))
        total += n
        print(f"{title[:2]}\t{n}\t约{n/250:.1f}分钟")
    print(f"合计\t{total}\t约{total/250:.1f}分钟\n")
    return total

if __name__ == "__main__":
    grand = sum(count_file(p) for p in sys.argv[1:])
    print(f"全线合计 {grand} 字，约 {grand/250:.1f} 分钟（250字/分钟，估计）")
