# -*- coding: utf-8 -*-
# sources-20261008-v07.json -> sources-20261009-v08.json
# B8 开核单元：新增 A37 / JC59 / JC60；B8 -> resolved。详见 research-b8-suyue-20261009-v01.md
import json, io, os

base = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(base, "sources-20261008-v07.json")
dst = os.path.join(base, "sources-20261009-v08.json")

with io.open(src, encoding="utf-8") as f:
    data = json.load(f)

data["version"] = "20261009-v08"
data["compiledAt"] = "2026-10-09"
data["method"] = ("v08：B8开核单元。新增A37（央视新闻客户端2025-05-02'文化中国行丨一眼千年 在晋祠赏宝藏古建'报道：荆楚网/腾讯/搜狐/网易四转载页主线程实开全文逐字一致+央视网视频页确认+客户端原文直链存在性确认）/JC59/JC60；bibliographyLeads B8->resolved。详见research-b8-suyue-20261009-v01.md（含全部失败渠道记录）")

ids = {s["id"] for s in data["sources"]}
assert "A37" not in ids
data["sources"].append({
    "id": "A37",
    "title": "央视新闻客户端《文化中国行丨一眼千年 在晋祠赏宝藏古建》2025-05-02 19:16（CCTV-13《新闻直播间》2025-05-02 18:21同日报道'文化中国行 晋祠：跨越千年的中国古建博物馆'）",
    "url": "https://news.qq.com/rain/a/20250502A05UQB00",
    "accessDate": "2026-10-09",
    "note": "主线程实开四个转载页全文逐字一致：腾讯（本URL，2025-05-02）、荆楚网m.cnhubei.com/content/2025-05/02/content_19149149.html（2025-05-02，页首署名'央视新闻客户端2025-05-02 19:16'并带原文直链content-static.cctvnews.cctv.com/snow-book item_id=17891720378865809577，原页为JS壳服务器端无正文）、搜狐sohu.com/a/891602810_121620820（2025-05-03）、网易163.com/dy/article/JUJ054HT0514R9KQ.html（文尾标'（央视）'）；今日头条镜像JS渲染墙未开（DDG快照摘要一致）。央视网视频页tv.cctv.com/2025/05/02/VIDEB8zhZkTySEEFJigJfDly250502.shtml实开确认《新闻直播间》2025-05-02 18:21播出同一报道（来源：央视网）。苏悦引语逐字：'根据圣母座背后墨书题记的记载，可以考证完成于北宋元祐二年1087年之前'（语境承'43尊宋代彩绘泥塑'句，主语为殿内彩塑）。同篇另含：于灏（太原市文物保护研究院副院长）'98座古建筑（宋金元明清民国）'表态；盘龙'分段雕刻榫卯拼接'媒体描述；'距今857年历史的献殿'（≈1168）；'树龄已有3000年的周柏'与'最早的立交桥的雏形'宣传口径（不采用）。详见research-b8-suyue-20261009-v01.md"
})

cids = {c["id"] for c in data["claims"]}
assert "JC59" not in cids and "JC60" not in cids
data["claims"].append({
    "id": "JC59",
    "claim": "苏悦（晋祠博物馆公众接待部副主任）经央视2025-05-02报道表态：根据圣母座背后墨书题记的记载，（殿内彩塑）可以考证完成于北宋元祐二年1087年之前",
    "sources": ["A37"],
    "evidenceClass": "现代馆方人员媒体表态（主流媒体转述，姓名+职务+日期可归属）",
    "status": "verified_media_statement（与学术层A34/A36题记录文互洽；不替代题记原文与学术录文；5.2/5.3辅助归属候选，入稿与否交父代理，本轮不改稿）"
})
data["claims"].append({
    "id": "JC60",
    "claim": "于灏（太原市文物保护研究院副院长）经同一央视报道表态：晋祠包含宋、金、元、明、清、民国时期的98座古建筑",
    "sources": ["A37"],
    "evidenceClass": "现代文保机构人员媒体表态",
    "status": "noted（备参；现稿未使用建筑总数，不入正文）"
})

b8 = [b for b in data["bibliographyLeads"] if b["id"] == "B8"]
assert len(b8) == 1
b8[0]["status"] = "resolved（2026-10-09主线程开核升格为A37：荆楚网/腾讯/搜狐/网易四转载页全文逐字一致+央视网视频页确认+客户端原文直链存在性确认；可作5.2/5.3辅助归属，入稿交父代理）"

with io.open(dst, "w", encoding="utf-8", newline="\n") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
    f.write("\n")

print("sources:", len(data["sources"]), "claims:", len(data["claims"]),
      "conflicts:", len(data["conflicts"]), "pending:", len(data["pendingFacts"]),
      "biblio:", len(data["bibliographyLeads"]))
print("written:", dst)
