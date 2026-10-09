// Extract a compact render-ready geo dataset for the datong-wall (大同古城墙步行线)
// map-source candidate from the Overpass snapshot datong-wall-osm-raw-20260916.json
// (kumi.systems mirror; osm_base 2026-07-28T02:16:18Z, ODbL © OpenStreetMap
// contributors; overpass-api.de returned HTTP 406 on 2026-09-16, mirror used
// instead — snapshot base date is older than the datong-city 2026-09-15 one;
// all anchor-critical features cross-verified present in BOTH snapshots:
// ways 1358507475/1357732442/1358507463/1358507462/1358507459/1313852568/586790924).
//
// P016–P020 discipline inherited from datong-city 20260916 revision:
//   - station anchors are feature anchors (polygon centroid / mapped way
//     midpoint), ALL approx:true, visitor_stop:false; none is a verified
//     visitor standing point or entrance.
//   - NO route legs are drawn: the wall-top promenade is not mapped in OSM
//     (no footway on the rampart in either snapshot). Drawing one would be a
//     fabricated path (P017). meta.missingSegments documents the whole
//     wall-top walk as unmapped/route_pending.
//   - no "surveyed"/"实测" wording anywhere (P018).
//   - fullRouteDistanceMeters is null; only known (drawn) ground-level
//     fragments would be countable, and none are drawn this round (P020).
// Output: datong-wall-geo-20260916.json (WGS84 lon/lat degrees), same folder.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(fs.readFileSync(path.join(here, "datong-wall-osm-raw-20260916.json"), "utf8"));
const BBOX = { minLon: 113.2880, maxLon: 113.3100, minLat: 40.0780, maxLat: 40.0960 };
const ways = raw.elements.filter((e) => e.type === "way" && e.geometry);
const byId = (id) => ways.find((w) => w.id === id);
const pts = (g) => g.map((p) => [+p.lon.toFixed(7), +p.lat.toFixed(7)]);
const hits = (g, m = 0) =>
  g.some((p) => p.lon > BBOX.minLon - m && p.lon < BBOX.maxLon + m && p.lat > BBOX.minLat - m && p.lat < BBOX.maxLat + m);
const centroid = (w) => {
  const g = w.geometry.slice(0, w.geometry.length - 1); // drop closing dup
  return { lon: g.reduce((s, p) => s + p.lon, 0) / g.length, lat: g.reduce((s, p) => s + p.lat, 0) / g.length };
};
const mid = (w) => {
  const g = w.geometry;
  const a = g[0], b = g[g.length - 1];
  return { lon: (a.lon + b.lon) / 2, lat: (a.lat + b.lat) / 2 };
};

// ── Station anchors ─────────────────────────────────────────────────────────
// stop 1 / intro 0.1 — 永泰门瓮城 pedestrian-area polygon centroid
// (way/1358507463, tagged name=瓮城). Feature anchor for the gate-court
// complex; the actual 登城口 is NOT located by this data (pendingGeo).
const c瓮城 = centroid(byId(1358507463));
// stop 3 — 东南角楼. The tower building itself is NOT mapped in OSM (checked
// both snapshots: no 雁塔/角楼 features anywhere). Anchor is an AREA ESTIMATE
// at the SE corner region of the wall ring: endpoint of city_wall fragment
// way/1313852568 (lon 113.2996, lat 40.0836) where the mapped corner-park
// footway cluster (ways 689756735–689756740) converges. Accuracy ≈ corner
// area, not the tower footprint.
const seCorner = { lon: 113.2996, lat: 40.0836 };
// stop 5 — 和阳门 gate passage: mapped footway tunnel way/1357732442
// (name=和阳门, layer=-1) midpoint. Ground-level passage evidence; the
// 下城口 (descent point) itself is unmapped → pendingGeo.
const c和阳门 = mid(byId(1357732442));

const stations = [
  { key: "intro", n: 0, label: "开场", lat: +c瓮城.lat.toFixed(7), lon: +c瓮城.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "永泰门瓮城 OSM way/1358507463 面质心（地理要素锚点；登城口未测绘，以现场标识为准）" },
  { key: "stop", n: 1, label: "永泰门瓮城", lat: +c瓮城.lat.toFixed(7), lon: +c瓮城.lon.toFixed(7), approx: true, anchor_kind: "feature_centroid", visitor_stop: false, note: "与开场同区：瓮城面质心；瓮城封闭与否以现场公告为准" },
  { key: "stop", n: 3, label: "东南角楼(转角区域)", lat: seCorner.lat, lon: seCorner.lon, approx: true, anchor_kind: "area_estimate", visitor_stop: false, note: "角楼建筑未测绘；锚点为城墙转角区域估计：city_wall way/1313852568 端点 + 转角公园步道群(689756735–740)汇合处；非角楼基座实测" },
  { key: "stop", n: 5, label: "和阳门", lat: +c和阳门.lat.toFixed(7), lon: +c和阳门.lon.toFixed(7), approx: true, anchor_kind: "feature_way_midpoint", visitor_stop: false, note: "和阳门 OSM way/1357732442（隧道式 footway，layer=-1）中点；门楼与下城口位置以现场标识为准" }
];
// Stations deliberately NOT placed (no honest anchor available):
const unplacedStations = [
  { n: 2, label: "城墙顶步道南段", reason: "移动章，无单点对象；墙顶步道在 OSM 无测绘几何，不设点位，避免虚构站位" },
  { n: 4, label: "雁塔", reason: "雁塔（城墙上新塔）在 OSM 无任何要素（两份快照均无）；位置 position_pending，待可靠来源后补点" }
];

// ── Context features ────────────────────────────────────────────────────────
const routeAreaWayIds = new Set([1358507459, 1358507460, 1358507461, 1358507462, 1358507463, 1358507465, 1358507469, 1358507475, 1357732442, 586790924]);
const roads = ways
  .filter((w) => w.tags.highway && hits(w.geometry) && (w.tags.name || routeAreaWayIds.has(w.id)))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const buildings = ways.filter((w) => w.tags.building && w.tags.name && hits(w.geometry)).map((w) => ({ name: w.tags.name, pts: pts(w.geometry) }));
const greens = ways
  .filter((w) => (["park", "garden"].includes(w.tags.leisure) || ["grass", "forest", "meadow"].includes(w.tags.landuse) || (w.tags.tourism === "attraction" && w.tags.name)) && hits(w.geometry))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const waterAreas = ways.filter((w) => w.tags.natural === "water" && hits(w.geometry)).map((w) => pts(w.geometry));
const waterLines = ways.filter((w) => w.tags.waterway && hits(w.geometry)).map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
const plazas = ways
  .filter((w) => (w.tags.highway === "pedestrian" && (w.tags.area === "yes" || w.tags.name)) && hits(w.geometry))
  .map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) }));
// mapped city_wall fragments (stub segments near gates/corner; the full ring
// is NOT mapped as city_wall in OSM — do not connect them into a fake ring)
const wallFragments = ways.filter((w) => w.tags.barrier === "city_wall").map((w) => ({ id: w.id, pts: pts(w.geometry) }));
// gate passages: named footway tunnels through the wall complex
const gatePassages = ways
  .filter((w) => w.tags.tunnel === "yes" && w.tags.name && /门$/.test(w.tags.name))
  .map((w) => ({ name: w.tags.name, id: w.id, pts: pts(w.geometry) }));

// labels anchored to real feature geometry (centroids/midpoints computed from
// the snapshot; no hand-placed coordinates)
const midOf = (w) => { const p = pts(w.geometry); return p[Math.floor(p.length / 2)]; };
const lbl = (text, lon, lat, zoomOnly) => ({ text, lon: +lon.toFixed(5), lat: +lat.toFixed(5), ...(zoomOnly ? { zoomOnly: true } : {}) });
const c永泰门广场 = centroid(byId(868202162));
const c和阳广场 = centroid(byId(1358377370));
const c善化寺广场 = centroid(byId(1358377375));
const c关城 = centroid(byId(1358507459));
const labels = [
  lbl("永泰门", c瓮城.lon, c瓮城.lat),
  lbl("永泰门广场", c永泰门广场.lon, c永泰门广场.lat),
  lbl("和阳门", c和阳门.lon, c和阳门.lat),
  lbl("和阳广场", c和阳广场.lon, c和阳广场.lat, true),
  lbl("善化寺广场", c善化寺广场.lon, c善化寺广场.lat, true),
  lbl("云路街", midOf(byId(586790920))[0], midOf(byId(586790920))[1]),
  lbl("永泰门内街", midOf(byId(1316124944))[0], midOf(byId(1316124944))[1], true),
  lbl("和阳门内街", midOf(ways.find((w) => w.tags.name === "和阳门内街"))[0], midOf(ways.find((w) => w.tags.name === "和阳门内街"))[1], true),
  lbl("关城", c关城.lon, c关城.lat, true),
  lbl("东南角楼(区域)", seCorner.lon, seCorner.lat)
];

const out = {
  meta: {
    source: "datong-wall-osm-raw-20260916.json (Overpass via overpass.kumi.systems 镜像, osm_base 2026-07-28T02:16:18Z, © OpenStreetMap contributors, ODbL)",
    sourceFallbackNote: "overpass-api.de 于 2026-09-16 返回 HTTP 406，改用 kumi 镜像；快照基期比 datong-city 的 2026-09-15 旧约 7 周。锚点关键要素（瓮城/月城/关城/永泰门/和阳门/city_wall 1313852568/steps 586790924）已在两份快照中交叉核实均存在。",
    geometryDiscipline: "全部几何取自 OSM 快照 way 几何；本团队未做现场测绘或现场核验（P018）",
    bbox: BBOX,
    projection: "equirectangular about bbox center, kx=111320*cos(lat0), ky=110574, north up",
    generated: "2026-09-16",
    stationAnchorPolicy: "站点为 OSM 要素锚点（面质心/通道中点）或明确标注的区域估计；全部 approx:true、visitor_stop:false（P016）；无一点位为已核实站位或入口",
    unplacedStations,
    routeLegs: [],
    missingSegments: [
      { segment: "永泰门登城口 → 墙顶 → 东南角楼 → 雁塔 → 和阳门下城口（全部墙顶步行段）", reason: "墙顶步道在两份 OSM 快照中均无测绘几何；按 P017 不画假路，整段 route_pending，现场按景区标识行走", countedInKnownSegments: false },
      { segment: "和阳门下城口（地面出口）", reason: "下城口位置无官方来源且 OSM 未测绘（pendingGeo），不设点不画线", countedInKnownSegments: false }
    ],
    knownSegmentsMeters: { perLeg: {}, drawnTotal: 0 },
    fullRouteDistanceMeters: null,
    fullRouteNote: "墙顶步行段未测绘，不存在可报告的已绘里程；正文与地图展示均不得给出总里程（P020）",
    walkabilityNote: "本数据层只证明：永泰门/和阳门地面通道、瓮城/月城/关城广场面、城墙残段几何、护城河与街道在 OSM 中的位置；不证明墙顶连通、登城口位置或当日开放（以现场标识为准）",
    notes: [
      "city_wall 在 OSM 仅 4 段短残段（门区/转角附近），未连接成环；本层按残段原样绘制，不补连成假城墙环。",
      "永泰门门区广场群（瓮城/月城/关城/东西耳城）有测绘面，与正文 1.1 的名称体系一致（W18 官方介绍的名称与 OSM 命名相符）。",
      "雁塔在两份快照中均无要素；第四站不设点位（见 unplacedStations）。",
      "第二站为墙顶移动章，无单点锚，不设点位。",
      "东墙内侧南北向街道（云路街/都司街/北都街）与城墙走势平行，可作走向参照；不据此推定墙顶可行走。"
    ]
  },
  stations,
  routeLegs: [],
  roads,
  buildings,
  greens,
  waterAreas,
  waterLines,
  plazas,
  wallFragments,
  gatePassages,
  labels
};

// ── Sanity checks ─────────────────────────────────────────────────────────
const assert = (cond, msg) => { if (!cond) { console.error("EXTRACT FAIL:", msg); process.exit(1); } };
assert(stations.length === 4, `need 4 placed station anchors (intro+1+3+5), got ${stations.length}`);
stations.forEach((s) => {
  assert(s.lon > BBOX.minLon && s.lon < BBOX.maxLon && s.lat > BBOX.minLat && s.lat < BBOX.maxLat, `station ${s.label} outside bbox`);
  assert(s.approx === true && s.visitor_stop === false, `station ${s.label} must be approximate, non-verified (P016)`);
});
assert(unplacedStations.length === 2, "stations 2 and 4 must stay unplaced");
assert(out.routeLegs.length === 0 && out.meta.missingSegments.length >= 2, "wall-top legs must be documented missing, not drawn");
assert(out.meta.fullRouteDistanceMeters === null, "full route distance must be null (P020)");
assert(wallFragments.length === 4, `expected 4 city_wall fragments, got ${wallFragments.length}`);
assert(gatePassages.length >= 4, `expected >=4 named gate passages, got ${gatePassages.length}`);
assert(waterAreas.length >= 2 && waterLines.length >= 1, "moat water missing");
assert(plazas.length >= 4, `expected >=4 plazas, got ${plazas.length}`);
assert(roads.length >= 40, `expected >=40 roads, got ${roads.length}`);
// 永泰门瓮城 must be south of 善化寺广场 (sanity: gate area at south edge)
assert(c瓮城.lat < 40.085, "瓮城 centroid should be at the south edge of the old town");
// 和阳门 passage must be east of the inner street grid
assert(c和阳门.lon > 113.299, "和阳门 passage should sit at the east wall line");

fs.writeFileSync(path.join(here, "datong-wall-geo-20260916.json"), JSON.stringify(out));
const kb = (fs.statSync(path.join(here, "datong-wall-geo-20260916.json")).size / 1024).toFixed(1);
console.log(`wrote datong-wall-geo-20260916.json (${kb} KB): stations=${stations.length} (unplaced: ${unplacedStations.map((s) => s.n).join("/")}) routeLegs=0 (wall-top unmapped, 2 documented missing) wallFragments=${wallFragments.length} gatePassages=${gatePassages.length} roads=${roads.length} buildings=${buildings.length} greens=${greens.length} water=${waterAreas.length}+${waterLines.length}L plazas=${plazas.length} labels=${labels.length}`);
