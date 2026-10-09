// Build the native miniprogram layout entry for Yungang from the verified
// render dataset data/geo-source/yungang-geo-20260915.json (OSM-derived; see
// data-expansion/editorial/yungang-real-map-20260914-v01.md §4/§5 for the
// verified station table and walking legs). Output: replaces the `yungang`
// entry in data/route-layout.json (previously anchorOnly schematic).
//
// Canvas-space convention matches the existing route page (960x680 space,
// content center (480,340), 0.625 canvas units per meter, north up):
//   x = 480 + (lon - lon0) * 111320*cos(lat0) * 0.625
//   y = 340 + (lat0 - lat) * 110574 * 0.625
// The page's toCanvas() subtracts a further 170 from y at draw time; geoFit
// is stored in unshifted canvas space and the page applies the same shift.
//
// geoFit (opt-in, Yungang only): the bbox-fit window the native renderer uses
// instead of the global stop-driven mapTransform. South edge cropped to
// 40.1058 (parent review: south farmland/blank share was too large) while the
// river and cliff both stay in frame; ~14-unit margin all around.
import fs from "node:fs";

const geo = JSON.parse(fs.readFileSync("data/geo-source/yungang-geo-20260915.json", "utf8"));
const BB = geo.meta.bbox;
const lat0 = (BB.minLat + BB.maxLat) / 2, lon0 = (BB.minLon + BB.maxLon) / 2;
const KX = 111320 * Math.cos((lat0 * Math.PI) / 180), KY = 110574;
const S0 = 0.625, CX = 480, CY = 340;
const rnd = (v) => Math.round(v * 10) / 10;
const toCanvas = (lon, lat) => [rnd(CX + (lon - lon0) * KX * S0), rnd(CY + (lat0 - lat) * KY * S0)];
const proj = (pts) => pts.map((p) => toCanvas(p[0], p[1]));

const stations = geo.stations;
const stopsXy = stations.filter((s) => s.key === "stop").sort((a, b) => a.n - b.n).map((s) => toCanvas(s.lon, s.lat));
const introXy = toCanvas(stations.find((s) => s.key === "intro").lon, stations.find((s) => s.key === "intro").lat);

// geoFit window in canvas space: full bbox lon range; lat 40.1127..40.1058.
const winLon = [BB.minLon, BB.maxLon], winLat = [40.1058, 40.1127];
const nw = toCanvas(winLon[0], winLat[1]), se = toCanvas(winLon[1], winLat[0]);
const M = 14;
const geoFit = { minX: rnd(nw[0] - M), minY: rnd(nw[1] - M), maxX: rnd(se[0] + M), maxY: rnd(se[1] + M) };

const entry = {
  anchorName: "云冈石窟",
  bbox: [BB.minLat, BB.minLon, BB.maxLat, BB.maxLon],
  confident: 0.9,
  stopsXy,
  introXy,
  geoFit,
  features: {
    green: geo.greens.map(proj),
    water: geo.waterAreas.map(proj),
    waterLines: geo.waterLines.map((w) => ({ name: w.name, pts: proj(w.pts) })),
    buildings: geo.buildings.map((b) => ({ name: b.name, pts: proj(b.pts) })),
    cliff: geo.cliff.map(proj),
    roads: geo.footways.map(proj),
    routeLegs: geo.routeLegs.map(proj),
    // no joinLegIndex: all legs are surveyed path (parent review 20260915
    // removed the backtracking spike + join), so every leg draws solid
    caves: geo.caves.map((c) => ({ num: c.num, p: toCanvas(c.lon, c.lat) })),
    labels: geo.labels.map((l) => ({ text: l.text, zoomOnly: !!l.zoomOnly, p: toCanvas(l.lon, l.lat) }))
  }
};

// Sanity checks against the ledger's verified facts.
const assert = (cond, msg) => { if (!cond) { console.error("LAYOUT FAIL:", msg); process.exit(1); } };
assert(stopsXy.length === 6, `expected 6 stopsXy, got ${stopsXy.length}`);
assert(entry.features.cliff.length === 2, "cliff ways missing");
assert(entry.features.routeLegs.length === 3, "route legs missing");
assert(entry.features.caves.length >= 20, "cave nodes missing");
// station 5 (第 20 窟) sits on cave-20 node; museum (6) southwest of the caves
const cave20 = entry.features.caves.find((c) => c.num === "20");
assert(Math.abs(cave20.p[0] - stopsXy[4][0]) < 1 && Math.abs(cave20.p[1] - stopsXy[4][1]) < 1, "station5 must sit on cave-20 node");
assert(stopsXy[5][1] > stopsXy[0][1] && stopsXy[5][0] < stopsXy[0][0], "museum must be southwest of stop1");
// east-west ordering along the cliff: stops 1..5 x strictly decreasing
for (let i = 0; i < 4; i += 1) assert(stopsXy[i][0] > stopsXy[i + 1][0], `stop ${i + 1} must be east of stop ${i + 2}`);
// everything inside the 960x680 canvas space
const all = [...stopsXy, introXy, ...entry.features.cliff.flat(), ...entry.features.routeLegs.flat()];
assert(all.every((p) => p[0] > 0 && p[0] < 960 && p[1] > 0 && p[1] < 680), "canvas-space bounds exceeded");

const layoutPath = "data/route-layout.json";
const layouts = JSON.parse(fs.readFileSync(layoutPath, "utf8"));
const before = fs.readFileSync(layoutPath, "utf8");
layouts.yungang = entry;
const after = JSON.stringify(layouts);
// Only the yungang entry may change: other 95 entries byte-identical.
const probe = JSON.parse(after);
for (const k of Object.keys(probe)) {
  if (k === "yungang") continue;
  if (JSON.stringify(probe[k]) !== JSON.stringify(JSON.parse(before)[k])) {
    console.error("LAYOUT FAIL: unexpected change to entry", k); process.exit(1);
  }
}
fs.writeFileSync(layoutPath, after);
console.log(`route-layout.json yungang: stopsXy=${stopsXy.length} geoFit=[${geoFit.minX},${geoFit.minY}..${geoFit.maxX},${geoFit.maxY}] features{green=${entry.features.green.length} water=${entry.features.water.length}+${entry.features.waterLines.length}L buildings=${entry.features.buildings.length} cliff=${entry.features.cliff.length} roads=${entry.features.roads.length} legs=${entry.features.routeLegs.length} caves=${entry.features.caves.length} labels=${entry.features.labels.length}}`);
console.log("stopsXy:", JSON.stringify(stopsXy), "introXy:", JSON.stringify(introXy));
