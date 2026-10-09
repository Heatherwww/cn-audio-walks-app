# visual-eval 独立复算：datong-city 地图提案 v05（20261008批）
# 只读脚本：不写任何文件，仅 stdout 输出
import json, math, sys

BASE = r"C:/Users/heather.wang/Documents/cn rivers"
PREV = BASE + "/data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20261008"
PREV22 = BASE + "/data-expansion/parallel-20260917/writing/datong-city/map-proposal-20260921/overlay-preview-20260922"
ORIG_LAYOUT = BASE + "/data-expansion/longrun-20260915/datong-city/map-source/route-layout-proposal-20260916.json"

ok = fail = 0
def chk(name, cond, detail=""):
    global ok, fail
    s = "OK " if cond else "FAIL"
    if cond: ok += 1
    else: fail += 1
    print(f"[{s}] {name} {detail}")

def dist(a, b):
    return math.hypot(a[0]-b[0], a[1]-b[1])

# ---------- 1. 派生 layout 逐点比对 ----------
d = json.load(open(PREV + "/route-layout-derived-20261008-v05.json", encoding="utf-8"))
o_wrap = json.load(open(ORIG_LAYOUT, encoding="utf-8"))
o = o_wrap["datong-city"]
chk("derived.features.routeLegs==2", len(d["features"].get("routeLegs", [])) == 2)
chk("derived.features.referenceLegs==2", len(d["features"].get("referenceLegs", [])) == 2)
legs_o = o["features"]["routeLegs"]
# 分组映射：derived routeLegs 应为原 leg3/leg4，referenceLegs 应为原 leg1/leg2
same_leg3 = json.dumps(d["features"]["routeLegs"][0], sort_keys=True) == json.dumps(legs_o[2], sort_keys=True)
same_leg4 = json.dumps(d["features"]["routeLegs"][1], sort_keys=True) == json.dumps(legs_o[3], sort_keys=True)
same_leg1 = json.dumps(d["features"]["referenceLegs"][0], sort_keys=True) == json.dumps(legs_o[0], sort_keys=True)
same_leg2 = json.dumps(d["features"]["referenceLegs"][1], sort_keys=True) == json.dumps(legs_o[1], sort_keys=True)
chk("routeLegs[0]==orig leg3 逐点一致", same_leg3)
chk("routeLegs[1]==orig leg4 逐点一致", same_leg4)
chk("referenceLegs[0]==orig leg1 逐点一致", same_leg1)
chk("referenceLegs[1]==orig leg2 逐点一致", same_leg2)
chk("geoFit 一致", json.dumps(d.get("geoFit"), sort_keys=True) == json.dumps(o.get("geoFit"), sort_keys=True))
# 其余键一致性（features 内除 routeLegs/referenceLegs；顶层除 features/legEvidenceNote）
fo = {k: v for k, v in o["features"].items() if k != "routeLegs"}
fd = {k: v for k, v in d["features"].items() if k not in ("routeLegs", "referenceLegs")}
new_f = set(fd) - set(fo); miss_f = set(fo) - set(fd)
diff_f = [k for k in set(fo) & set(fd) if json.dumps(fo[k], sort_keys=True) != json.dumps(fd[k], sort_keys=True)]
print("  features 新增键:", sorted(new_f), "缺失键:", sorted(miss_f), "值不同键:", sorted(diff_f))
ko = {k: v for k, v in o.items() if k != "features"}
kd = {k: v for k, v in d.items() if k not in ("features", "legEvidenceNote")}
new_keys = set(kd) - set(ko)
missing_keys = set(ko) - set(kd)
diff_keys = [k for k in set(ko) & set(kd) if json.dumps(ko[k], sort_keys=True) != json.dumps(kd[k], sort_keys=True)]
print("  顶层新增键:", sorted(new_keys), "缺失键:", sorted(missing_keys), "值不同键:", sorted(diff_keys))

geoFit = o["geoFit"]
print("  geoFit:", json.dumps(geoFit))

# ---------- 2. 四态 QA + capture ----------
cap = json.load(open(PREV + "/overlay-capture-20261008.json", encoding="utf-8"))
states = {}
for f in ["proposal-v05-390-default", "proposal-v05-375-default", "proposal-v05-390-zoom2-sel2", "proposal-v05-375-zoom2-sel2"]:
    states[f] = json.load(open(PREV + "/" + f + ".json", encoding="utf-8"))

R_OUTER_DEFAULT, R_OUTER_SEL = 12, 16.5

def rects_overlap(a, b):
    return not (a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1])

for name, q in states.items():
    qa = q["qa"]
    mv = qa["mapView"]
    scale, ox, oy = mv["scale"], mv["ox"], mv["oy"]
    st = next(s for s in cap["states"] if s["name"] == name)
    print(f"\n=== {name}: scale={scale} ox={ox:.2f} oy={oy:.2f}")
    # 盘矩形（屏幕坐标）
    discs = []
    for dd in qa["geoDebug"]["discs"]:
        sx, sy = dd["x"]*scale+ox, dd["y"]*scale+oy
        r = dd["rOuter"]*scale
        discs.append((dd, sx, sy, r))
    # 标签矩形（屏幕坐标）
    labels = []
    for L in qa["geoDebug"]["labels"]:
        labels.append((L["t"], L["x0"]*scale+ox, L["y0"]*scale+oy, L["x1"]*scale+ox, L["y1"]*scale+oy))
    # 2a. 盘↔盘
    col = []
    for i in range(len(discs)):
        for j in range(i+1, len(discs)):
            dd1, x1, y1, r1 = discs[i]; dd2, x2, y2, r2 = discs[j]
            if dist((x1, y1), (x2, y2)) < r1+r2-0.01:
                col.append(f"disc{i}-disc{j}")
    chk(f"{name} 盘↔盘无重叠", not col, str(col))
    # 2b. 标签↔标签（可视口内）
    W, H = qa["cssW"], qa["cssH"]
    lab_in = [l for l in labels if l[3] > 0 and l[1] > 0 and l[2] < W and l[4] < H]
    col = []
    for i in range(len(lab_in)):
        for j in range(i+1, len(lab_in)):
            a = lab_in[i]; b = lab_in[j]
            if rects_overlap((a[1], a[2], a[3], a[4]), (b[1], b[2], b[3], b[4])):
                col.append(f"{a[0]}×{b[0]}")
    chk(f"{name} 标签↔标签无相交", not col, str(col))
    # 2c. 标签↔盘
    col = []
    for t, x0, y0, x1, y1 in lab_in:
        for k, (dd, sx, sy, r) in enumerate(discs):
            nx = max(x0, min(sx, x1)); ny = max(y0, min(sy, y1))
            if dist((nx, ny), (sx, sy)) < r-0.01:
                col.append(f"{t}×disc{k}")
    chk(f"{name} 标签↔盘无相交", not col, str(col))
    # 2d. 裁切检查：标签在 cssW 内
    clip = [t for t, x0, y0, x1, y1 in lab_in if x1 > W+0.5 or x0 < -0.5]
    chk(f"{name} 标签无横向裁切", not clip, str(clip))
    # 2e. gapTick 距盘
    for gt in st.get("gapTicks", []):
        gx, gy = gt["x"]*scale+ox, gt["y"]*scale+oy
        for k, (dd, sx, sy, r) in enumerate(discs):
            ddist = dist((gx, gy), (sx, sy))
            if ddist < r+30:
                print(f"  gapTick {gt['gap']}/{gt['side']} 距 disc{k}: {ddist:.1f}px (rOuter={r:.1f})")
    # 2f. 终标记
    em = st.get("endMarker")
    if em:
        ex, ey = em["x"]*scale+ox, em["y"]*scale+oy
        tx, ty = em["trueX"]*scale+ox, em["trueY"]*scale+oy
        print(f"  endMarker drawn=({ex:.1f},{ey:.1f}) true=({tx:.1f},{ty:.1f}) 位移={dist((ex,ey),(tx,ty)):.1f}px displaced={em['displaced']}")
        for k, (dd, sx, sy, r) in enumerate(discs):
            dd_ = dist((ex, ey), (sx, sy))
            if dd_ < r+8:
                print(f"  endMarker 距 disc{k}: {dd_:.1f}px")
    # 2g. zoom 指北针↔钟楼标签
    sf = st.get("screenFixed")
    if sf:
        comp = sf["compass"]
        # 指北针矩形估计:以 (x,y) 为中心约 26x26
        cr = (comp["x"]-13, comp["y"]-13, comp["x"]+13, comp["y"]+13)
        for t, x0, y0, x1, y1 in lab_in:
            if rects_overlap(cr, (x0, y0, x1, y1)):
                print(f"  [FAIL] 指北针与标签 {t} 相交")
                fail += 1
        bell = next((l for l in lab_in if l[0] == "钟楼"), None)
        if bell:
            gx = max(bell[1], min(comp["x"], bell[3])); gy = max(bell[2], min(comp["y"], bell[4]))
            print(f"  指北针({comp['x']},{comp['y']}) 与钟楼标签矩形间隙≈{dist((gx,gy),(comp['x'],comp['y'])):.1f}px displaced={comp['displaced']}")
        sb = sf["scaleBarPx"]; m = sf["scaleBarMeters"]
        print(f"  比例尺: {m}m={sb}px")

# ---------- 3. 比例尺独立重算 ----------
# 无 stops 经纬度；用顶层 bbox(地理) 与 geoFit(像素) 反推 m/px
print("\n=== 比例尺复算 ===")
def hav2(lng1, lat1, lng2, lat2):
    R = 6371000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2-lat1); dl = math.radians(lng2-lng1)
    h = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(math.sqrt(h))
bb = o["bbox"]; gf = o["geoFit"]
print("  bbox:", bb, "geoFit:", gf)
# bbox 顺序判定：打印后按 [lat_min?, ...] 处理
try:
    lat1, lng1, lat2, lng2 = bb[0], bb[1], bb[2], bb[3]
    w_m = hav2(lng1, (lat1+lat2)/2, lng2, (lat1+lat2)/2)  # 东西向
    h_m = hav2((lng1+lng2)/2, lat1, (lng1+lng2)/2, lat2)  # 南北向
    w_px = gf["maxX"]-gf["minX"]; h_px = gf["maxY"]-gf["minY"]
    print(f"  东西 {w_m:.1f}m / {w_px:.1f}px = {w_m/w_px:.4f} m/px; 南北 {h_m:.1f}m / {h_px:.1f}px = {h_m/h_px:.4f} m/px")
    m_per_px = (w_m/w_px + h_m/h_px)/2
    for m, expect in [(100, 24.04), (50, None)]:
        print(f"  默认态(scale=1) {m}m => {m/m_per_px:.2f}px")
        print(f"  zoom2(scale=2) {m}m => {2*m/m_per_px:.2f}px")
except Exception as e:
    print("  复算异常:", e)

# ---------- 4. v03 对照：旧刻度贴盘 ----------
print("\n=== v03 对照（overlay-capture-20260922）===")
try:
    c22 = json.load(open(PREV22 + "/overlay-capture-20260922.json", encoding="utf-8"))
    s22 = next(s for s in c22["states"] if s["name"].endswith("390-default"))
    print("  v03 390-default gapTicks:", json.dumps(s22.get("gapTicks"), ensure_ascii=False))
    q22 = json.load(open(PREV22 + "/proposal-v03-390-default.json", encoding="utf-8"))
    discs22 = [(dd["x"], dd["y"], dd["rOuter"]) for dd in q22["qa"]["geoDebug"]["discs"]]
    for gt in s22.get("gapTicks", []):
        for k, (x, y, r) in enumerate(discs22):
            dd_ = dist((gt["x"], gt["y"]), (x, y))
            if dd_ < r+15:
                print(f"  v03 gapTick {gt['gap']}/{gt['side']} 距 disc{k}: {dd_:.1f}px (rOuter={r})")
except FileNotFoundError as e:
    print("  v03 capture 不在预期路径:", e)

# ---------- 5. capture 与 QA 盘坐标一致性 ----------
print("\n=== capture.discRepaint vs QA.geoDebug.discs ===")
for st in cap["states"]:
    q = states[st["name"]]["qa"]
    for i, dr in enumerate(st["discRepaint"]):
        dd = q["geoDebug"]["discs"][i]
        if abs(dr["x"]-dd["x"]) > 1e-9 or abs(dr["y"]-dd["y"]) > 1e-9:
            print(f"  [FAIL] {st['name']} disc{i} capture({dr['x']:.2f},{dr['y']:.2f}) != qa({dd['x']:.2f},{dd['y']:.2f})")
            fail += 1
print("  盘坐标一致性核对完")

print(f"\n===== OK={ok} FAIL={fail} =====")
