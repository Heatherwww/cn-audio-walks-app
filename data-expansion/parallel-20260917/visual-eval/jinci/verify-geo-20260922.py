# visual-eval 独立复算脚本（只读 site-jinci 原始文件，不写任何被评目录）
# 目的：从 OSM 原始 JSON 独立复算 map-data-jinci-20260922-v01 的几何断言
import json, math, os, sys

BASE = r"C:\Users\heather.wang\Documents\cn rivers\data-expansion\parallel-20260917\site-jinci\jinci\geo-20260922"

def load(name):
    with open(os.path.join(BASE, name), encoding="utf-8") as f:
        return json.load(f)

def hav(lat1, lon1, lat2, lon2):
    R = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1); dl = math.radians(lon2 - lon1)
    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(a))

print("=== 1. overpass-named.json：命名要素计数与锚点坐标核对 ===")
named = load("overpass-named.json")
els = named.get("elements", [])
named_els = [e for e in els if "tags" in e and "name" in e["tags"]]
print("osm_base:", named.get("osm3s", {}).get("timestamp_osm_base"))
print("elements 总数:", len(els), " 含 name 的要素数:", len(named_els), "（包称88项）")

by_id = {}
for e in els:
    by_id[(e["type"], e["id"])] = e

def center_of(e):
    if "center" in e: return e["center"]["lat"], e["center"]["lon"]
    if e["type"] == "node": return e["lat"], e["lon"]
    return None

claims_named = [
    ("way", 1324672837, "水镜台", (37.7080964, 112.4356736)),
    ("way", 1326248357, "会仙桥", (37.7083036, 112.4353311)),
    ("way", 253554922,  "对越坊", (37.7084652, 112.4350886)),
    ("way", 253554978,  "献殿",   (37.7085270, 112.4349889)),
    ("way", 253554693,  "鱼沼飞梁(桥)", (37.7086601, 112.4347624)),
    ("way", 1149304484, "鱼沼(沼)", (37.7086601, 112.4347624)),
    ("way", 253550545,  "圣母殿", (37.7087925, 112.4345481)),
    ("node", 10692043038, "周柏", (37.7089358, 112.4348280)),
    ("way", 253554558,  "难老泉", (37.7083602, 112.4343068)),
    ("way", 255638160,  "难老泉亭", (37.7083602, 112.4343068)),
    ("way", 255638022,  "水母楼", (37.7084239, 112.4341688)),
    ("relation", 18173327, "金人台", (37.7083926, 112.4352088)),
]
for t, i, nm, claimed in claims_named:
    e = by_id.get((t, i))
    if not e:
        print(f"  {nm} {t}/{i}: 未在 named 结果中找到")
        continue
    c = center_of(e)
    tags = e.get("tags", {})
    d = hav(c[0], c[1], claimed[0], claimed[1]) if c else None
    print(f"  {nm} {t}/{i}: raw=({c[0]:.7f},{c[1]:.7f}) 与包值差 {d:.2f}m | name={tags.get('name')} 关键tag=" +
          ",".join(f"{k}={v}" for k, v in tags.items() if k in ("amenity","man_made","ceremonial_gate","natural","building","highway","access","water","layer","refitted","denotation")))

print()
print("=== 2. gates-transport：入口/出口/惠远门/西南门/停车场 ===")
gates = load("overpass-gates-transport.json")
print("osm_base:", gates.get("osm3s", {}).get("timestamp_osm_base"), " elements:", len(gates.get("elements", [])))
g_by_id = {(e["type"], e["id"]): e for e in gates.get("elements", [])}
for t, i, nm in [("node", 2613156601, "东入口 entrance=main"),
                 ("node", 2613146328, "南 exit"),
                 ("node", 2594682295, "惠远门"),
                 ("way", 255640709, "西南门"),
                 ("way", 256927093, "停车场A"),
                 ("way", 256926672, "停车场B"),
                 ("way", 256926673, "停车场C")]:
    e = g_by_id.get((t, i))
    if not e:
        print(f"  {nm} {t}/{i}: 未找到"); continue
    c = center_of(e)
    tags = e.get("tags", {})
    print(f"  {nm} {t}/{i}: ({c[0]:.7f},{c[1]:.7f}) tags=" +
          ",".join(f"{k}={v}" for k, v in tags.items() if k in ("entrance","barrier","locked","amenity","name","building")))

ent = center_of(g_by_id[("node", 2613156601)])
exit_s = center_of(g_by_id[("node", 2613146328)])
print(f"  复算: 东入口→南exit = {hav(*ent,*exit_s):.1f}m（包称230）")
# 西南门 way 255640709 不在 gates-transport，全局搜索所有原始文件
xi = None
for fn in os.listdir(BASE):
    if not fn.endswith(".json"): continue
    try:
        d = load(fn)
    except Exception:
        continue
    for e in (d.get("elements", []) if isinstance(d, dict) else []):
        if e.get("type") == "way" and e.get("id") == 255640709:
            c = center_of(e)
            if c: xi = c; print(f"  西南门 way/255640709 见于 {fn}: ({c[0]:.7f},{c[1]:.7f}) tags={e.get('tags',{})}")
if xi:
    print(f"  复算: 南exit→西南门面心 = {hav(*exit_s,*xi):.1f}m（包称约4）")
else:
    print("  西南门 way/255640709 在任何原始 JSON 中均未找到（包内断言无法由快照支持）")
for wid, claimed in [(256927093, 304), (256926672, 390)]:
    c = center_of(g_by_id[("way", wid)])
    print(f"  复算: 停车场{wid}→东入口 = {hav(*c,*ent):.1f}m（包称{claimed}）")

print()
print("=== 3. bus / entrance-named 零结果核对 ===")
for fn in ["overpass-bus.json", "overpass-entrance-named.json"]:
    d = load(fn)
    print(f"  {fn}: elements={len(d.get('elements', []))}, osm_base={d.get('osm3s', {}).get('timestamp_osm_base')}")

print()
print("=== 4. relations：晋祠 heritage 与晋祠公园 ===")
rel = load("overpass-relations.json")
print("osm_base:", rel.get("osm3s", {}).get("timestamp_osm_base"))
r_by_id = {e["id"]: e for e in rel.get("elements", []) if e["type"] == "relation"}
for rid, nm in [(18173329, "晋祠heritage"), (3398671, "晋祠公园")]:
    e = r_by_id.get(rid)
    if not e: print(f"  relation {rid} 未找到"); continue
    b = e.get("bounds", {})
    c = e.get("center", {})
    print(f"  {nm} r{rid}: center=({c.get('lat')},{c.get('lon')}) bounds=({b.get('minlat')},{b.get('minlon')})-({b.get('maxlat')},{b.get('maxlon')})")
    if b:
        h = hav(b["minlat"], (b["minlon"]+b["maxlon"])/2, b["maxlat"], (b["minlon"]+b["maxlon"])/2)
        w = hav((b["minlat"]+b["maxlat"])/2, b["minlon"], (b["minlat"]+b["maxlat"])/2, b["maxlon"])
        print(f"    bbox尺寸复算: 南北{h:.0f}m × 东西{w:.0f}m（heritage包称约530×420）")
    tags = e.get("tags", {})
    print("    tags:", {k: v for k, v in tags.items() if k in ("historic","heritage","heritage:since","heritage:operator","leisure","name")})
r1, r2 = r_by_id.get(18173329), r_by_id.get(3398671)
# raw relation 无 center 键：包称中心应来自 nominatim，核对之
nom = load("nominatim-jinci.json")
nom_list = nom if isinstance(nom, list) else [nom]
for r in nom_list:
    print(f"  nominatim: {r.get('osm_type')} {r.get('osm_id')} lat={r.get('lat')} lon={r.get('lon')} class={r.get('class')} type={r.get('type')} name={r.get('display_name','')[:40]}")
nom_c = {}
for r in nom_list:
    if r.get("osm_id") in (18173329, 3398671):
        nom_c[r["osm_id"]] = (float(r["lat"]), float(r["lon"]))
c1 = nom_c.get(18173329); c2 = nom_c.get(3398671)
if c1: print(f"  heritage中心: nominatim=({c1[0]},{c1[1]}) vs 包称(37.7081653,112.4349977) 偏差 {hav(*c1,37.7081653,112.4349977):.2f}m")
if c2: print(f"  公园中心: nominatim=({c2[0]},{c2[1]}) vs 包称(37.7046481,112.4405608) 偏差 {hav(*c2,37.7046481,112.4405608):.2f}m")
if c1 and c2:
    print(f"  两中心直线距离复算: {hav(*c1,*c2):.1f}m（包称约626）")
elif r1 and r2:
    b1, b2 = r1["bounds"], r2["bounds"]
    cc1 = ((b1["minlat"]+b1["maxlat"])/2, (b1["minlon"]+b1["maxlon"])/2)
    cc2 = ((b2["minlat"]+b2["maxlat"])/2, (b2["minlon"]+b2["maxlon"])/2)
    print(f"  （用bbox中心）两中心距离: {hav(*cc1,*cc2):.1f}m")

print()
print("=== 5. footways 中心点计数 ===")
fw = load("overpass-footways.json")
print("osm_base:", fw.get("osm3s", {}).get("timestamp_osm_base"), " ways:", len([e for e in fw.get('elements', []) if e['type']=='way']), "（包称196）")

print()
print("=== 6. 核心框步道图论独立重建 ===")
core = load("overpass-core-geom.json")
print("osm_base:", core.get("osm3s", {}).get("timestamp_osm_base"))
ways = [e for e in core.get("elements", []) if e["type"] == "way" and "geometry" in e]
print("核心框内带几何 way 数:", len(ways), "（包称143）")

# 独立建图：节点=唯一坐标点；边=way内相邻点
pt_id = {}
pts = []
parent = []
def pid(lat, lon):
    key = (round(lat, 7), round(lon, 7))
    if key not in pt_id:
        pt_id[key] = len(pts)
        pts.append(key)
        parent.append(len(pts) - 1)
    return pt_id[key]

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]; x = parent[x]
    return x
def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb: parent[ra] = rb

edges = 0
for w in ways:
    g = w["geometry"]
    for i in range(len(g)):
        pid(g[i]["lat"], g[i]["lon"])
    for i in range(len(g)-1):
        a, b = pid(g[i]["lat"], g[i]["lon"]), pid(g[i+1]["lat"], g[i+1]["lon"])
        union(a, b); edges += 1

from collections import Counter
comp = Counter(find(i) for i in range(len(pts)))
big_root, big_size = comp.most_common(1)[0]
print("独立重建: 唯一节点数 =", len(pts), "（包称446）; 最大连通分量 =", big_size, "（包称376）; 分量数 =", len(comp))

# 锚点 snap 到最大分量最近节点
anchors = {
    "entrance_main": (37.7077102, 112.4364546),
    "水镜台": (37.7080964, 112.4356736),
    "会仙桥": (37.7083036, 112.4353311),
    "金人台": (37.7083926, 112.4352088),
    "对越坊": (37.7084652, 112.4350886),
    "献殿": (37.7085270, 112.4349889),
    "鱼沼飞梁": (37.7086601, 112.4347624),
    "圣母殿": (37.7087925, 112.4345481),
    "周柏": (37.7089358, 112.4348280),
    "难老泉亭": (37.7083602, 112.4343068),
    "水母楼": (37.7084239, 112.4341688),
    "exit_south": (37.7059411, 112.4351001),
    "惠远门": None,
}
gates2 = load("overpass-gates-transport.json")
g2 = {(e["type"], e["id"]): e for e in gates2.get("elements", [])}
hy = g2.get(("node", 2594682295))
if hy: anchors["惠远门"] = (hy["lat"], hy["lon"])

claimed_snap = {"entrance_main":0.0,"水镜台":10.9,"会仙桥":1.6,"金人台":6.9,"对越坊":0.9,"献殿":5.7,
                "鱼沼飞梁":0.1,"圣母殿":12.8,"周柏":2.7,"难老泉亭":6.6,"水母楼":11.0,"exit_south":32.4,"惠远门":32.9}
big_pts = [pts[i] for i in range(len(pts)) if find(i) == big_root]
for nm, coord in anchors.items():
    if coord is None: continue
    best = min(hav(coord[0], coord[1], p[0], p[1]) for p in big_pts)
    print(f"  snap {nm}: 复算 {best:.1f}m vs 包称 {claimed_snap[nm]}")

print()
print("=== 7. 直线距离全量复算（haversine） ===")
segs = [
    ("东入口","水镜台",81), ("水镜台","会仙桥",38), ("会仙桥","金人台",15), ("金人台","对越坊",13),
    ("对越坊","献殿",11), ("献殿","鱼沼飞梁",25), ("鱼沼飞梁","圣母殿",24), ("圣母殿","周柏",29),
    ("圣母殿","难老泉亭",53), ("献殿","难老泉亭",63), ("难老泉亭","水母楼",14), ("东入口","exit_south",230),
]
for a, b, claimed in segs:
    ca, cb = anchors.get(a) or (ent if a=="东入口" else None), anchors.get(b)
    if a == "东入口": ca = ent
    d = hav(*ca, *cb)
    print(f"  {a}→{b}: 复算 {d:.1f}m vs 包称 {claimed}m  (差 {d-claimed:+.1f})")

print()
print("=== 8. 中轴单调性 ===")
chain = [("东入口",112.4364546,37.7077102),("水镜台",112.4356736,37.7080964),("会仙桥",112.4353311,37.7083036),
         ("金人台",112.4352088,37.7083926),("对越坊",112.4350886,37.7084652),("献殿",112.4349889,37.7085270),
         ("鱼沼飞梁",112.4347624,37.7086601),("圣母殿",112.4345481,37.7087925),("难老泉",112.4343068,37.7083602),
         ("水母楼",112.4341688,37.7084239)]
mono = all(chain[i][1] > chain[i+1][1] for i in range(7))  # 入口→圣母殿
print("入口→圣母殿经度单调递减:", mono, "; 难老泉/水母楼在圣母殿西南:",
      chain[8][1] < chain[7][1] and chain[8][2] < chain[7][2], chain[9][1] < chain[7][1] and chain[9][2] < chain[7][2])
print("纬度沿轴变化:", chain[0][2], "→", chain[7][2])

print()
print("=== 9. nominatim ===")
nom = load("nominatim-jinci.json")
if isinstance(nom, list):
    for r in nom[:3]:
        print("  ", r.get("type"), r.get("osm_type"), r.get("osm_id"), r.get("display_name", "")[:60], r.get("class"), r.get("category") or r.get("type"))
else:
    print("  keys:", list(nom.keys())[:10])
