import json, os, time, urllib.parse, urllib.request

BASE = r"C:\Users\heather.wang\Documents\cn rivers\data-expansion\parallel-20260917\site-shuanglin\shuanglin-temple"
TITLES = [
    "File:平遥双林寺罗汉殿殿内塑像.jpg",
    "File:平遥双林寺武圣殿殿内塑像.jpg",
    "File:平遥双林寺土地殿殿内塑像.jpg",
    "File:平遥双林寺天王殿弥勒左侧塑像.jpg",
    "File:平遥双林寺天王殿背面.jpg",
    "File:平遥双林寺天王殿右侧天王.jpg",
    "File:平遥双林寺菩萨殿二十六臂观音菩萨.jpg",
    "File:平遥双林寺菩萨殿二十六臂观音座下方龙.jpg",
    "File:平遥双林寺释迦殿南壁观音塑像.jpg",
    "File:平遥双林寺千佛殿自在观音仰视视角.jpg",
    "File:平遥双林寺千佛殿自在观音左侧韦陀特写.jpg",
    "File:平遥双林寺天王殿最左侧金刚正面特写.jpg",
    "File:平遥双林寺菩萨殿北壁右侧塑像.jpg",
]
UA = {"User-Agent": "research-bot/1.0 (contact: local)"}
out_meta = {}
for t in TITLES:
    q = urllib.parse.urlencode({
        "action": "query", "titles": t, "prop": "imageinfo",
        "iiprop": "url|size|extmetadata", "iiurlwidth": "1024", "format": "json"})
    req = urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        d = json.load(r)
    page = next(iter(d["query"]["pages"].values()))
    ii = page["imageinfo"][0]
    short = t[len("File:"):]
    dest = os.path.join(BASE, "plates", "img-" + short)
    req2 = urllib.request.Request(ii["thumburl"], headers=UA)
    with urllib.request.urlopen(req2, timeout=60) as r, open(dest, "wb") as f:
        f.write(r.read())
    em = ii.get("extmetadata", {})
    out_meta[short] = {
        "thumburl": ii["thumburl"], "url": ii["url"], "width": ii["width"], "height": ii["height"],
        "artist": em.get("Artist", {}).get("value", ""), "license": em.get("LicenseShortName", {}).get("value", ""),
        "datetime": em.get("DateTime", {}).get("value", ""),
        "saved_as": "plates/img-" + short,
    }
    print("OK", short, ii["width"], "x", ii["height"])
    time.sleep(1)
with open(os.path.join(BASE, "plates", "imageinfo-20260922-batch2.json"), "w", encoding="utf-8") as f:
    json.dump(out_meta, f, ensure_ascii=False, indent=2)
print("meta saved:", len(out_meta))
