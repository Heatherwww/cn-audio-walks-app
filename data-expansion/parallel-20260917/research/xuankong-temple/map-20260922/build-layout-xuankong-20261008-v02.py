#!/usr/bin/env python3
# Build route-layout-proposal v02 for xuankong-temple (2026-10-08) from the OSM
# snapshot in ../geo-20260922/ (same raw inputs as v01; geometry unchanged).
# v02 changes (parent-review-20260923-v02 XK-M003): add pendingStopIndices —
# stop 2 (登临入口, toll_booth candidate unverified) and stop 4 (寺下, same anchor
# as stop 3, exact spot unverified) are PENDING and must stay OUT of the numbered
# navigation layer; geometry itself is not altered (no fabrication of buildings).
# Also computes temple-anchor -> nearest cliff-way distance for the data doc.
import json, math, os, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
GEO = os.path.join(HERE, "..", "geo-20260922")
M = 0.625
LAT0 = 39.6596954
LON0 = 113.7079908
MPD_LAT = 111195.0
MPD_LON = 111195.0 * math.cos(math.radians(LAT0))

def load(name):
    with open(os.path.join(GEO, name), encoding="utf-8") as f:
        return json.load(f)

def xy(lat, lon):
    return [round((lon - LON0) * MPD_LON * M, 2), round(-(lat - LAT0) * MPD_LAT * M, 2)]

foot = load("overpass-footways-800m.json")       # osm_base 2026-09-22T05:48:21Z
cliffs = load("overpass-cliffs-800m.json")       # kumi mirror osm_base 2026-05-06T03:25:00Z

WIN = dict(lat_min=39.65920, lat_max=39.66175, lon_min=113.70600, lon_max=113.71120)

def in_win(lat, lon, pad=0.0004):
    return WIN["lat_min"] - pad <= lat <= WIN["lat_max"] + pad and WIN["lon_min"] - pad <= lon <= WIN["lon_max"] + pad

def pts(geom):
    return [xy(p["lat"], p["lon"]) for p in geom]

roads = []
for e in foot["elements"]:
    if e["type"] != "way":
        continue
    g = e.get("geometry") or []
    if len(g) >= 2 and any(in_win(p["lat"], p["lon"]) for p in g):
        roads.append(pts(g))

cliff = []
cliff_ids = []
for e in cliffs["elements"]:
    g = e.get("geometry") or []
    if len(g) >= 2 and any(in_win(p["lat"], p["lon"]) for p in g):
        cliff.append(pts(g))
        cliff_ids.append(e["id"])

A = {
    "valley": (39.659804, 113.708208),      # way 587459638 footway center, center 22m / nearest-point 12m from temple node (VE-XK-01 wording)
    "tollbooth": (39.6612764, 113.7092257), # node 5611409439 barrier=toll_booth (candidate, unverified -> pendingStop)
    "temple": (39.6596954, 113.7079908),    # node 1946786157
}
stopsXy = [
    xy(*A["valley"]),     # 1 金龙峡谷底 ch01-03
    xy(*A["tollbooth"]),  # 2 登临入口(候选, pendingGeo) ch04
    xy(*A["temple"]),     # 3 悬空寺 ch05-09
    xy(*A["temple"]),     # 4 寺下 ch10-11 (OSM 无独立要素, 与3同锚点, 精确位置未核 -> pendingGeo)
]
PENDING = [1, 3]  # 0-based indices into stopsXy/route.stops

c00 = xy(WIN["lat_min"], WIN["lon_min"]); c11 = xy(WIN["lat_max"], WIN["lon_max"])
mg = 4 * M
geoFit = {"minX": round(c00[0] - mg, 1), "minY": round(c11[1] - mg, 1),
          "maxX": round(c11[0] + mg, 1), "maxY": round(c00[1] + mg, 1)}

# temple anchor -> nearest cliff segment (layout units -> meters)
def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    if L2 == 0:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L2))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))

best = (1e9, None)
for way, cid in zip(cliff, cliff_ids):
    for i in range(len(way) - 1):
        d = seg_dist(0.0, 0.0, way[i][0], way[i][1], way[i + 1][0], way[i + 1][1])
        if d < best[0]:
            best = (d, cid)
cliff_dist_m = best[0] / M

layout = {
    "xuankong-temple": {
        "anchorName": "悬空寺",
        "bbox": [WIN["lat_min"], WIN["lon_min"], WIN["lat_max"], WIN["lon_max"]],
        "confident": 0.5,
        "confidenceNote": "站点锚点为OSM命名/类型要素中心(approx)；pendingStopIndices[1,3]：登临入口仅toll_booth候选未核实、寺下无独立要素与寺同锚点且题刻精确位置未核——两者移出编号导航层，仅以候选注记呈现，不得以固定盘导航(XK-M003)；无任何已核实步行段(route_unverified)，features.routeLegs为空数组——页面实线语义为measured/surveyed walking legs(pages/route/index.js L544)，未核实不得提供；OSM无寺院建筑面要素，建筑轮廓不虚构",
        "verificationStatus": "route_unverified",
        "pendingStopIndices": PENDING,
        "provenance": {
            "osmBaseTimestamps": ["2026-09-22T05:44:17Z", "2026-09-22T05:46:20Z", "2026-09-22T05:48:21Z", "2026-09-22T05:50:20Z", "2026-09-22T05:53:23Z", "2026-09-22T05:54:27Z"],
            "cliffGeometryBase": "overpass.kumi.systems mirror osm_base 2026-05-06T03:25:00Z（主端点406，崖线仅作底图符号；7条way id与9月主端点2km清单一致）",
            "attribution": "© OpenStreetMap contributors, ODbL 1.0",
            "rawSnapshotDir": "../geo-20260922/",
            "geoPackage": "../xuankong-geo-20260922-v01.json",
            "mapDataDoc": "../map-data-xuankong-20261008-v02.md",
            "projection": f"equirectangular about ({LAT0},{LON0}), m/deg lat={MPD_LAT}, lon={round(MPD_LON,1)}, layout=m*0.625, y south-positive"
        },
        "stopsXy": stopsXy,
        "geoFit": geoFit,
        "features": {
            "green": [],
            "water": [],
            "waterLines": [],
            "buildings": [],
            "roads": roads,
            "cliff": cliff,
            "routeLegs": [],
            "labels": []
        }
    }
}

out = os.path.join(HERE, "route-layout-proposal-xuankong-20261008-v02.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(layout, f, ensure_ascii=False, indent=1)
h = hashlib.sha256(open(out, "rb").read()).hexdigest()
aspect = (geoFit["maxY"] - geoFit["minY"]) / (geoFit["maxX"] - geoFit["minX"])
print("written", out)
print("sha256", h)
print("geoFit", geoFit, "aspect", round(aspect, 4))
print("stopsXy", stopsXy, "pendingStopIndices", PENDING)
print("features: roads", len(roads), "cliff", len(cliff), cliff_ids, "routeLegs 0 labels 0")
print("temple->nearest cliff way", best[1], "dist m =", round(cliff_dist_m, 1))
