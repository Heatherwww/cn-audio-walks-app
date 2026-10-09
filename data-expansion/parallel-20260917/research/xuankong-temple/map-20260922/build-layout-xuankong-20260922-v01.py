#!/usr/bin/env python3
# Build route-layout-proposal for xuankong-temple (2026-09-22 v1) from the OSM
# snapshot in ../geo-20260922/. Adapted from site-jinci build-layout-20260922-v01.py
# (read-only reference). Layout contract = miniprogram/miniprogram/pages/route/index.js
# geoFit renderer (read-only). Units: layout = meters x 0.625, y south-positive.
# Evidence boundary: anchors are OSM named/feature elements (approx); NO routeLegs
# (route_unverified, P016-P020; map-data-xuankong-20260922-v01.md section 4).
# Cliff geometries come from the kumi mirror snapshot osm_base 2026-05-06 (main
# endpoint overpass-api.de returned HTTP 406 at 2026-09-22 retry); all other
# geometry from main-endpoint osm_base 2026-09-22T05:44-05:54Z. Mixed base recorded.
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

# --- deliberate WGS84 window: contains temple node, valley footway anchor,
# toll_booth candidate, toilets_east; balanced to the 390x250 canvas aspect ---
WIN = dict(lat_min=39.65920, lat_max=39.66175, lon_min=113.70600, lon_max=113.71120)

def in_win(lat, lon, pad=0.0004):
    return WIN["lat_min"] - pad <= lat <= WIN["lat_max"] + pad and WIN["lon_min"] - pad <= lon <= WIN["lon_max"] + pad

def pts(geom):
    return [xy(p["lat"], p["lon"]) for p in geom]

# roads: all OSM highway geometry intersecting the window (footway/service/path/trunk)
roads = []
for e in foot["elements"]:
    if e["type"] != "way":
        continue
    g = e.get("geometry") or []
    if len(g) >= 2 and any(in_win(p["lat"], p["lon"]) for p in g):
        roads.append(pts(g))

# cliff lines (renderer has a dedicated sandstone scarp layer)
cliff = []
cliff_ids = []
for e in cliffs["elements"]:
    g = e.get("geometry") or []
    if len(g) >= 2 and any(in_win(p["lat"], p["lon"]) for p in g):
        cliff.append(pts(g))
        cliff_ids.append(e["id"])

# anchors (map-data-xuankong-20260922-v01.md section 3)
A = {
    "valley": (39.659804, 113.708208),      # way 587459638 footway center, 12 m from temple node
    "tollbooth": (39.6612764, 113.7092257), # node 5611409439 barrier=toll_booth (candidate, unverified)
    "temple": (39.6596954, 113.7079908),    # node 1946786157
}
stopsXy = [
    xy(*A["valley"]),     # 1 金龙峡谷底 ch01-03
    xy(*A["tollbooth"]),  # 2 登临入口(候选) ch04
    xy(*A["temple"]),     # 3 悬空寺 ch05-09
    xy(*A["temple"]),     # 4 寺下 ch10-11 (OSM 无独立要素，与3同锚点，文档说明)
]
# introXy intentionally omitted: ch00 开场为"到达前任何位置"章节，无地理位置证据，
# 不放"起"标记（P021 起点缺失原因记入提案文档；终标记由 overlay 放在内容顺序末站）。

c00 = xy(WIN["lat_min"], WIN["lon_min"]); c11 = xy(WIN["lat_max"], WIN["lon_max"])
mg = 4 * M
geoFit = {"minX": round(c00[0] - mg, 1), "minY": round(c11[1] - mg, 1),
          "maxX": round(c11[0] + mg, 1), "maxY": round(c00[1] + mg, 1)}

layout = {
    "xuankong-temple": {
        "anchorName": "悬空寺",
        "bbox": [WIN["lat_min"], WIN["lon_min"], WIN["lat_max"], WIN["lon_max"]],
        "confident": 0.5,
        "confidenceNote": "站点锚点为OSM命名/类型要素中心(approx)；登临入口仅toll_booth候选未核实；寺下无独立要素与寺同锚点；无任何已核实步行段(route_unverified)，features.routeLegs为空数组——页面实线语义为measured/surveyed walking legs(pages/route/index.js L544)，未核实不得提供",
        "verificationStatus": "route_unverified",
        "provenance": {
            "osmBaseTimestamps": ["2026-09-22T05:44:17Z", "2026-09-22T05:46:20Z", "2026-09-22T05:48:21Z", "2026-09-22T05:50:20Z", "2026-09-22T05:53:23Z", "2026-09-22T05:54:27Z"],
            "cliffGeometryBase": "overpass.kumi.systems mirror osm_base 2026-05-06T03:25:00Z（主端点406，崖线仅作底图符号；7条way id与9月主端点2km清单一致）",
            "attribution": "© OpenStreetMap contributors, ODbL 1.0",
            "rawSnapshotDir": "../geo-20260922/",
            "geoPackage": "../xuankong-geo-20260922-v01.json",
            "mapDataDoc": "../map-data-xuankong-20260922-v01.md",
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

out = os.path.join(HERE, "route-layout-proposal-xuankong-20260922-v01.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(layout, f, ensure_ascii=False, indent=1)
h = hashlib.sha256(open(out, "rb").read()).hexdigest()
aspect = (geoFit["maxY"] - geoFit["minY"]) / (geoFit["maxX"] - geoFit["minX"])
print("written", out)
print("sha256", h)
print("geoFit", geoFit, "aspect", round(aspect, 4))
for w in (390, 375):
    raw = w * aspect
    print("cssW", w, "-> cssH", max(230, min(250, raw)), "(raw %.1f)" % raw)
print("stopsXy", stopsXy)
print("features: roads", len(roads), "cliff", len(cliff), cliff_ids, "routeLegs 0 labels 0")
