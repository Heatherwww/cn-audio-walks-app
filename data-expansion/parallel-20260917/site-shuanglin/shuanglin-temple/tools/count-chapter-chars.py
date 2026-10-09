# 逐章口播字数复算（口径：去空白与[SL#]标记、含标点；标题行去括号元数据）
import re, sys

def chapters(path):
    text = open(path, encoding="utf-8").read()
    parts = re.split(r"(?m)^## (C\d\d) ", text)
    # parts[0] 为稿头；之后成对 (章号, 章内容)
    out = []
    for i in range(1, len(parts), 2):
        cid = parts[i]
        body = parts[i + 1]
        # 到下一个 ## 或文档尾（split已保证 body 只含本章）
        lines = body.splitlines()
        title_meta = lines[0]  # 如 "到达：一座像城堡的寺（S0｜必听｜…）"
        title = re.sub(r"（.*?）", "", title_meta).strip()
        body_lines = []
        for l in lines[1:]:
            if l.startswith("## ") or l.startswith("---"):
                break
            if l.strip():
                body_lines.append(l)
        yield cid, title, body_lines

def clean(s):
    s = re.sub(r"\[SL\d+\]", "", s)
    s = re.sub(r"\s", "", s)
    return s

def main(path):
    total = 0
    for cid, title, body_lines in chapters(path):
        spoken = title + "".join(body_lines)
        n = len(clean(spoken))
        n_notitle = len(clean("".join(body_lines)))
        total += n
        print(f"{cid}\t含标题 {n}\t不含标题 {n_notitle}\t÷250={n/250:.2f} 分钟")
    print(f"合计（含标题） {total} 字 ≈ {total/250:.1f} 分钟")

if __name__ == "__main__":
    main(sys.argv[1])
