# 逐条复核 plates/ 图版授权元数据（对应 parent-review-20260924 交付要求）
import json, os, re, hashlib, html

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLATES = os.path.join(BASE, "plates")

rows = {}

# batch1: 原始 Commons API 返回
with open(os.path.join(PLATES, "imageinfo.json"), encoding="utf-8") as f:
    data = json.load(f)
for page in data["query"]["pages"].values():
    title = page["title"].replace("File:", "")
    info = page["imageinfo"][0]
    em = info["extmetadata"]
    rows[title] = {
        "artist": html.unescape(re.sub("<[^>]+>", "", em["Artist"]["value"])),
        "license": em["LicenseShortName"]["value"],
        "datetime_original": em.get("DateTimeOriginal", {}).get("value", "?"),
        "upload": info["timestamp"],
        "url": info["descriptionurl"],
    }

# batch2: 精简存档
with open(os.path.join(PLATES, "imageinfo-20260922-batch2.json"), encoding="utf-8") as f:
    data2 = json.load(f)
for title, info in data2.items():
    rows[title] = {
        "artist": html.unescape(re.sub("<[^>]+>", "", info["artist"])),
        "license": info["license"],
        "datetime_original": info["datetime"],
        "upload": info["datetime"],
        "url": info["url"],
    }

# 对照磁盘文件 + sha256
print(f"{'文件':<46} {'作者':<16} {'授权':<12} {'拍摄日期':<12} sha256前12")
disk = sorted(f for f in os.listdir(PLATES) if f.startswith("img-") and f.endswith(".jpg"))
missing_meta = []
for fn in disk:
    key = fn[4:]  # 去掉 img- 前缀
    h = hashlib.sha256(open(os.path.join(PLATES, fn), "rb").read()).hexdigest()[:12]
    meta = rows.get(key)
    if not meta:
        missing_meta.append(fn)
        print(f"{fn:<46} {'**无元数据**':<16} {'':<12} {'':<12} {h}")
    else:
        print(f"{key:<46} {meta['artist']:<16} {meta['license']:<12} {meta['datetime_original']:<12} {h}")
print(f"\n磁盘jpg总数: {len(disk)}；元数据条目: {len(rows)}；缺元数据: {len(missing_meta)}")
bad = [k for k, v in rows.items() if v["artist"] != "Patrick20242023" or v["license"] != "CC BY-SA 4.0"]
print("作者/授权异常条目:", bad if bad else "无（全部 Patrick20242023 / CC BY-SA 4.0）")
