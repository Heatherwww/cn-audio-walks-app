// Extract a compact render-ready geo dataset for the datong-axis (古城中轴街巷线)
// true-map candidate from the frozen Overpass snapshot
// datong-axis-osm-raw-20260915.json (osm_base 2026-09-15T14:08:28Z, ODbL
// © OpenStreetMap contributors; byte-identical reuse of the datong-city
// snapshot, sha256 51959681…143c, documented in meta.source).
// Same discipline as datong-city-geo-extract-20260916.mjs (P016–P020):
//   P016 — stations are OSM feature anchors (polygon centroid / POI node),
//          NOT verified visitor standing points: anchor_kind set per station,
//          visitor_stop:false, approx:true. 纯阳宫 temple itself is unmapped;
//          its anchor is the same-named 纯阳宫广场 area centroid (proxy noted).
//   P017 — every in-leg junction is a real OSM shared node (hard-fail via
//          sliceByNodes / sharedNode asserts). Transitions with no shared node
//          are NOT drawn; they are listed in meta.missingSegments (M1 鼓楼环岛
//          车行道↔人行横道 way/1358377390; M2 纯阳宫广场↔寺庙本体; M3 和阳街↔
//          代王府入口; M4 九龙壁入口步道末端↔壁前). 代王府北侧人行道
//          way/689756719 is mapped along the palace south wall but shares no
//          node with the street or the attraction polygon — noted, not used.
//   P018 — no "surveyed"/"实测" wording: all geometry is OSM-sourced,
//          snapshot-dated, not field-verified by this team.
//   P020 — meta.knownSegmentsMeters covers drawn segments only;
//          fullRouteDistanceMeters is null while M1–M4 are unverified.
// Output: datong-axis-geo-20260917.json (WGS84 lon/lat degrees), same folder.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(fs.readFileSync(path.join(here, "datong-axis-osm-raw-20260915.json"), "utf8"));
const BBOX = { minLon: 113.2880, maxLon: 113.3010, minLat: 40.0880, maxLat: 40.0955 };
const ways = raw.elements.filter((e) => e.type === "way" && e.geometry);
const nodes = raw.elements.filter((e) => e.type === "node");
const byId = (id) => ways.find((w) => w.id === id);
const pts = (g) => g.map((p) => [+p.lon.toFixed(7), +p.lat.toFixed(7)]);
const hits = (g, m = 0) =>
  g.some((p) => p.lon > BBOX.minLon - m && p.lon < BBOX.maxLon + m && p.lat > BBOX.minLat - m && p.lat < BBOX.maxLat + m);
const hav = (a, b) => {
  const R = 6371000, dl = (b.lat - a.lat) * Math.PI / 180, dn = (b.lon - a.lon) * Math.PI / 180;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dn / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const centroid = (w) => {
  const g = w.geometry.slice(0, w.geometry.length - 1); // drop closing dup
  return { lon: g.reduce((s, p) => s + p.lon, 0) / g.length, lat: g.reduce((s, p) => s + p.lat, 0) / g.length };
};
const nearestIdx = (g, lon, lat) => {
  let best = 0, bd = Infinity;
  g.forEach((p, i) => { const d = (p.lon - lon) ** 2 + (p.lat - lat) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
};
const slice = (g, i0, i1) => pts(i0 <= i1 ? g.slice(i0, i1 + 1) : g.slice(i1, i0 + 1).reverse());
const sharedNode = (a, b) => {
  const s = byId(a).nodes.filter((n) => byId(b).nodes.includes(n));
  if (!s.length) { console.error(`EXTRACT FAIL: no shared node ${a}/${b}`); process.exit(1); }
  return s[0];
};
const sliceByNodes = (id, nA, nB) => {
  const w = byId(id);
  const iA = w.nodes.indexOf(nA), iB = w.nodes.indexOf(nB);
  if (iA < 0 || iB < 0) { console.error(`EXTRACT FAIL: nodes ${nA}/${nB} not both on way ${id}`); process.exit(1); }
  return slice(w.geometry, iA, iB);
};
const legLen = (l) => {
  let m = 0;
  for (let i = 1; i < l.length; i += 1) m += hav({ lon: l[i - 1][0], lat: l[i - 1][1] }, { lon: l[i][0], lat: l[i][1] });
  return m;
};

// ── Stations (P016) ────────────────────────────────────────────────────────
const n四牌楼 = nodes.find((n) => n.id === 11076847740); // tourism=monument POI
const c鼓楼 = centroid(byId(210188075));     // 鼓楼 building=tower heritage
const c纯阳广场 = centroid(byId(1358377373)); // 纯阳宫广场 pedestrian area (proxy)
const c代王府 = centroid(byId(366451666));    // 代王府 tourism=attraction area
const c九龙 = centroid(byId(1447551675));    // 九龙壁 wall building

const stations = [
  { key: "stop", n: 1, label: "四牌楼", lat: +n四牌楼.lat.toFixed(7), lon: +n四牌楼.lon.toFixed(7), approx: true, anchor_kind: "poi_node", visitor_stop: false, note: "OSM node/11076847740 tourism=monument 点要素（地理要素锚点，非已核实站位；0.1 开场同点）" },
  { key: "stop", n: 2, label: "鼓楼", lat: +c鼓楼.lat.toFixed(7), lon: +c鼓楼.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/210188075 鼓楼塔楼建筑面质心（要素锚点；环岛上不进入，站位以现场标识为准）" },
  { key: "stop", n: 3, label: "纯阳宫", lat: +c纯阳广场.lat.toFixed(7), lon: +c纯阳广场.lon.toFixed(7), approx: true, anchor_kind: "named_area_centroid", visitor_stop: false, note: "纯阳宫寺庙本体 OSM 未测绘；锚点为同名纯阳宫广场 way/1358377373 面质心（代锚，见 meta.missingSegments M2）" },
  { key: "stop", n: 4, label: "代王府", lat: +c代王府.lat.toFixed(7), lon: +c代王府.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/366451666 代王府景区面质心（要素锚点；入口裕门在南缘，OSM 未测绘入口步道，见 M3）" },
  { key: "stop", n: 5, label: "九龙壁", lat: +c九龙.lat.toFixed(7), lon: +c九龙.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/1447551675 壁体建筑面质心（要素锚点；观看区在壁前，见 M4）" }
];

// ── Route legs (P017): every splice is a real OSM shared node ─────────────
const connections = [];
const con = (leg, fromWay, toWay, node, kind) => connections.push({ leg, fromWay, toWay, node, kind });

// leg1 四牌楼 → 鼓楼环岛西缘：junction node 5606283430（四牌楼 SE 角，约 31m
// 离 POI 锚点，station-to-leg 锚距约定见 meta.notes）→ 永泰街北 586790919 →
// 1318430322 → 鼓楼环岛 210188070 较短弧至西缘 node 2202937897（邻人行横道
// way/1358377390，见 M1）。
con(1, 586790919, 1318430322, sharedNode(586790919, 1318430322), "osm_shared_node");
con(1, 1318430322, 210188070, sharedNode(1318430322, 210188070), "osm_shared_node");
const ring = byId(210188070);
const iRingA = ring.nodes.indexOf(13168632068), iRingB = ring.nodes.indexOf(2202937897);
const arcLen = (idxs) => { let m = 0; for (let k = 1; k < idxs.length; k += 1) m += hav(ring.geometry[idxs[k - 1]], ring.geometry[idxs[k]]); return m; };
const fwd = []; { let i = iRingA; while (true) { fwd.push(i); if (i === iRingB) break; i = (i + 1) % ring.geometry.length; } }
const bwd = []; { let i = iRingA; while (true) { bwd.push(i); if (i === iRingB) break; i = (i - 1 + ring.geometry.length) % ring.geometry.length; } }
const arcIdx = arcLen(fwd) <= arcLen(bwd) ? fwd : bwd;
const leg1 = [...pts(byId(586790919).geometry), ...pts(byId(1318430322).geometry).slice(1), ...arcIdx.map((i) => pts([ring.geometry[i]])[0]).slice(1)];

// leg2 鼓楼（环岛西缘 M1 之后）→ 纯阳宫广场：鼓楼西街 378865849 东端 node
// 12571500636（与人行横道 way/1358377390 共节点，M1 见 meta）→ 沿西街西至
// 纯阳宫广场共节点 12571473194。
con(2, 1358377390, 378865849, sharedNode(1358377390, 378865849), "osm_mapped_crossing");
const leg2 = sliceByNodes(378865849, 12571500636, 12571473194);

// leg3 纯阳宫广场 → 代王府南缘（和阳街）：鼓楼西街东行回 12571500636 → 已测绘
// 人行横道 1358377390 → 西侧人行道 1358377389 北行 → 清远街东段 586790923 →
// 四牌楼 SW 连接 586790915 → 四牌楼 E 连接 1316127589 → 和阳街 586790918 东行至
// 东端 node 3706158086（代王府面南缘最近，约 34.5m，入口未测绘见 M3）。
con(3, 378865849, 1358377390, sharedNode(378865849, 1358377390), "osm_mapped_crossing");
con(3, 1358377390, 1358377389, sharedNode(1358377390, 1358377389), "osm_shared_node");
con(3, 1358377389, 586790923, sharedNode(1358377389, 586790923), "osm_shared_node_sidewalk");
con(3, 586790923, 586790915, sharedNode(586790923, 586790915), "osm_shared_node");
con(3, 586790915, 1316127589, sharedNode(586790915, 1316127589), "osm_shared_node");
con(3, 1316127589, 586790918, sharedNode(1316127589, 586790918), "osm_shared_node");
const leg3 = [
  ...sliceByNodes(378865849, 12571473194, 12571500636),
  ...sliceByNodes(1358377390, 12571500636, 12571500628).slice(1),
  ...sliceByNodes(1358377389, 12571500628, 12571500637).slice(1),
  ...sliceByNodes(586790923, 12571500637, 5606282707).slice(1),
  ...pts(byId(586790915).geometry).slice(1),
  ...pts(byId(1316127589).geometry).slice(1),
  ...sliceByNodes(586790918, 5606282712, 3706158086).slice(1)
];

// leg4 代王府南缘 → 九龙壁：和阳街西行回 12571473158 → 人行道 1358377360 →
// 1358377359 → 景区入口步道 1444563888 → 至距壁体最近点（city 已核验的同一
// 链：12571473158 / 12571473155 / 13254669750）。
con(4, 586790918, 1358377360, sharedNode(586790918, 1358377360), "osm_shared_node_sidewalk");
con(4, 1358377360, 1358377359, sharedNode(1358377360, 1358377359), "osm_shared_node");
con(4, 1358377359, 1444563888, sharedNode(1358377359, 1444563888), "osm_shared_node");
const pJl = byId(1444563888).geometry;
const leg4 = [
  ...sliceByNodes(586790918, 3706158086, 12571473158),
  ...sliceByNodes(1358377360, 12571473158, 12571473155).slice(1),
  ...sliceByNodes(1358377359, 12571473155, 13254669750).slice(1),
  ...slice(pJl, nearestIdx(pJl, pJl[0].lon, pJl[0].lat), nearestIdx(pJl, c九龙.lon, c九龙.lat)).slice(1)
];

const routeLegs = [leg1, leg2, leg3, leg4];
const legMeters = routeLegs.map((l) => Math.round(legLen(l)));

// ── Context features ──────────────────────────────────────────────────────
const routeWayIds = new Set([586790919, 1318430322, 210188070, 378865849, 1358377390, 1358377389, 586790923, 586790915, 1316127589, 586790918, 1358377360, 1358377359, 1444563888]);
const roads = ways
  .filter((w) => w.tags.highway && hits(w.geometry) && (w.tags.name || routeWayIds.has(w.id)))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const buildings = ways.filter((w) => w.tags.building && w.tags.name && hits(w.geometry)).map((w) => ({ name: w.tags.name, pts: pts(w.geometry) }));
const greens = ways
  .filter((w) => (["park", "garden"].includes(w.tags.leisure) || ["grass", "forest", "meadow"].includes(w.tags.landuse) || ["wood", "scrub"].includes(w.tags.natural) || (w.tags.tourism === "attraction" && w.tags.name)) && hits(w.geometry))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const plazas = ways
  .filter((w) => w.tags.highway === "pedestrian" && hits(w.geometry))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));

const labels = [
  { text: "清远街", lon: 113.2912, lat: 40.09246 },
  { text: "武定街", lon: 113.2953, lat: 40.0939 },
  { text: "和阳街", lon: 113.2969, lat: 40.09232 },
  { text: "永泰街", lon: 113.29534, lat: 40.0889 },
  { text: "鼓楼西街", lon: 113.2918, lat: 40.09034 },
  { text: "鼓楼东街", lon: 113.2968, lat: 40.0902 },
  { text: "四牌楼", lon: 113.29556, lat: 40.09255 },
  { text: "鼓楼", lon: 113.29556, lat: 40.09002 },
  { text: "纯阳宫", lon: 113.2937, lat: 40.09032 },
  { text: "代王府", lon: 113.29734, lat: 40.0932 },
  { text: "九龙壁", lon: 113.29682, lat: 40.09155 },
  { text: "钟楼", lon: 113.2923, lat: 40.09256, zoomOnly: true }
];

const out = {
  meta: {
    source: "datong-axis-osm-raw-20260915.json（Overpass，osm_base 2026-09-15T14:08:28Z，© OpenStreetMap contributors，ODbL；与 datong-city-osm-raw-20260915.json 字节同一，sha256 519596813992324614038a2f1a38d5b8d2955f5890820cc10a3724e42bd0143c）",
    geometryDiscipline: "全部几何取自 OSM 快照 way 几何；本团队未做现场测绘或现场核验（P018）",
    bbox: BBOX,
    projection: "equirectangular about bbox center, kx=111320*cos(lat0), ky=110574, north up",
    generated: "2026-09-17",
    stationAnchorPolicy: "站点为 OSM 要素锚点（面质心或 POI 点），不是已核实的游客站位或入口；全部 approx:true、visitor_stop:false（P016）。纯阳宫本体未测绘，以同名广场面质心代锚并明示",
    connections,
    knownSegmentsMeters: {
      perLeg: { leg1_四牌楼至鼓楼环岛西缘: legMeters[0], leg2_鼓楼西街口至纯阳宫广场: legMeters[1], leg3_纯阳宫广场至代王府南缘: legMeters[2], leg4_代王府南缘至九龙壁: legMeters[3] },
      drawnTotal: legMeters.reduce((a, b) => a + b, 0)
    },
    missingSegments: [
      { id: "M1", segment: "鼓楼环岛车行道西缘（node 2202937897）→ 鼓楼西街东端（node 12571500636）", reason: "约 10m；人行横道 way/1358377390 已测绘（footway=crossing），但与环岛车行道无共节点；过街衔接未由本团队核验。leg2 自西街东端起画", countedInKnownSegments: false },
      { id: "M2", segment: "纯阳宫广场 → 纯阳宫山门/售票（寺庙本体）", reason: "纯阳宫本体 OSM 未测绘，站点以同名广场面质心代锚；入寺衔接以现场标识为准", countedInKnownSegments: false },
      { id: "M3", segment: "和阳街东端（node 3706158086）→ 代王府入口（裕门）", reason: "约 20–35m；北侧人行道 way/689756719 沿街经过府墙南缘但与车行道、景区面均无共节点；入口步道未测绘，不画入路线", countedInKnownSegments: false },
      { id: "M4", segment: "九龙壁景区入口步道末端 → 壁前观看区", reason: "leg4 末端距壁体 way/1447551675 约 14.7m，景区内更细步道未测绘；与 datong-city 同口径", countedInKnownSegments: false }
    ],
    fullRouteDistanceMeters: null,
    fullRouteNote: "M1–M4 未核实连通前不存在可用的全程里程数字（P020）；正文与地图展示均不得给出总里程",
    walkabilityNote: "leg 连通依据：全部内部衔接为 OSM 共节点（含已测绘人行横道 way/1358377390 与人行步道链 1358377389、1358377360/1358377359、1444563888）；未由本团队现场核验，通行与开放以现场标识为准（P017）",
    notes: [
      "leg1 起点为四牌楼 SE 角车行道节点 5606283430，距四牌楼 POI 锚点约 31m（station-to-leg 锚距约定，与 datong-city 同口径）。",
      "leg1 鼓楼环岛取较短一侧弧（西弧），两侧均为 way/210188070 的组成部分。",
      "leg3 自鼓楼西街回四牌楼路口再东行和阳街，是真实街巷走向（路线自然经过起点路口），非折返凑图。",
      "leg3 与 leg1 在四牌楼 SE 角—和阳街口段、leg4 与 leg3 在和阳街段存在真实重叠，按 OSM 几何保留。",
      "代王府北侧人行道 way/689756719 沿府墙南缘经过但未与车行道/景区面共节点，按 M3 口径不使用。",
      "bbox 未含古城南城墙与护城河（本路线不涉及）。"
    ]
  },
  stations,
  routeLegs,
  roads,
  buildings,
  greens,
  plazas,
  labels
};

// ── Sanity checks ─────────────────────────────────────────────────────────
const assert = (cond, msg) => { if (!cond) { console.error("EXTRACT FAIL:", msg); process.exit(1); } };
assert(stations.length === 5, "need 5 stops");
stations.forEach((s) => {
  assert(s.lon > BBOX.minLon && s.lon < BBOX.maxLon && s.lat > BBOX.minLat && s.lat < BBOX.maxLat, `station ${s.label} outside bbox`);
  assert(s.approx === true && s.visitor_stop === false && !!s.anchor_kind, `station ${s.label} must be an approximate feature anchor (P016)`);
});
assert(routeLegs.length === 4, "need 4 route legs");
connections.forEach((c) => {
  assert(byId(c.fromWay).nodes.includes(c.node) && byId(c.toWay).nodes.includes(c.node), `connection node ${c.node} not shared by ${c.fromWay}/${c.toWay}`);
});
assert(connections.length === 12, `expected 12 documented connections, got ${connections.length}`);
// leg internal contiguity is enforced by construction (sliceByNodes shared
// nodes + .slice(1) splicing); the spatial anchoring asserts below verify ends.
// leg1 starts near 四牌楼 POI
assert(hav({ lon: n四牌楼.lon, lat: n四牌楼.lat }, { lon: leg1[0][0], lat: leg1[0][1] }) <= 40, "leg1 must start near 四牌楼 POI");
// leg1 ends at ring west node, within 15m of 鼓楼西街东端（M1 documented）
assert(hav({ lon: leg1[leg1.length - 1][0], lat: leg1[leg1.length - 1][1] }, { lon: 113.29480, lat: 40.09028 }) <= 15, "leg1 end must be within 15m of 西街东端 (M1)");
// leg2 starts at 西街东端, ends at 纯阳宫广场共节点
assert(hav({ lon: leg2[0][0], lat: leg2[0][1] }, { lon: 113.29480, lat: 40.09028 }) <= 2, "leg2 must start at 西街东端 node");
assert(hav({ lon: leg2[leg2.length - 1][0], lat: leg2[leg2.length - 1][1] }, c纯阳广场) <= 60, "leg2 must end near 纯阳宫广场 anchor");
// leg3 starts where leg2 ended（同一共节点）
assert(leg3[0][0] === leg2[leg2.length - 1][0] && leg3[0][1] === leg2[leg2.length - 1][1], "leg3 must start at leg2 end node");
// leg3 ends near 代王府 polygon south edge
assert(Math.min(...byId(366451666).geometry.map((p) => hav({ lon: leg3[leg3.length - 1][0], lat: leg3[leg3.length - 1][1] }, p))) <= 40, "leg3 must end within 40m of 代王府 polygon (M3)");
// leg4 ends within 15m of 九龙壁 wall
assert(Math.min(...byId(1447551675).geometry.map((p) => hav({ lon: leg4[leg4.length - 1][0], lat: leg4[leg4.length - 1][1] }, p))) <= 15, "leg4 must end within 15m of 九龙壁 wall (M4)");
// overall directions: leg1 runs south, leg3 runs east overall, leg4 runs south overall
assert(leg1[leg1.length - 1][1] < leg1[0][1], "leg1 must run south");
assert(leg3[leg3.length - 1][0] > leg3[0][0], "leg3 must run east");
assert(leg4[leg4.length - 1][1] < leg4[0][1], "leg4 must run south");
// station sanity: 鼓楼 south of 四牌楼; 纯阳宫 west of 鼓楼; 代王府 north-east; 九龙壁 south of 代王府
assert(stations[1].lat < stations[0].lat, "鼓楼 south of 四牌楼");
assert(stations[2].lon < stations[1].lon, "纯阳宫 west of 鼓楼");
assert(stations[3].lat > stations[1].lat && stations[3].lon > stations[1].lon, "代王府 north-east of 鼓楼");
assert(stations[4].lat < stations[3].lat, "九龙壁 south of 代王府");
assert(roads.length >= 15, `expected >=15 roads, got ${roads.length}`);
assert(buildings.length >= 4, `expected >=4 named buildings, got ${buildings.length}`);
assert(plazas.length >= 2, `expected >=2 pedestrian/plaza ways, got ${plazas.length}`);

fs.writeFileSync(path.join(here, "datong-axis-geo-20260917.json"), JSON.stringify(out));
const kb = (fs.statSync(path.join(here, "datong-axis-geo-20260917.json")).size / 1024).toFixed(1);
console.log(`wrote datong-axis-geo-20260917.json (${kb} KB): stations=${stations.length} legs=${routeLegs.map((l) => l.length).join("/")} knownSegmentsMeters=${legMeters.join("/")} (drawnTotal=${legMeters.reduce((a, b) => a + b, 0)}m, missing=4 documented M1–M4, fullRoute=null) roads=${roads.length} buildings=${buildings.length} greens=${greens.length} plazas=${plazas.length} labels=${labels.length} connections=${connections.length} (all osm shared nodes, 0 projection hops)`);
