// Extract a compact render-ready geo dataset for the Yungang true-map review
// candidate from the frozen Overpass snapshot data/geo-source/yungang-osm-raw-20260914.json.
// Source discipline per data-expansion/editorial/yungang-real-map-20260914-v01.md:
// only OSM-surveyed geometry; station positions are the verified table in §4;
// route legs are the measured footway/Lotus-Avenue segments from §5 — no
// fabricated connectors to cave entrances, museum centroid is not an entrance.
// Output: data/geo-source/yungang-geo-20260915.json (WGS84 lon/lat degrees).
import fs from "node:fs";

const raw = JSON.parse(fs.readFileSync("data/geo-source/yungang-osm-raw-20260914.json", "utf8"));
const BBOX = { minLon: 113.1180, maxLon: 113.1345, minLat: 40.1048, maxLat: 40.1127 };
const byId = (id) => raw.elements.find((e) => e.id === id);
const pts = (g) => g.map((p) => [+p.lon.toFixed(7), +p.lat.toFixed(7)]);
const hits = (g, margin = 0.002) =>
  g.some((p) => p.lon > BBOX.minLon - margin && p.lon < BBOX.maxLon + margin && p.lat > BBOX.minLat - margin && p.lat < BBOX.maxLat + margin);

const ways = raw.elements.filter((e) => e.type === "way" && e.geometry);

// Stations: report §4 verified table (WGS84). approx flags per confidence column.
const stations = [
  { key: "intro", n: 0, label: "开场", lat: 40.109470, lon: 113.130320, approx: true, note: "窟前步道东端点（OSM way/184298959），途中听点，approximate" },
  { key: "stop", n: 1, label: "入口山崖", lat: 40.109665, lon: 113.129774, approx: true, note: "第1窟与第2窟OSM标注点之间，approximate" },
  { key: "stop", n: 2, label: "第 5 窟", lat: 40.110222, lon: 113.126058, approx: false, note: "OSM node/7034596820" },
  { key: "stop", n: 3, label: "第 6 窟", lat: 40.110231, lon: 113.125854, approx: false, note: "OSM node/12979306960" },
  { key: "stop", n: 4, label: "第 9-13 窟", lat: 40.110219, lon: 113.124967, approx: false, note: "OSM node/7972848788（第11-12窟，组锚点）" },
  { key: "stop", n: 5, label: "第 20 窟", lat: 40.110223, lon: 113.122761, approx: false, note: "OSM node/5740709321" },
  { key: "stop", n: 6, label: "云冈博物馆", lat: 40.108530, lon: 113.120432, approx: false, note: "OSM way/378457891 建筑面质心；≠出口" }
];

// Route legs (report §5, corrected per parent review 20260915): only measured
// OSM ways. The footway shares a node with Lotus Avenue's north end
// (113.1227709, 40.1100878) — leg1 must END at that junction. The earlier
// draft followed the footway 18m past the junction to its own west endpoint
// and added a 19m "join" back, i.e. a walk-out-and-backtrack artifact; that
// duplicated reverse segment is removed. The south turn onto Lotus Avenue is
// the surveyed path. No fabricated connectors remain, so no leg is dashed.
const nearestIdx = (g, lon, lat) => {
  let best = 0, bd = Infinity;
  g.forEach((p, i) => { const d = (p.lon - lon) ** 2 + (p.lat - lat) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
};
const slice = (g, i0, i1) => pts(i0 <= i1 ? g.slice(i0, i1 + 1) : g.slice(i1, i0 + 1).reverse());

const footway = byId(184298959).geometry;      // east 113.13032 -> west 113.12256
const lotus = byId(184229827).geometry;        // north 40.11009 -> south
const museumLink = byId(666314688).geometry;   // lotus -> museum NE corner

const s1 = stations[1];
const junction = lotus[0]; // shared node: footway x Lotus Avenue north end
const leg1 = slice(footway, nearestIdx(footway, s1.lon, s1.lat), nearestIdx(footway, junction.lon, junction.lat));
const leg3 = slice(lotus, 0, nearestIdx(lotus, museumLink[0].lon, museumLink[0].lat));
const leg4 = pts(museumLink); // ends at museum NE edge (40.10920,113.12088); line stops at building edge

// Cave entrance nodes -> small context labels (crowdsourced, not verified entrances)
const caves = raw.elements
  .filter((e) => e.tags?.natural === "cave_entrance" && e.lat > BBOX.minLat && e.lat < BBOX.maxLat && e.lon > BBOX.minLon && e.lon < BBOX.maxLon)
  .map((e) => {
    const m = /第(\d+)(?:[-–](\d+))?窟/.exec(e.tags.name || "");
    return { num: m ? m[1] + (m[2] ? "-" + m[2] : "") : "?", lat: e.lat, lon: e.lon };
  })
  .sort((a, b) => b.lon - a.lon); // numbers increase westward

const lake = byId(4013460);
const lakeOuter = lake.members.filter((m) => m.role === "outer" && m.geometry).map((m) => pts(m.geometry));
const lakeInner = lake.members.filter((m) => m.role === "inner" && m.geometry).map((m) => pts(m.geometry));

const out = {
  meta: {
    source: "data/geo-source/yungang-osm-raw-20260914.json (Overpass, 2026-09-14, ODbL)",
    bbox: BBOX,
    projection: "equirectangular about bbox center, kx=111320*cos(lat0), ky=110574, north up",
    generated: "2026-09-15"
  },
  stations,
  caves,
  cliff: ways.filter((w) => w.tags.natural === "cliff" && hits(w.geometry)).map((w) => pts(w.geometry)),
  waterLines: ways.filter((w) => w.tags.waterway && hits(w.geometry)).map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) })),
  waterAreas: [
    ...ways.filter((w) => (w.tags.natural === "water" || w.tags.water) && hits(w.geometry)).map((w) => pts(w.geometry)),
    ...lakeOuter
  ],
  lakeIslands: lakeInner,
  buildings: ways.filter((w) => w.tags.building && hits(w.geometry)).map((w) => ({ name: w.tags.name || "", pts: pts(w.geometry) })),
  footways: ways
    .filter((w) => ["footway", "steps", "path", "pedestrian", "service"].includes(w.tags.highway) && hits(w.geometry, 0.0005))
    .map((w) => pts(w.geometry)),
  greens: ways
    .filter((w) => w.geometry && (["park", "garden"].includes(w.tags.leisure) || ["grass", "forest", "meadow"].includes(w.tags.landuse) || ["wood", "scrub"].includes(w.tags.natural)) && hits(w.geometry))
    .map((w) => pts(w.geometry)),
  routeLegs: [leg1, leg3, leg4],
  // Place labels. 昙曜广场 deleted per parent review 20260915: the frozen
  // snapshot's only 昙曜 entity is relation/19323809 昙曜五窟 (caves 16-20 at
  // the cliff), not the plaza; no verified plaza position exists here.
  // 莲花大道 kept, anchored on way/184229827's surveyed southern stretch
  // (south of where the walking route turns off toward the museum).
  // zoomOnly labels (cave-group context) render only when zoomed in, so the
  // default overview stays decluttered and never crowds the numbered discs.
  labels: [
    { text: "十里河", lon: 113.1265, lat: 40.1072 },
    { text: "灵岩寺湖", lon: 113.1325, lat: 40.1078 },
    { text: "莲花大道", lon: 113.1226, lat: 40.1075 },
    { text: "云冈堡", lon: 113.1248, lat: 40.1124, zoomOnly: true },
    { text: "东 1-4窟", lon: 113.1293, lat: 40.1113, zoomOnly: true },
    { text: "中 5-13窟", lon: 113.1252, lat: 40.1113, zoomOnly: true },
    { text: "西 16-20窟", lon: 113.1218, lat: 40.1113, zoomOnly: true }
  ]
};

// Sanity checks against the report's verified facts.
const assert = (cond, msg) => { if (!cond) { console.error("EXTRACT FAIL:", msg); process.exit(1); } };
assert(out.cliff.length === 2, `expected 2 cliff ways, got ${out.cliff.length}`);
assert(out.caves.length >= 20, `expected >=20 cave nodes, got ${out.caves.length}`);
assert(out.buildings.length >= 20, `expected >=20 buildings in bbox, got ${out.buildings.length}`);
assert(out.footways.length >= 40, `expected >=40 footways, got ${out.footways.length}`);
assert(out.waterLines.length >= 1, "river line missing");
assert(out.routeLegs.length === 3 && out.routeLegs[0].length >= 10 && out.routeLegs[2].length === 8, "route legs malformed");
// leg1 ends at the footway x Lotus Avenue junction and leg3 starts there:
// continuous surveyed path, no backtracking spike, no connector segment.
const jlon = 113.1227709, jlat = 40.1100878;
const l0e = out.routeLegs[0][out.routeLegs[0].length - 1], l1s = out.routeLegs[1][0];
assert(Math.abs(l0e[0] - jlon) < 1e-6 && Math.abs(l0e[1] - jlat) < 1e-6, "leg1 must end at the Lotus Avenue junction");
assert(Math.abs(l1s[0] - jlon) < 1e-6 && Math.abs(l1s[1] - jlat) < 1e-6, "leg3 must start at the Lotus Avenue junction");
const cave20 = out.caves.find((c) => c.num === "20");
assert(cave20 && Math.abs(cave20.lon - stations[5].lon) < 0.0001, "station5 must sit on cave-20 node");

fs.writeFileSync("data/geo-source/yungang-geo-20260915.json", JSON.stringify(out));
const kb = (fs.statSync("data/geo-source/yungang-geo-20260915.json").size / 1024).toFixed(1);
console.log(`wrote data/geo-source/yungang-geo-20260915.json (${kb} KB): cliff=${out.cliff.length} water=${out.waterAreas.length}+${out.waterLines.length}L buildings=${out.buildings.length} footways=${out.footways.length} greens=${out.greens.length} caves=${out.caves.length} legs=${out.routeLegs.map((l) => l.length).join("/")}`);
