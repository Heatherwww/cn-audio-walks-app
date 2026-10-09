#!/usr/bin/env python3
# Build route-layout-proposal for jinci (2026-09-22 v01) from the OSM snapshot
# in ../geo-20260922/. Layout contract = miniprogram/miniprogram/pages/route/index.js
# geoFit renderer (read-only reference), schema mirrored from
# data-expansion/longrun-20260915/datong-city/map-source/route-layout-proposal-20260916.json.
# Units: layout = meters x 0.625, y south-positive (verified against datong-city layout).
# Evidence boundary: anchors are OSM named/feature elements (approx); NO routeLegs
# are emitted because no walking segment is verified (route_unverified, P016-P020).
import json, math, os, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
GEO = os.path.join(HERE, "..", "geo-20260922")
M = 0.625  # layout units per meter
LAT0 = 37.7081653
LON0 = 112.4349977
MPD_LAT = 111195.0
MPD_LON = 111195.0 * math.cos(math.radians(LAT0))

def load(name):
    with open(os.path.join(GEO, name), encoding="utf-8") as f:
        return json.load(f)

def xy(lat, lon):
    return [round((lon - LON0) * MPD_LON * M, 2), round(-(lat - LAT0) * MPD_LAT * M, 2)]

def way_geom(d, wid):
    for e in d["elements"]:
        if e["type"] == "way" and e["id"] == wid:
            return [(p["lat"], p["lon"]) for p in e.get("geometry", [])]
    return None

bw1 = load("overpass-bw1-main.json")
bw2 = load("overpass-bw2-main.json")
core = load("overpass-core-geom.json")
rels = load("overpass-relations.json")

# --- relation rings: chain outer fragments by shared endpoints (exact match) ---
def chain(rel_id):
    rel = next(e for e in rels["elements"] if e["id"] == rel_id)
    frags = [m["geometry"] for m in rel["members"] if m.get("role") == "outer" and m.get("geometry")]
    key = lambda p: (round(p["lat"], 7), round(p["lon"], 7))
    unused = [list(f) for f in frags]
    ring = unused.pop(0)
    while unused:
        for i, f in enumerate(unused):
            if key(ring[-1]) == key(f[0]): ring += f[1:]
            elif key(ring[-1]) == key(f[-1]): ring += list(reversed(f))[1:]
            elif key(ring[0]) == key(f[-1]): ring = f[:-1] + ring
            elif key(ring[0]) == key(f[0]): ring = list(reversed(f))[1:] + ring
            else: continue
            unused.pop(i)
            break
        else:
            break
    return [(p["lat"], p["lon"]) for p in ring]

park_ring = chain(3398671)      # 晋祠公园 leisure=park
heritage_ring = chain(18173329) # 晋祠 historic=temple (documented; not drawn - no boundary layer)

# --- window (WGS84) ---
# v02: lat_min 37.70725 -> 37.70745 (scale needs >=2.013 for 30px gaps). At v01's window the default-view scale was
# 1.8248 and the 献殿/鱼沼/圣母殿 cluster gaps (27.2px) fell just under the page's
# 30px marker separation, so the spread relaxation displaced discs 4/5 ~28px and
# their leaders CROSSED, inverting the geographic order at default zoom (v01
# screenshots). This window is height-bound at scale ~=2.01, giving ~30.4px gaps,
# so discs stay at their true positions. 晋溪书院 center (37.7076) stays inside.
WIN = dict(lat_min=37.70745, lat_max=37.70915, lon_min=112.43385, lon_max=112.43695)

def in_win(lat, lon, pad=0.0004):
    return WIN["lat_min"] - pad <= lat <= WIN["lat_max"] + pad and WIN["lon_min"] - pad <= lon <= WIN["lon_max"] + pad

def pts(geom):
    return [xy(lat, lon) for lat, lon in geom]

# water polygons
water_ids = [1149304484, 253411977, 253411128]  # 鱼沼, 八角莲池, 留山湖
water = [pts(way_geom(bw1, i)) for i in water_ids]
# springs mapped as small water areas (natural=spring polygons)
for i in [253554558, 1324672835]:  # 难老泉, 善利泉
    water.append(pts(way_geom(bw2 if way_geom(bw2, i) else bw1, i)))

# waterLines: 智伯渠 segments
waterLines = []
for i in [1324672775, 1324672776, 1324672778, 1324672779, 1324672780, 256927563]:
    g = way_geom(bw1, i)
    if g:
        waterLines.append({"name": "智伯渠", "pts": pts(g)})

# buildings (name -> way id), only those intersecting window drawn
building_ids = {
    "水镜台": (bw1, 1324672837), "献殿": (bw1, 253554978), "圣母殿": (bw1, 253550545),
    "鱼沼飞梁": (bw1, 253554693), "对越坊": (bw1, 253554922), "水母楼": (bw1, 255638022),
    "难老泉亭": (bw1, 255638160), "善利泉亭": (bw1, 1229701429), "唐叔祠": (bw1, 1324672818),
    "唐碑亭": (bw2, 1324672811), "胜瀛楼": (bw2, 253550550), "鼓楼": (bw2, 253554979),
    "钟楼": (bw2, 253554980), "清华堂": (bw2, 253554917), "傅山纪念馆": (bw2, 253550548),
    "董寿平美术馆": (bw2, 253411239), "钧天乐台": (bw2, 1324672834), "西南门": (bw2, 255640709),
    "老爷阁": (bw2, 255640739), "苗裔堂": (bw2, 253555147), "台骀庙": (bw2, 253555148),
    "晋溪书院": (bw2, 253412014), "流碧榭": (bw2, 1324672795), "不系舟": (bw2, 1324672798),
    "真趣亭": (bw2, 1324672803), "松水亭": (bw2, 1193670632),
}
buildings = []
for name, (src, wid) in building_ids.items():
    g = way_geom(src, wid)
    if g and any(in_win(lat, lon) for lat, lon in g):
        buildings.append({"name": name, "pts": pts(g)})

# roads: OSM footway/pedestrian/steps/service/unclassified geometry inside window
roads = []
for e in core["elements"]:
    if e["type"] != "way":
        continue
    g = [(p["lat"], p["lon"]) for p in e.get("geometry", [])]
    if len(g) >= 2 and any(in_win(lat, lon) for lat, lon in g):
        roads.append(pts(g))

# green: 晋祠公园 outer ring (only the part near window will be visible)
green = [pts(park_ring)]

# anchors (from 2026-09-22 snapshot, see jinci-geo-20260922-v01.json)
A = {
    "entrance": (37.7077102, 112.4364546),  # node 2613156601 entrance=main
    "水镜台": (37.7080964, 112.4356736),
    "献殿": (37.7085270, 112.4349889),
    "鱼沼飞梁": (37.7086601, 112.4347624),
    "圣母殿": (37.7087925, 112.4345481),
    "难老泉亭": (37.7083602, 112.4343075),
    "周柏": (37.7089358, 112.4348280),
    "水母楼": (37.7084239, 112.4341688),
    "唐叔祠": (37.7090924, 112.4355281),
    "善利泉": (37.7089376, 112.4350845),
    "八角莲池": (37.7086896, 112.4352617),
    "晋溪书院": (37.7075581, 112.4344990),
    "董寿平美术馆": (37.7071806, 112.4352545),
    "智伯渠_label": (37.7081500, 112.4348500),  # v02b: 东段两个候选点都与站名标签碰撞被弃；改放献殿以南渠段旁
}
stopsXy = [xy(*A["entrance"]), xy(*A["水镜台"]), xy(*A["献殿"]), xy(*A["鱼沼飞梁"]), xy(*A["圣母殿"]), xy(*A["难老泉亭"])]
introXy = xy(*A["entrance"])

labels = [
    {"text": "智伯渠", "zoomOnly": False, "p": xy(*A["智伯渠_label"])},
    {"text": "八角莲池", "zoomOnly": True, "p": xy(*A["八角莲池"])},
    {"text": "周柏(卧龙柏)", "zoomOnly": True, "p": xy(*A["周柏"])},
    {"text": "水母楼", "zoomOnly": True, "p": xy(*A["水母楼"])},
    {"text": "唐叔祠", "zoomOnly": True, "p": xy(*A["唐叔祠"])},
    {"text": "善利泉", "zoomOnly": True, "p": xy(*A["善利泉"])},
    {"text": "晋溪书院", "zoomOnly": True, "p": xy(*A["晋溪书院"])},
    {"text": "董寿平美术馆", "zoomOnly": True, "p": xy(*A["董寿平美术馆"])},
]

# geoFit: the deliberate WGS84 window WIN + 4m margin (content-derived bbox was
# unstable: long polylines/park ring passing the window stretched it). Roads and
# green may exceed the window; the canvas clips them naturally.
c00 = xy(WIN["lat_min"], WIN["lon_min"]); c11 = xy(WIN["lat_max"], WIN["lon_max"])
mg = 4 * M
geoFit = {"minX": round(c00[0] - mg, 1), "minY": round(c11[1] - mg, 1),
          "maxX": round(c11[0] + mg, 1), "maxY": round(c00[1] + mg, 1)}

layout = {
    "jinci": {
        "anchorName": "圣母殿",
        "bbox": [WIN["lat_min"], WIN["lon_min"], WIN["lat_max"], WIN["lon_max"]],
        "confident": 0.5,
        "confidenceNote": "站点锚点为OSM命名/类型要素中心(approx)；无任何已核实步行段(route_unverified)，故features.routeLegs为空数组——页面不画步行连线；routeLegs语义为'measured/surveyed walking legs'(pages/route/index.js L544)，未核实不得提供",
        "verificationStatus": "route_unverified",
        "provenance": {
            "osmBaseTimestamps": ["2026-09-22T02:48:59Z", "2026-09-22T02:52:00Z", "2026-09-22T02:54:07Z", "2026-09-22T02:57:20Z", "2026-09-22T03:20:34Z", "2026-09-22T03:21:34Z"],
            "attribution": "© OpenStreetMap contributors, ODbL 1.0",
            "rawSnapshotDir": "../geo-20260922/",
            "geoPackage": "../jinci-geo-20260922-v01.json",
            "projection": f"equirectangular about ({LAT0},{LON0}), m/deg lat={MPD_LAT}, lon={round(MPD_LON,1)}, layout=m*0.625, y south-positive"
        },
        "stopsXy": stopsXy,
        "introXy": introXy,
        "geoFit": geoFit,
        "features": {
            "green": green,
            "water": water,
            "waterLines": waterLines,
            "buildings": buildings,
            "roads": roads,
            "routeLegs": [],
            "labels": labels
        }
    }
}

out = os.path.join(HERE, "route-layout-proposal-jinci-20260922-v02.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(layout, f, ensure_ascii=False, indent=1)
h = hashlib.sha256(open(out, "rb").read()).hexdigest()
print("written", out)
print("sha256", h)
print("geoFit", geoFit, "aspect", round((geoFit["maxY"]-geoFit["minY"])/(geoFit["maxX"]-geoFit["minX"]), 3))
print("stopsXy", stopsXy)
print("features: green", len(green), "water", len(water), "waterLines", len(waterLines), "buildings", len(buildings), "roads", len(roads), "labels", len(labels), "routeLegs 0")
print("heritage ring pts", len(heritage_ring), "(documented, not drawn)")
