// Extract a compact render-ready geo dataset for the datong-city (辽金古城线)
// true-map candidate from the frozen Overpass snapshot
// datong-city-osm-raw-20260915.json (osm_base 2026-09-15T14:08:28Z, ODbL
// © OpenStreetMap contributors). 2026-09-16 revision for parent findings
// P016–P020 (parent-review-20260915-v01.md):
//   P016 — stations are OSM polygon centroids: they are feature anchors, NOT
//          verified visitor standing points; every station now carries
//          anchor_kind:"feature_centroid", visitor_stop:false, approx:true.
//   P017 — no more distance-capped projection "hops". Every leg junction is
//          now a real OSM shared node, and the three former hops are replaced
//          by mapped footway/crossing ways (1358679184 across 清远街,
//          1358377360/1358377359 into the 九龙壁 entrance footway,
//          1358377392/1436604670 into the 善化寺广场 footway). Connectivity
//          evidence = OSM shared nodes + mapped crossings; it is NOT
//          field-verified by this team (see meta.walkabilityNote).
//   P018 — no "surveyed"/"实测" wording: geometry is OSM-sourced, snapshot
//          dated, explicitly not field-surveyed.
//   P020 — distance accounting renamed: meta.knownSegmentsMeters covers only
//          drawn segments; meta.missingSegments lists the two documented
//          gaps; fullRouteDistanceMeters is null until the full walkable
//          route (incl. temple return leg) is verified.
// Output: datong-city-geo-20260916.json (WGS84 lon/lat degrees), same folder.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(fs.readFileSync(path.join(here, "datong-city-osm-raw-20260915.json"), "utf8"));
const BBOX = { minLon: 113.2852, maxLon: 113.2990, minLat: 40.0840, maxLat: 40.0930 };
const ways = raw.elements.filter((e) => e.type === "way" && e.geometry);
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
const sharedNode = (a, b) => byId(a).nodes.filter((n) => byId(b).nodes.includes(n))[0];
const geomAtNode = (id, nid) => byId(id).geometry[byId(id).nodes.indexOf(nid)];
// slice of way `id` between two of its OWN node ids (both must be on the way)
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
// Anchors are computed centroids of tagged OSM polygons. A polygon centroid
// is a geographic FEATURE anchor — it is not a verified visitor standing
// point and not an entrance. All stations are therefore approx:true and
// visitor_stop:false; on-site signage decides where a visitor actually stands.
const c广场 = centroid(byId(586790908));   // 华严广场 pedestrian area
const c山门 = centroid(byId(1193265719));  // 华严寺 山门
const c大殿 = centroid(byId(1193258833));  // 华严寺 大雄宝殿
const c薄伽 = centroid(byId(1193265713));  // 华严寺 薄伽教藏殿
const c九龙 = centroid(byId(1447551675));  // 九龙壁 壁体建筑
const c善化 = centroid(byId(366497911));   // 善化寺 attraction area

const stations = [
  { key: "intro", n: 0, label: "开场", lat: +c广场.lat.toFixed(7), lon: +c广场.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "华严广场 OSM way/586790908 面质心（地理要素锚点，非已核实站位）" },
  { key: "stop", n: 1, label: "华严寺山门", lat: +c山门.lat.toFixed(7), lon: +c山门.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/1193265719 山门建筑面质心（要素锚点；入口/站位以现场标识为准）" },
  { key: "stop", n: 2, label: "华严寺大雄宝殿", lat: +c大殿.lat.toFixed(7), lon: +c大殿.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/1193258833 建筑面质心（要素锚点，游客不能到达建筑中心）" },
  { key: "stop", n: 3, label: "薄伽教藏殿", lat: +c薄伽.lat.toFixed(7), lon: +c薄伽.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/1193265713 建筑面质心（要素锚点，游客不能到达建筑中心）" },
  { key: "stop", n: 4, label: "九龙壁外侧", lat: +c九龙.lat.toFixed(7), lon: +c九龙.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/1447551675 壁体建筑面质心（要素锚点；观看动线自北侧和阳街入景区，以现场标识为准）" },
  { key: "stop", n: 5, label: "善化寺", lat: +c善化.lat.toFixed(7), lon: +c善化.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "OSM way/366497911 景区面质心（要素锚点；入口在南侧天王殿一带，临善化寺广场与永泰门内街）" }
];

// ── Route legs (P017): every junction is a real OSM shared node; street─────
// crossings use mapped footway/crossing ways. No projection hops, no distance
// thresholds standing in for connectivity evidence.
const connections = []; // {leg, fromWay, toWay, node, kind}
const con = (leg, fromWay, toWay, node, kind) => connections.push({ leg, fromWay, toWay, node, kind });

// leg1 山门 -> 大雄宝殿 (寺内): starts at the east end of the temple path
// way/1193265709 (38m from the 山门 feature anchor — station-to-leg anchoring
// convention, see meta.notes), west along it to the point nearest the hall.
const p1193265709 = byId(1193265709).geometry;
const leg1start = pts([p1193265709[0]])[0];
const leg1 = [leg1start, ...slice(p1193265709, nearestIdx(p1193265709, leg1start[0], leg1start[1]), nearestIdx(p1193265709, c大殿.lon, c大殿.lat)).slice(1)];

// leg2 大雄宝殿 -> 薄伽教藏殿 (寺内): continue east on way/1193265709 to the
// node it shares with way/1193265704, then to the point nearest the hall.
const n709x704 = sharedNode(1193265709, 1193265704);
con(2, 1193265709, 1193265704, n709x704, "osm_shared_node");
const p704 = byId(1193265704).geometry;
const gNode = geomAtNode(1193265709, n709x704);
const iEnd1 = nearestIdx(p1193265709, c大殿.lon, c大殿.lat);
const iNode709 = nearestIdx(p1193265709, gNode.lon, gNode.lat);
const leg2 = [
  ...slice(p1193265709, iEnd1, iNode709),
  ...slice(p704, nearestIdx(p704, gNode.lon, gNode.lat), nearestIdx(p704, c薄伽.lon, c薄伽.lat)).slice(1)
];

// leg3 山门(出口) -> 九龙壁 (P017 rewrite, all shared-node):
//   footway 1452629385 east -> 下寺坡街 (pedestrian street, shared node)
//   -> north to node 12571500679, then MAPPED CROSSING footway 1358679184
//   across 清远街 to node 1617711615 (replaces the old 12.6m centerline hop)
//   -> 清远街 west segment east -> 钟楼环岛 north arc 586790921
//   -> 清远街 east segment -> 四牌楼 connectors 586790915 + 1316127589
//   -> 和阳街 to node 12571473158, then MAPPED SIDEWALK footways 1358377360
//   -> 1358377359 (shared nodes) to the 九龙壁景区 entrance footway
//   1444563888 (shared node 13254669750) -> to the point nearest the wall.
const pGate = byId(1452629385).geometry;
const pXsp = byId(362376224).geometry;      // 下寺坡街 (highway=pedestrian)
const pCross1 = byId(1358679184).geometry;  // mapped crossing over 清远街
const pQy1 = byId(378031714).geometry;      // 清远街 west segment
const pRing = byId(586790921).geometry;     // 钟楼环岛 north arc
const pQy2 = byId(586790923).geometry;      // 清远街 east segment
const pJ1 = byId(586790915).geometry;       // 四牌楼 SW connector
const pJ2 = byId(1316127589).geometry;      // 四牌楼 E connector
const pHy = byId(586790918).geometry;       // 和阳街
const pFw1 = byId(1358377360).geometry;     // 和阳街 sidewalk connector
const pFw2 = byId(1358377359).geometry;     // 和阳街 sidewalk (north side)
const pJl = byId(1444563888).geometry;      // 九龙壁景区 entrance footway
const nGateXsp = sharedNode(1452629385, 362376224);
con(3, 1452629385, 362376224, nGateXsp, "osm_shared_node");
const gGate = geomAtNode(1452629385, nGateXsp);
const leg3a = [...slice(pGate, nearestIdx(pGate, c山门.lon, c山门.lat), nearestIdx(pGate, gGate.lon, gGate.lat))];
const nXspCross = sharedNode(362376224, 1358679184); // 12571500679
con(3, 362376224, 1358679184, nXspCross, "osm_shared_node");
const leg3b = sliceByNodes(362376224, nGateXsp, nXspCross);
const nCrossQy = sharedNode(1358679184, 378031714); // 1617711615
con(3, 1358679184, 378031714, nCrossQy, "osm_mapped_crossing");
const leg3c = sliceByNodes(1358679184, nXspCross, nCrossQy);
const nQy1Ring = sharedNode(378031714, 586790921); // 5606283427 (ring arc west end)
con(3, 378031714, 586790921, nQy1Ring, "osm_shared_node");
const leg3d = sliceByNodes(378031714, nCrossQy, nQy1Ring);
// ring arc node order is east(5606282698)->west(5606283427); we travel
// west->east, so reverse it (the 20260915 draft silently jumped both arc
// ends — its leg3 was not actually contiguous; caught by joinExact asserts)
const leg3e = pts(pRing).reverse();
con(3, 586790921, 586790923, sharedNode(586790921, 586790923), "osm_shared_node");
const leg3f = pts(pQy2);
con(3, 586790923, 586790915, sharedNode(586790923, 586790915), "osm_shared_node");
const leg3g = pts(pJ1);
con(3, 586790915, 1316127589, sharedNode(586790915, 1316127589), "osm_shared_node");
const leg3h = pts(pJ2);
const nHyJ2 = sharedNode(1316127589, 586790918);
con(3, 1316127589, 586790918, nHyJ2, "osm_shared_node");
const nHyFw1 = sharedNode(586790918, 1358377360); // 12571473158
con(3, 586790918, 1358377360, nHyFw1, "osm_shared_node_sidewalk");
const leg3i = sliceByNodes(586790918, nHyJ2, nHyFw1);
const nFw1Fw2 = sharedNode(1358377360, 1358377359); // 12571473155
con(3, 1358377360, 1358377359, nFw1Fw2, "osm_shared_node");
const leg3j = sliceByNodes(1358377360, nHyFw1, nFw1Fw2);
const nFw2Jl = sharedNode(1358377359, 1444563888); // 13254669750
con(3, 1358377359, 1444563888, nFw2Jl, "osm_shared_node");
const leg3k = sliceByNodes(1358377359, nFw1Fw2, nFw2Jl);
const leg3l = slice(pJl, nearestIdx(pJl, geomAtNode(1444563888, nFw2Jl).lon, geomAtNode(1444563888, nFw2Jl).lat), nearestIdx(pJl, c九龙.lon, c九龙.lat));
const leg3 = [...leg3a, ...leg3b.slice(1), ...leg3c.slice(1), ...leg3d.slice(1), ...leg3e.slice(1), ...leg3f.slice(1), ...leg3g.slice(1), ...leg3h.slice(1), ...leg3i.slice(1), ...leg3j.slice(1), ...leg3k.slice(1), ...leg3l.slice(1)];

// leg4 九龙壁/和阳街 -> 善化寺天王殿前 (P017 rewrite, all shared-node):
// starts on 和阳街 at the same sidewalk node where leg3 stepped off the
// street (the in-scenic-area return to the gate is a documented missing
// segment, not redrawn). 和阳街 west -> 1316127589 -> 永泰街北 586790919 ->
// 1318430322 -> 鼓楼环岛 shorter arc (210188070) -> 永泰街南 210188072 ->
// 永泰门内街 1316124944 west to node 12571500654, then MAPPED footways
// 1358377392 -> 1436604670 (shared nodes, replaces the old 7.2m curb hop)
// -> 善化寺广场 footway 1358507454 north to 天王殿前.
const pYtb = byId(586790919).geometry;      // 永泰街 north segment
const pYtc = byId(1318430322).geometry;     // 永泰街 connector (ring north)
const pDrum = byId(210188070).geometry;     // 鼓楼环岛 ring
const pYtn = byId(210188072).geometry;      // 永泰街 south segment
const pYtm = byId(1316124944).geometry;     // 永泰门内街 middle segment
const pFw3 = byId(1358377392).geometry;     // mapped footway/crossing south of 永泰门内街
const pFw4 = byId(1436604670).geometry;     // mapped footway into 善化寺广场
const pSq = byId(1358507454).geometry;      // 善化寺广场 footway to 天王殿
const leg4a = sliceByNodes(586790918, nHyFw1, nHyJ2); // 和阳街 back west to 四牌楼
const leg4b = pts(pJ2).reverse();
con(4, 1316127589, 586790919, sharedNode(1316127589, 586790919), "osm_shared_node");
const leg4c = pts(pYtb);
con(4, 586790919, 1318430322, sharedNode(586790919, 1318430322), "osm_shared_node");
const leg4d = pts(pYtc);
const nRingN = sharedNode(1318430322, 210188070);
const nRingS = sharedNode(210188070, 210188072);
con(4, 1318430322, 210188070, nRingN, "osm_shared_node");
con(4, 210188070, 210188072, nRingS, "osm_shared_node");
const iRN = byId(210188070).nodes.indexOf(nRingN), iRS = byId(210188070).nodes.indexOf(nRingS);
// west arc: index runs 20 -> 19 -> ... -> 7 passing lon-min 113.294901
const west = []; { let i = iRN; while (true) { west.push(i); if (i === iRS) break; i = (i + 1) % pDrum.length; } }
const east = []; { let i = iRN; while (true) { east.push(i); if (i === iRS) break; i = (i - 1 + pDrum.length) % pDrum.length; } }
const arcLen = (idxs) => { let m = 0; for (let k = 1; k < idxs.length; k += 1) m += hav(pDrum[idxs[k - 1]], pDrum[idxs[k]]); return m; };
const arcIdx = arcLen(west) <= arcLen(east) ? west : east;
const leg4e = arcIdx.map((i) => pts([pDrum[i]])[0]);
const leg4f = pts(pYtn);
const nYtnYtm = sharedNode(210188072, 1316124944);
con(4, 210188072, 1316124944, nYtnYtm, "osm_shared_node");
const nYtmFw3 = sharedNode(1316124944, 1358377392); // 12571500654
con(4, 1316124944, 1358377392, nYtmFw3, "osm_shared_node_sidewalk");
const leg4g = sliceByNodes(1316124944, nYtnYtm, nYtmFw3);
const nFw3Fw4 = sharedNode(1358377392, 1436604670); // 12571500652
con(4, 1358377392, 1436604670, nFw3Fw4, "osm_shared_node");
const leg4h = sliceByNodes(1358377392, nYtmFw3, nFw3Fw4);
const nFw4Sq = sharedNode(1436604670, 1358507454); // 13281506038
con(4, 1436604670, 1358507454, nFw4Sq, "osm_shared_node");
const leg4i = sliceByNodes(1436604670, nFw3Fw4, nFw4Sq);
const leg4j = pts(pSq); // to 天王殿前广场北缘
const leg4 = [...leg4a, ...leg4b.slice(1), ...leg4c.slice(1), ...leg4d.slice(1), ...leg4e.slice(1), ...leg4f.slice(1), ...leg4g.slice(1), ...leg4h.slice(1), ...leg4i.slice(1), ...leg4j.slice(1)];

const routeLegs = [leg1, leg2, leg3, leg4];
const legMeters = routeLegs.map((l) => Math.round(legLen(l)));

// ── Context features ──────────────────────────────────────────────────────
const routeWayIds = new Set([1193265709, 1193265704, 1452629385, 362376224, 1358679184, 378031714, 586790921, 586790923, 586790915, 1316127589, 586790918, 1358377360, 1358377359, 1444563888, 586790919, 1318430322, 210188070, 210188072, 1316124944, 1358377392, 1436604670, 1358507454]);
const roads = ways
  .filter((w) => w.tags.highway && hits(w.geometry) && (w.tags.name || routeWayIds.has(w.id)))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const buildings = ways.filter((w) => w.tags.building && w.tags.name && hits(w.geometry)).map((w) => ({ name: w.tags.name, pts: pts(w.geometry) }));
const greens = ways
  .filter((w) => (["park", "garden"].includes(w.tags.leisure) || ["grass", "forest", "meadow"].includes(w.tags.landuse) || ["wood", "scrub"].includes(w.tags.natural) || (w.tags.tourism === "attraction" && w.tags.name)) && hits(w.geometry))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const waterAreas = ways.filter((w) => (w.tags.natural === "water" || w.tags.water) && hits(w.geometry)).map((w) => pts(w.geometry));
const waterLines = ways.filter((w) => w.tags.waterway && hits(w.geometry)).map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const plazas = ways
  .filter((w) => w.tags.highway === "pedestrian" && w.tags.area === "yes" && hits(w.geometry))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));

const labels = [
  { text: "清远街", lon: 113.2885, lat: 40.09246 },
  { text: "和阳街", lon: 113.2971, lat: 40.09228 },
  { text: "永泰街", lon: 113.29532, lat: 40.0876 },
  { text: "下寺坡街", lon: 113.29008, lat: 40.0894 },
  { text: "永泰门内街", lon: 113.2919, lat: 40.08486 },
  { text: "华严广场", lon: 113.2909, lat: 40.09144 },
  { text: "鼓楼", lon: 113.29542, lat: 40.09016 },
  { text: "钟楼", lon: 113.2923, lat: 40.09256 },
  { text: "四牌楼", lon: 113.29544, lat: 40.09252 },
  { text: "善化寺广场", lon: 113.2935, lat: 40.0851, zoomOnly: true },
  { text: "永泰门", lon: 113.29528, lat: 40.08452, zoomOnly: true },
  { text: "代王府", lon: 113.2973, lat: 40.09266, zoomOnly: true }
];

const out = {
  meta: {
    source: "datong-city-osm-raw-20260915.json (Overpass, osm_base 2026-09-15T14:08:28Z, © OpenStreetMap contributors, ODbL)",
    geometryDiscipline: "全部几何取自 OSM 快照 way 几何；本团队未做现场测绘或现场核验（P018）",
    bbox: BBOX,
    projection: "equirectangular about bbox center, kx=111320*cos(lat0), ky=110574, north up",
    generated: "2026-09-16",
    stationAnchorPolicy: "站点为 OSM 面要素质心（anchor_kind=feature_centroid），是地理要素锚点，不是已核实的游客站位或入口；全部 approx:true、visitor_stop:false（P016）",
    connections,
    knownSegmentsMeters: {
      perLeg: { leg1_山门至大殿: legMeters[0], leg2_大殿至薄伽教藏殿: legMeters[1], leg3_山门出口至九龙壁: legMeters[2], leg4_和阳街至善化寺天王殿前: legMeters[3] },
      drawnTotal: legMeters.reduce((a, b) => a + b, 0)
    },
    missingSegments: [
      { segment: "薄伽教藏殿 → 华严寺山门出口（寺内回返段）", reason: "OSM 寺内步道碎且无连续已标路径，游客按现场标识回返；不画假路，leg3 自山门出口重新开始", countedInKnownSegments: false },
      { segment: "九龙壁壁前 → 和阳街出口（景区内回返段）", reason: "与入口步道同线往返，未重绘；leg4 自和阳街人行道节点 12571473158 重新开始", countedInKnownSegments: false }
    ],
    fullRouteDistanceMeters: null,
    fullRouteNote: "完整游览步行线（含两段回返与寺内移动）未经核实连通前，不存在可用的全程里程数字（P020）；正文与地图展示均不得给出总里程",
    walkabilityNote: "leg 连通依据：除 leg1 起点锚距外，全部 way 衔接为 OSM 共节点（含已测绘人行横道 way/1358679184 与人行步道链 1358377360/1358377359、1358377392/1436604670）；未由本团队现场核验，通行与开放以现场标识为准（P017）",
    notes: [
      "leg1/leg2 为华严寺寺内 OSM 步道几何。",
      "leg3/leg4 在和阳街有约 450m 真实往返重叠（古城该片区唯一东西向主街），按 OSM 几何保留。",
      "鼓楼环岛取较短一侧弧（西弧），两侧均为 way/210188070 的组成部分。",
      "南城墙墙体（barrier=city_wall 各 way）在 bbox 南缘之外（lat≤40.0837），未纳入；护城河（waterway=canal）与永泰门瓮城/月城广场标示古城南界。"
    ]
  },
  stations,
  routeLegs,
  roads,
  buildings,
  greens,
  waterAreas,
  waterLines,
  plazas,
  labels
};

// ── Sanity checks ─────────────────────────────────────────────────────────
const assert = (cond, msg) => { if (!cond) { console.error("EXTRACT FAIL:", msg); process.exit(1); } };
assert(stations.length === 6 && stations.filter((s) => s.key === "stop").length === 5, "need 5 stops + intro");
stations.forEach((s) => {
  assert(s.lon > BBOX.minLon && s.lon < BBOX.maxLon && s.lat > BBOX.minLat && s.lat < BBOX.maxLat, `station ${s.label} outside bbox`);
  assert(s.approx === true && s.anchor_kind === "feature_centroid" && s.visitor_stop === false, `station ${s.label} must be an approximate feature anchor (P016)`);
});
assert(routeLegs.length === 4, "need 4 route legs");
// P017: every leg splice point consumed above must be a genuine shared node —
// sliceByNodes already hard-fails otherwise; also require zero projection hops
assert(connections.length === 20, `expected 20 documented shared-node connections, got ${connections.length}`);
connections.forEach((c) => {
  assert(byId(c.fromWay).nodes.includes(c.node) && byId(c.toWay).nodes.includes(c.node), `connection node ${c.node} not shared by ${c.fromWay}/${c.toWay}`);
});
// consecutive leg pieces join exactly (shared geometry at splice points)
const joinExact = (a, b, tag) => assert(a[a.length - 1][0] === b[0][0] && a[a.length - 1][1] === b[0][1], `leg pieces not contiguous at ${tag}`);
[[leg3a, leg3b, "3a/3b"], [leg3b, leg3c, "3b/3c"], [leg3c, leg3d, "3c/3d"], [leg3d, leg3e, "3d/3e"], [leg3e, leg3f, "3e/3f"], [leg3f, leg3g, "3f/3g"], [leg3g, leg3h, "3g/3h"], [leg3h, leg3i, "3h/3i"], [leg3i, leg3j, "3i/3j"], [leg3j, leg3k, "3j/3k"], [leg3k, leg3l, "3k/3l"],
 [leg4a, leg4b, "4a/4b"], [leg4b, leg4c, "4b/4c"], [leg4c, leg4d, "4c/4d"], [leg4d, leg4e, "4d/4e"], [leg4e, leg4f, "4e/4f"], [leg4f, leg4g, "4f/4g"], [leg4g, leg4h, "4g/4h"], [leg4h, leg4i, "4h/4i"], [leg4i, leg4j, "4i/4j"]].forEach(([a, b, t]) => joinExact(a, b, t));
// station discs anchor within walking distance of their leg starts
assert(hav(c山门, { lon: leg1[0][0], lat: leg1[0][1] }) <= 45, "leg1 must start near 山门");
assert(hav(c山门, { lon: leg3[0][0], lat: leg3[0][1] }) <= 45, "leg3 must start near 山门");
// leg3 ends by the 九龙壁 wall; leg4 ends at the 善化寺广场 footway north end
const wallG = byId(1447551675).geometry;
assert(Math.min(...wallG.map((p) => hav({ lon: leg3[leg3.length - 1][0], lat: leg3[leg3.length - 1][1] }, p))) <= 15, "leg3 must end within 15m of the 九龙壁 wall way");
assert(hav({ lon: leg4[leg4.length - 1][0], lat: leg4[leg4.length - 1][1] }, { lon: 113.293649, lat: 40.085561 }) <= 2, "leg4 must end at the 善化寺广场 footway north end");
const c天王 = centroid(byId(1358507433));
assert(hav({ lon: leg4[leg4.length - 1][0], lat: leg4[leg4.length - 1][1] }, c天王) <= 40, "leg4 must end by 善化寺天王殿 (entrance)");
// legs ordered sanity: leg3 runs east overall, leg4 runs south overall
assert(leg3[leg3.length - 1][0] > leg3[0][0], "leg3 must run east");
assert(leg4[leg4.length - 1][1] < leg4[0][1], "leg4 must run south");
assert(stations[1].lon > stations[2].lon, "山门 must be east of 大雄宝殿");
assert(buildings.length >= 25, `expected >=25 named buildings, got ${buildings.length}`);
assert(roads.length >= 60, `expected >=60 roads, got ${roads.length}`);
assert(waterAreas.length >= 1 && waterLines.length >= 1, "moat water missing");
assert(plazas.length >= 4, `expected >=4 plaza areas, got ${plazas.length}`);

fs.writeFileSync(path.join(here, "datong-city-geo-20260916.json"), JSON.stringify(out));
const kb = (fs.statSync(path.join(here, "datong-city-geo-20260916.json")).size / 1024).toFixed(1);
console.log(`wrote datong-city-geo-20260916.json (${kb} KB): stations=${stations.length} legs=${routeLegs.map((l) => l.length).join("/")} knownSegmentsMeters=${legMeters.join("/")} (drawnTotal=${legMeters.reduce((a, b) => a + b, 0)}m, missing=2 documented, fullRoute=null) roads=${roads.length} buildings=${buildings.length} greens=${greens.length} water=${waterAreas.length}+${waterLines.length}L plazas=${plazas.length} labels=${labels.length} connections=${connections.length} (all osm shared nodes, 0 projection hops)`);
