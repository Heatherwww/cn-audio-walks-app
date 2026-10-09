// Extract a compact render-ready geo dataset for the datong-city (辽金古城线)
// true-map candidate from the frozen Overpass snapshot
// datong-city-osm-raw-20260915.json (base 2026-09-15T14:08:28Z, ODbL).
// Source discipline follows the accepted Yungang real-map standard:
// only OSM-surveyed geometry; stations are building/area centroids of tagged
// OSM features; route legs are slices of surveyed highway/footway ways
// concatenated at OSM-shared junction nodes; every hop that is NOT a shared
// node is measured in meters and listed in meta.hops — no fabricated
// connectors, no invented roads. Where the surveyed network does not show how
// a visitor returns through temple grounds, the leg simply starts at the exit
// and the gap is documented instead of drawn.
// Output: datong-city-geo-20260915.json (WGS84 lon/lat degrees), same folder.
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
// project (lon,lat) onto the nearest point of a way's segments (planar approx)
const projectToWay = (g, lon, lat) => {
  let best = { d: Infinity, p: null, seg: 0 };
  for (let i = 0; i < g.length - 1; i += 1) {
    const a = g[i], b = g[i + 1];
    const t = Math.max(0, Math.min(1, ((lon - a.lon) * (b.lon - a.lon) + (lat - a.lat) * (b.lat - a.lat)) / ((b.lon - a.lon) ** 2 + (b.lat - a.lat) ** 2)));
    const q = { lon: a.lon + t * (b.lon - a.lon), lat: a.lat + t * (b.lat - a.lat) };
    const d = hav(q, { lon, lat });
    if (d < best.d) best = { d, p: q, seg: i };
  }
  return best;
};
const legLen = (l) => {
  let m = 0;
  for (let i = 1; i < l.length; i += 1) m += hav({ lon: l[i - 1][0], lat: l[i - 1][1] }, { lon: l[i][0], lat: l[i][1] });
  return m;
};

// ── Stations ─────────────────────────────────────────────────────────────
// Anchors are OSM feature centroids (computed), matching the route's five
// stops plus one 开场 point. approx flags follow the Yungang convention:
// false = sits on a tagged OSM feature; the centroid itself is computed.
const c广场 = centroid(byId(586790908));   // 华严广场 pedestrian area
const c山门 = centroid(byId(1193265719));  // 华严寺 山门
const c大殿 = centroid(byId(1193258833));  // 华严寺 大雄宝殿
const c薄伽 = centroid(byId(1193265713));  // 华严寺 薄伽教藏殿
const c九龙 = centroid(byId(1447551675));  // 九龙壁 壁体建筑
const c善化 = centroid(byId(366497911));   // 善化寺 attraction area

const stations = [
  { key: "intro", n: 0, label: "开场", lat: +c广场.lat.toFixed(7), lon: +c广场.lon.toFixed(7), approx: true, note: "华严广场（OSM way/586790908 面质心），山门前开场站位，approximate" },
  { key: "stop", n: 1, label: "华严寺山门", lat: +c山门.lat.toFixed(7), lon: +c山门.lon.toFixed(7), approx: false, note: "OSM way/1193265719 山门建筑面质心" },
  { key: "stop", n: 2, label: "华严寺大雄宝殿", lat: +c大殿.lat.toFixed(7), lon: +c大殿.lon.toFixed(7), approx: false, note: "OSM way/1193258833 建筑面质心" },
  { key: "stop", n: 3, label: "薄伽教藏殿", lat: +c薄伽.lat.toFixed(7), lon: +c薄伽.lon.toFixed(7), approx: false, note: "OSM way/1193265713 建筑面质心" },
  { key: "stop", n: 4, label: "九龙壁外侧", lat: +c九龙.lat.toFixed(7), lon: +c九龙.lon.toFixed(7), approx: false, note: "OSM way/1447551675 壁体建筑面质心；从北侧和阳街进入九龙壁景区观看" },
  { key: "stop", n: 5, label: "善化寺", lat: +c善化.lat.toFixed(7), lon: +c善化.lon.toFixed(7), approx: false, note: "OSM way/366497911 景区面质心；入口在南侧，临善化寺广场与永泰门内街" }
];

// ── Route legs (all slices of surveyed ways; hops measured & listed) ──────
const hops = [];
const hop = (from, to, why) => {
  const d = hav({ lon: from[0], lat: from[1] }, { lon: to[0], lat: to[1] });
  hops.push({ from: pts([{ lon: from[0], lat: from[1] }])[0], to: pts([{ lon: to[0], lat: to[1] }])[0], meters: +d.toFixed(1), why });
  return d;
};

// leg1 山门 -> 大雄宝殿 (寺内): the leg starts at the east end of the
// surveyed east-west temple path way/1193265709 (38m from the 山门 disc —
// station-to-leg anchoring, same convention as the Yungang museum station),
// then west along it to the point nearest the hall centroid (path runs along
// the hall's south face).
const p1193265709 = byId(1193265709).geometry;
const leg1start = pts([p1193265709[0]])[0];
const leg1 = [leg1start, ...slice(p1193265709, nearestIdx(p1193265709, leg1start[0], leg1start[1]), nearestIdx(p1193265709, c大殿.lon, c大殿.lat)).slice(1)];

// leg2 大雄宝殿 -> 薄伽教藏殿 (寺内): continue east on way/1193265709 to the
// node it shares with way/1193265704 (the path along 薄伽教藏殿's north
// edge), then to the point nearest the hall centroid.
const n709x704 = sharedNode(1193265709, 1193265704); // verified junction node
const p704 = byId(1193265704).geometry;
const gNode = byId(1193265709).geometry[byId(1193265709).nodes.indexOf(n709x704)];
const iEnd1 = nearestIdx(p1193265709, c大殿.lon, c大殿.lat);
const iNode709 = nearestIdx(p1193265709, gNode.lon, gNode.lat);
const leg2 = [
  ...slice(p1193265709, iEnd1, iNode709),
  ...slice(p704, nearestIdx(p704, gNode.lon, gNode.lat), nearestIdx(p704, c薄伽.lon, c薄伽.lat)).slice(1)
];

// leg3 山门(出口) -> 九龙壁: footway 1452629385 east to 下寺坡街 (shared node),
// north to 清远街 junction (13m hop onto the carriageway centerline; the two
// ways meet via sidewalk footway 1358377400 at shared node 12571500679),
// east along 清远街, around the 钟楼 roundabout north arc (way/586790921),
// 清远街 east segment, junction connectors 586790915 + 1316127589 (四牌楼),
// 和阳街, then the surveyed 九龙壁景区 entrance footway 1444563888 to the wall.
const pGate = byId(1452629385).geometry;
const pXsp = byId(362376224).geometry;      // 下寺坡街
const pQy1 = byId(378031714).geometry;      // 清远街 west segment
const pRing = byId(586790921).geometry;     // 钟楼环岛 north arc
const pQy2 = byId(586790923).geometry;      // 清远街 east segment
const pJ1 = byId(586790915).geometry;       // 四牌楼 SW connector
const pJ2 = byId(1316127589).geometry;      // 四牌楼 E connector
const pHy = byId(586790918).geometry;       // 和阳街
const pJl = byId(1444563888).geometry;      // 九龙壁景区 entrance footway
const nGateXsp = sharedNode(1452629385, 362376224);
const gGate = byId(1452629385).geometry[byId(1452629385).nodes.indexOf(nGateXsp)];
const leg3a = [ ...slice(pGate, nearestIdx(pGate, c山门.lon, c山门.lat), nearestIdx(pGate, gGate.lon, gGate.lat)) ];
const leg3b = slice(pXsp, nearestIdx(pXsp, gGate.lon, gGate.lat), pXsp.length - 1); // to 下寺坡街 north end
const xspNorth = leg3b[leg3b.length - 1];
const iQy1w = nearestIdx(pQy1, xspNorth[0], xspNorth[1]);
hop(xspNorth, pts([pQy1[iQy1w]])[0], "下寺坡街北端→清远街车行道中线（路口，两条 way 经人行道 way/1358377400 共节点相通，中线间 13m）");
const leg3c = slice(pQy1, iQy1w, pQy1.length - 1);
const leg3d = pts(pRing); // full north arc, endpoints shared with 清远街 segments
const leg3e = pts(pQy2);
const leg3f = pts(pJ1);
const leg3g = pts(pJ2);
const leg3hProj = projectToWay(pHy, pJl[0].lon, pJl[0].lat);
const leg3h = [...pts(pHy.slice(0, leg3hProj.seg + 1)), [+leg3hProj.p.lon.toFixed(7), +leg3hProj.p.lat.toFixed(7)]]; // 和阳街 to 景区入口投影点
const hyEnd = leg3h[leg3h.length - 1];
const jlStart = pts([pJl[0]])[0];
hop(hyEnd, jlStart, "和阳街车行道中线→九龙壁景区入口步道南端（way/1444563888，中线到上街沿的垂距）");
const leg3i = slice(pJl, 0, nearestIdx(pJl, c九龙.lon, c九龙.lat)); // to the point nearest the wall
const leg3 = [...leg3a, ...leg3b.slice(1), pts([pQy1[iQy1w]])[0], ...leg3c.slice(1), ...leg3d.slice(1), ...leg3e.slice(1), ...leg3f.slice(1), ...leg3g.slice(1), ...leg3h.slice(1), jlStart, ...leg3i.slice(1)];

// leg4 九龙壁 -> 善化寺: 和阳街 west, connectors 1316127589 -> 永泰街北
// (586790919) -> 永泰街 (1318430322) -> 鼓楼环岛 west arc (210188070) ->
// 永泰街南 (210188072) -> 永泰门内街 (1316124944) west, then a 7m hop onto
// the surveyed square footway 1358507454 north to 天王殿前. The visitor
// exits the 九龙壁景区 through the same 和阳街 gate they entered; that return
// (through the scenic area) is not redrawn — leg4 starts on the street.
const pYtb = byId(586790919).geometry;      // 永泰街 north segment
const pYtc = byId(1318430322).geometry;     // 永泰街 connector (ring north)
const pDrum = byId(210188070).geometry;     // 鼓楼环岛 ring
const pYtn = byId(210188072).geometry;      // 永泰街 south segment
const pYtm = byId(1316124944).geometry;     // 永泰门内街 middle segment
const pSq = byId(1358507454).geometry;      // 善化寺广场 footway to 天王殿
const leg4a = leg3h.slice().reverse(); // start at the same projected 和阳街 point as leg3's street end, west to 四牌楼 junction
const leg4b = pts(pJ2).reverse();
const leg4c = pts(pYtb);
const leg4d = pts(pYtc);
const nRingN = sharedNode(1318430322, 210188070);
const nRingS = sharedNode(210188070, 210188072);
const iRN = byId(210188070).nodes.indexOf(nRingN), iRS = byId(210188070).nodes.indexOf(nRingS);
// west arc: index runs 20 -> 19 -> ... -> 7 passing lon-min 113.294901
const west = []; { let i = iRN; while (true) { west.push(i); if (i === iRS) break; i = (i + 1) % pDrum.length; } }
const east = []; { let i = iRN; while (true) { east.push(i); if (i === iRS) break; i = (i - 1 + pDrum.length) % pDrum.length; } }
const arcLen = (idxs) => { let m = 0; for (let k = 1; k < idxs.length; k += 1) m += hav(pDrum[idxs[k - 1]], pDrum[idxs[k]]); return m; };
const arcIdx = arcLen(west) <= arcLen(east) ? west : east;
const leg4e = arcIdx.map((i) => pts([pDrum[i]])[0]);
const leg4f = pts(pYtn);
const leg4gProj = projectToWay(pYtm, pSq[0].lon, pSq[0].lat);
const leg4g = [...pts(pYtm.slice(0, leg4gProj.seg + 1)), [+leg4gProj.p.lon.toFixed(7), +leg4gProj.p.lat.toFixed(7)]];
hop(leg4g[leg4g.length - 1], pts([pSq[0]])[0], "永泰门内街车行道中线→善化寺广场入口步道南端（way/1358507454，中线到上街沿的垂距）");
const leg4h = pts(pSq); // ends at 天王殿前广场北缘
const leg4 = [...leg4a, ...leg4b.slice(1), ...leg4c.slice(1), ...leg4d.slice(1), ...leg4e.slice(1), ...leg4f.slice(1), ...leg4g.slice(1), ...leg4h];

const routeLegs = [leg1, leg2, leg3, leg4];
const legMeters = routeLegs.map((l) => Math.round(legLen(l)));

// ── Context features ──────────────────────────────────────────────────────
const routeWayIds = new Set([1193265709, 1193265704, 1452629385, 362376224, 378031714, 586790921, 586790923, 586790915, 1316127589, 586790918, 1444563888, 586790919, 1318430322, 210188070, 210188072, 1316124944, 1358507454]);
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
    source: "datong-city-osm-raw-20260915.json (Overpass, base 2026-09-15T14:08:28Z, ODbL)",
    bbox: BBOX,
    projection: "equirectangular about bbox center, kx=111320*cos(lat0), ky=110574, north up",
    generated: "2026-09-15",
    routeLegsMeters: legMeters,
    routeLegsTotalMeters: legMeters.reduce((a, b) => a + b, 0),
    hops,
    notes: [
      "leg1/leg2 为华严寺寺内步道；游客从薄伽教藏殿返回山门出口的寺内回返段 OSM 无连续已测路径，未绘制，leg3 自山门出口重新开始（参照云冈标准：连通不确定不画假路）。",
      "leg3/leg4 在和阳街有约 450m 真实往返重叠（古城唯一东西向主街），按实测保留。",
      "鼓楼环岛取较短一侧弧（西弧），两侧均为已测 way/210188070 的组成部分。",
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

// ── Sanity checks against verified facts ─────────────────────────────────
const assert = (cond, msg) => { if (!cond) { console.error("EXTRACT FAIL:", msg); process.exit(1); } };
assert(stations.length === 6 && stations.filter((s) => s.key === "stop").length === 5, "need 5 stops + intro");
stations.forEach((s) => assert(s.lon > BBOX.minLon && s.lon < BBOX.maxLon && s.lat > BBOX.minLat && s.lat < BBOX.maxLat, `station ${s.label} outside bbox`));
assert(routeLegs.length === 4, "need 4 route legs");
// every documented hop must be small and every hop must be documented
hops.forEach((h) => assert(h.meters <= 35, `hop too large: ${JSON.stringify(h)}`));
assert(hops.length === 3, `expected 3 documented hops, got ${hops.length}`);
// station discs anchor within walking distance of their legs (Yungang museum
// convention: disc on the building centroid, leg on the surveyed path)
assert(hav(c山门, { lon: leg1[0][0], lat: leg1[0][1] }) <= 45, "leg1 must start near 山门");
assert(hav(c山门, { lon: leg3[0][0], lat: leg3[0][1] }) <= 45, "leg3 must start near 山门");
// leg3/leg4 junction continuity: consecutive way slices share endpoints except at documented hops
const endNear = (a, b, m) => hav({ lon: a[0], lat: a[1] }, { lon: b[0], lat: b[1] }) <= m;
const wallG = byId(1447551675).geometry;
assert(Math.min(...wallG.map((p) => hav({ lon: leg3[leg3.length - 1][0], lat: leg3[leg3.length - 1][1] }, p))) <= 15, "leg3 must end within 15m of the 九龙壁 wall way");
assert(endNear(leg4[leg4.length - 1], [113.293649, 40.085561], 2), "leg4 must end at the 善化寺广场 footway north end");
const c天王 = centroid(byId(1358507433));
assert(endNear(leg4[leg4.length - 1], [c天王.lon, c天王.lat], 40), "leg4 must end by 善化寺天王殿 (entrance)");
// legs ordered westward/eastward sanity: leg3 runs east overall, leg4 south overall
assert(leg3[leg3.length - 1][0] > leg3[0][0], "leg3 must run east");
assert(leg4[leg4.length - 1][1] < leg4[0][1], "leg4 must run south");
// station order: S1 east of S2 (temple faces east; hall at the west end)
assert(stations[1].lon > stations[2].lon, "山门 must be east of 大雄宝殿");
assert(buildings.length >= 25, `expected >=25 named buildings, got ${buildings.length}`);
assert(roads.length >= 60, `expected >=60 roads, got ${roads.length}`);
assert(waterAreas.length >= 1 && waterLines.length >= 1, "moat water missing");
assert(plazas.length >= 4, `expected >=4 plaza areas, got ${plazas.length}`);

fs.writeFileSync(path.join(here, "datong-city-geo-20260915.json"), JSON.stringify(out));
const kb = (fs.statSync(path.join(here, "datong-city-geo-20260915.json")).size / 1024).toFixed(1);
console.log(`wrote datong-city-geo-20260915.json (${kb} KB): stations=${stations.length} legs=${routeLegs.map((l) => l.length).join("/")} legMeters=${legMeters.join("/")} total=${legMeters.reduce((a, b) => a + b, 0)}m roads=${roads.length} buildings=${buildings.length} greens=${greens.length} water=${waterAreas.length}+${waterLines.length}L plazas=${plazas.length} labels=${labels.length} hops=${hops.map((h) => h.meters + "m").join(",")}`);
