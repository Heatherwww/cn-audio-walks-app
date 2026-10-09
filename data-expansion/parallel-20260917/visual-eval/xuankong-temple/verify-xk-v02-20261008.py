# visual-eval 独立复算：xuankong-temple map v02（2026-10-08）
# 输入均为只读：layout v02 json、四态QA json、geo-20260922 原始快照
import json, math, os

ROOT = r"C:\Users\heather.wang\Documents\cn rivers"
LAY = os.path.join(ROOT, r"data-expansion\parallel-20260917\research\xuankong-temple\map-20260922\route-layout-proposal-xuankong-20261008-v02.json")
QA_DIR = os.path.join(ROOT, r"data-expansion\parallel-20260917\research\xuankong-temple\map-20260922\overlay-preview-20261008")
GEO = os.path.join(ROOT, r"data-expansion\parallel-20260917\research\xuankong-temple\geo-20260922")

TEMPLE = (39.6596954, 113.7079908)
M_LAT, M_LON, LK = 111195.0, 85603.3, 0.625  # 声明投影常量

def hav(a, b):
    R = 6371000.0
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = p2 - p1, math.radians(b[1] - a[1])
    h = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(h))

def equirect_m(latlon):
    return ((latlon[1]-TEMPLE[1])*M_LON, (latlon[0]-TEMPLE[0])*M_LAT)

def dist_pt_seg(px, py, ax, ay, bx, by):
    dx, dy = bx-ax, by-ay
    L2 = dx*dx + dy*dy
    t = 0 if L2 == 0 else max(0, min(1, ((px-ax)*dx + (py-ay)*dy)/L2))
    return math.hypot(px-(ax+t*dx), py-(ay+t*dy))

lay = json.load(open(LAY, encoding="utf-8"))["xuankong-temple"]
print("== 1. stopsXy 由锚点复算（layout单位 = m*0.625） ==")
anchors = {0: (39.659804, 113.708208), 1: (39.6612764, 113.7092257), 2: TEMPLE, 3: TEMPLE}
for i, xy in enumerate(lay["stopsXy"]):
    ex, ey = equirect_m(anchors[i])
    print(f"  站{i+1}: 声明{xy} vs 复算({ex*LK:.2f},{-ey*LK:.2f})  dx={xy[0]-ex*LK:+.3f} dy={xy[1]-(-ey*LK):+.3f}")

print("== 2. 寺点->最近崖线线段距离（layout cliff几何） ==")
best = None
for wy in lay["features"]["cliff"]:
    for i in range(len(wy)-1):
        d = dist_pt_seg(0, 0, wy[i][0], wy[i][1], wy[i+1][0], wy[i+1][1])
        if best is None or d < best: best = d
print(f"  最近线段距离 = {best:.2f} layout = {best/LK:.1f} m（QA nearestSegDistLayout=14 -> {14/LK:.1f} m；map-data 约22m）")

print("== 3. 恒山隧道 way 1316287390 节点平均质心 ==")
core = json.load(open(os.path.join(GEO, "overpass-core-400m.json"), encoding="utf-8"))
nodes = {e["id"]: (e["lat"], e["lon"]) for e in core["elements"] if e["type"] == "node"}
tun = [e for e in core["elements"] if e.get("type") == "way" and e.get("id") == 1316287390][0]
pts = [(g["lat"], g["lon"]) for g in tun["geometry"]] if "geometry" in tun else [nodes[n] for n in tun["nodes"]]
clat = sum(p[0] for p in pts)/len(pts); clon = sum(p[1] for p in pts)/len(pts)
print(f"  （geometry条目数={len(pts)}，首末点{'相同' if pts[0]==pts[-1] else '不同'}）")
print(f"  节点数={len(pts)} 平均质心=({clat:.8f},{clon:.8f})（map-data: 39.65956294,113.71192122）")
print(f"  距寺点 haversine = {hav(TEMPLE,(clat,clon)):.1f} m（map-data 约337m）")
bc = (39.6591462, 113.712213)
print(f"  对照bbox-center {bc} -> {hav(TEMPLE,bc):.1f} m（约366m，另一算法记录不并列）")

print("== 4. 谷底footway way 587459638 中心/最近点 ==")
fw = json.load(open(os.path.join(GEO, "overpass-footways-800m.json"), encoding="utf-8"))
fnodes = {e["id"]: (e["lat"], e["lon"]) for e in fw["elements"] if e["type"] == "node"}
way = [e for e in fw["elements"] if e.get("type") == "way" and e.get("id") == 587459638][0]
wps = [(g["lat"], g["lon"]) for g in way["geometry"]] if "geometry" in way else [fnodes[n] for n in way["nodes"]]
flat = sum(p[0] for p in wps)/len(wps); flon = sum(p[1] for p in wps)/len(wps)
tx, ty = equirect_m(TEMPLE)
mind = min(dist_pt_seg(0, 0, *equirect_m(wps[i])[::-1], *equirect_m(wps[i+1])[::-1]) for i in range(len(wps)-1))
print(f"  中心=({flat:.6f},{flon:.6f})（decoded: 39.659804,113.708208） 中心距寺 {hav(TEMPLE,(flat,flon)):.1f} m（约22m）")
print(f"  逐段最近距离 = {mind:.1f} m（约12m；decoded minDistToTemple=12）")

print("== 5. 其余距离复算（haversine） ==")
checks = [
    ("toll_booth候选", (39.6612764, 113.7092257), 205),
    ("寺北停车场①", (39.6621222, 113.7070714), 281),
    ("寺东厕所", (39.6600542, 113.7096102), 144),
    ("恒山水库质心", (39.6522149, 113.711834), 894),
    ("Wikidata Q1276887", (39.6595566, 113.7083634), 35),
    ("维基条目坐标", (39.6658333, 113.705), 729),
    ("崖线质心", (39.6598386, 113.7082142), 25),
]
for name, pt, ref in checks:
    print(f"  {name}: {hav(TEMPLE, pt):.1f} m（map-data 约{ref}m）")

print("== 6. geoFit/比例尺复算 ==")
gf = lay["geoFit"]; W_ = gf["maxX"]-gf["minX"]; H_ = gf["maxY"]-gf["minY"]
print(f"  窗口 {W_:.1f} x {H_:.1f} layout单位")
for cssW in (390, 375):
    s = min(cssW/W_, 250/H_ * (cssW/390 if cssW==375 else 1))
    # 375 cssH未知于此处，先按宽度约束试
for cssW, cssH in ((390, 250.0), (375, 241.26059322033905)):
    s = min(cssW/W_, cssH/H_)
    print(f"  cssW={cssW}: fit scale={s:.5f}；绑定约束={'宽' if cssW/W_<cssH/H_ else '高'}；50m zoom2 = {50*LK*s*2:.2f} px（QA: {'85.8' if cssW==390 else '82.8'}）")

print("== 7. 四态碰撞独立全对复算（叠层标签矩形按10px/全角字估算，含引线/chrome） ==")
CJK = {"登临入口（以现场为准）": 11*10, "寺下·终点（以现场为准）": 11*10+5, "崖壁": 2*10}
def rect_hit(a, b): return not (a["x1"] < b["x0"] or a["x0"] > b["x1"] or a["y1"] < b["y0"] or a["y0"] > b["y1"])
def rect_disc(r, d): return not (r["x1"] < d["x"]-d["r"]-2 or r["x0"] > d["x"]+d["r"]+2 or r["y1"] < d["y"]-d["r"]-2 or r["y0"] > d["y"]+d["r"]+2)
for fn, W, H, fit_s in (("proposal-v02-390-default.json",390,250,None),("proposal-v02-375-default.json",375,241.2606,None),
                        ("proposal-v02-390-zoom2-cluster.json",390,250,None),("proposal-v02-375-zoom2-cluster.json",375,241.2606,None)):
    q = json.load(open(os.path.join(QA_DIR, fn), encoding="utf-8"))["qa"]
    mv = q["mapView"]
    toScr = lambda x, y: (mv["ox"] + x*mv["scale"], mv["oy"] + y*mv["scale"])
    discs = []
    for d in q["geoDebug"]["discs"]:
        sx, sy = toScr(d["x"], d["y"]); discs.append({"x": sx, "y": sy, "r": d["rOuter"]*mv["scale"]})
    labels = []
    for l in q["geoDebug"]["labels"]:
        x0, y0 = toScr(l["x0"], l["y0"]); x1, y1 = toScr(l["x1"], l["y1"])
        labels.append({"x0": x0, "y0": y0, "x1": x1, "y1": y1, "t": l["t"]})
    leaders = []
    for a in q["overlay"]["pendingAnnotations"]:
        tw = CJK[a["text"]]
        rr = {"x0": a["x"]-tw/2-2, "y0": a["y"]-7, "x1": a["x"]+tw/2+2, "y1": a["y"]+7, "t": a["text"]}
        labels.append(rr)
        # 重建锚点：寺下->寺盘；登临入口->真位虚线圈
        if a["index"] == 3:
            own = min(q["geoDebug"]["discs"], key=lambda d: (d["x"]*mv["scale"]+mv["ox"]-a["x"])**2+(d["y"]*mv["scale"]+mv["oy"]-a["y"])**2)
            ox, oy = toScr(own["x"], own["y"]); orr = own["rOuter"]*mv["scale"]
        else:
            tx, ty = (66.07-(-109))*(W/W_ if W/W_<H/H_ else H/H_), (-109.87-(-145.3))*(W/W_ if W/W_<H/H_ else H/H_)
            # toCanvas: fit=(x-minX)*s? 验证：默认态 scale=1 ox=oy=0 时 ring=(240.30,48.63)
            s = min(W/W_, H/H_)
            ox, oy = toScr((66.07-gf["minX"])*s, (-109.87-gf["minY"])*s); orr = 6
            discs.append({"x": ox, "y": oy, "r": 6})
        dist = math.hypot(a["x"]-ox, a["y"]-oy)
        if dist > orr+9:
            ux, uy = (a["x"]-ox)/dist, (a["y"]-oy)/dist
            leaders.append({"ax": ox+ux*(orr+1), "ay": oy+uy*(orr+1), "bx": a["x"], "by": a["y"], "t": a["text"], "own": (round(ox,1), round(oy,1))})
    for c in q["overlay"]["cliffLabels"]:
        tw = CJK[c["text"]]
        labels.append({"x0": c["x"]-tw/2-2, "y0": c["y"]-7, "x1": c["x"]+tw/2+2, "y1": c["y"]+7, "t": c["text"]})
    fit = min(W/W_, H/H_)
    chrome = [{"x0": W-48, "y0": 12, "x1": W-12, "y1": 48, "t": "compass-zone"},
              {"x0": 8, "y0": H-26, "x1": 8+100*0.625*fit+40, "y1": H-8, "t": "scale-zone"}]
    hits = []
    for i in range(len(labels)):
        for j in range(i+1, len(labels)):
            if rect_hit(labels[i], labels[j]): hits.append(("label-label", labels[i]["t"], labels[j]["t"]))
    for r in labels:
        for d in discs:
            if rect_disc(r, d): hits.append(("label-disc", r["t"], f"disc@{d['x']:.0f},{d['y']:.0f}"))
        for c in chrome:
            if rect_hit(r, c): hits.append(("label-chrome", r["t"], c["t"]))
    for i in range(len(discs)):
        for j in range(i+1, len(discs)):
            if math.hypot(discs[i]["x"]-discs[j]["x"], discs[i]["y"]-discs[j]["y"]) < discs[i]["r"]+discs[j]["r"]+2:
                hits.append(("disc-disc", i, j))
    for L in leaders:
        for d in discs:
            if (round(d["x"],1), round(d["y"],1)) == L["own"]: continue
            if dist_pt_seg(d["x"], d["y"], L["ax"], L["ay"], L["bx"], L["by"]) <= d["r"]+1: hits.append(("leader-disc", L["t"]))
        for r in labels:
            if r["t"] == L["t"]: continue
            for s_ in range(13):
                px = L["ax"]+(L["bx"]-L["ax"])*s_/12; py = L["ay"]+(L["by"]-L["ay"])*s_/12
                if r["x0"] < px < r["x1"] and r["y0"] < py < r["y1"]: hits.append(("leader-label", L["t"], r["t"])); break
    # 视口裁切
    clip = [r["t"] for r in labels if r["x0"] < 2 or r["x1"] > W-2 or r["y0"] < 2 or r["y1"] > H-2]
    print(f"  {fn}: labels={len(labels)} discs={len(discs)} leaders={len(leaders)} 碰撞={hits} 视口外={clip} | QA: pairsChecked={q['overlay']['collision']['pairsChecked']} collisions={q['overlay']['collision']['collisions']}")

print("== 8. 图例溢出/重叠 ==")
q0 = json.load(open(os.path.join(QA_DIR, "proposal-v02-390-default.json"), encoding="utf-8"))["qa"]
rs = q0["overlay"]["legend"]["rects"]
for i in range(len(rs)):
    for j in range(i+1, len(rs)):
        if rect_hit(rs[i], rs[j]): print("  图例行间重叠!", rs[i]["t"], rs[j]["t"])
print(f"  maxX1={q0['overlay']['legend']['maxX1']} (<373) rowOverflow={q0['overlay']['legend']['rowOverflow']}")
print("完毕。")
