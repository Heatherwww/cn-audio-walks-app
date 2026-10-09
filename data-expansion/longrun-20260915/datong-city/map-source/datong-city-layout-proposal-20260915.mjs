// Build the native miniprogram layout PROPOSAL for datong-city (辽金古城线)
// from the verified render dataset datong-city-geo-20260915.json (OSM-derived;
// see datong-city-geo-extract-20260915.mjs for source discipline and hops).
// This writes ONLY a proposal file next to the dataset — it does NOT touch
// the shared data/route-layout.json (parent review integrates after review).
//
// Canvas-space convention matches the existing route page and the accepted
// Yungang entry (960x680 space, content center (480,340), 0.625 units per
// meter, north up):
//   x = 480 + (lon - lon0) * 111320*cos(lat0) * 0.625
//   y = 340 + (lat0 - lat) * 110574 * 0.625
// The page's toCanvas() subtracts a further 170 from y at draw time; geoFit
// is stored in unshifted canvas space and the page applies the same shift.
//
// Schema deltas vs the Yungang entry (documented in map-validation-20260915.md):
//   + features.plazas: pedestrian area=yes polygons (华严广场/善化寺广场/瓮城/月城…)
//   - features.cliff / features.caves: not applicable to a city route
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const geo = JSON.parse(fs.readFileSync(path.join(here, "datong-city-geo-20260915.json"), "utf8"));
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

const features = {
  green: geo.greens.map((g) => proj(g.pts)),
  water: geo.waterAreas.map(proj),
  waterLines: geo.waterLines.map((w) => ({ name: w.name, pts: proj(w.pts) })),
  buildings: geo.buildings.map((b) => ({ name: b.name, pts: proj(b.pts) })),
  plazas: geo.plazas.map((p) => ({ name: p.name, pts: proj(p.pts) })),
  roads: geo.roads.map((r) => proj(r.pts)),
  routeLegs: geo.routeLegs.map(proj),
  labels: geo.labels.map((l) => ({ text: l.text, zoomOnly: !!l.zoomOnly, p: toCanvas(l.lon, l.lat) }))
};

// geoFit: the curated bbox window + 14-unit margin (Yungang convention: the
// window is a deliberate cartographic choice; streets/water that run past the
// map edge simply clip at the geoFit view, they are not part of the window).
const nw = toCanvas(BB.minLon, BB.maxLat), se = toCanvas(BB.maxLon, BB.minLat);
const M = 14;
const geoFit = { minX: rnd(nw[0] - M), minY: rnd(nw[1] - M), maxX: rnd(se[0] + M), maxY: rnd(se[1] + M) };

// stations, legs and labels must all sit inside the window
const corePts = [...stopsXy, introXy, ...features.routeLegs.flat(), ...features.labels.map((l) => l.p)];

const entry = {
  anchorName: "华严寺",
  bbox: [BB.minLat, BB.minLon, BB.maxLat, BB.maxLon],
  confident: 0.9,
  stopsXy,
  introXy,
  geoFit,
  features
};

// ── Sanity checks ────────────────────────────────────────────────────────
const assert = (cond, msg) => { if (!cond) { console.error("LAYOUT FAIL:", msg); process.exit(1); } };
assert(stopsXy.length === 5, `expected 5 stopsXy, got ${stopsXy.length}`);
assert(features.routeLegs.length === 4, "route legs missing");
// geography sanity: S2 west of S1; S3 southeast of S2; S4 east of S1; S5 south of S4
assert(stopsXy[1][0] < stopsXy[0][0], "大雄宝殿 must be west of 山门");
assert(stopsXy[2][0] > stopsXy[1][0] && stopsXy[2][1] > stopsXy[1][1], "薄伽教藏殿 must be southeast of 大雄宝殿");
assert(stopsXy[3][0] > stopsXy[0][0], "九龙壁 must be east of 山门");
assert(stopsXy[4][1] > stopsXy[3][1], "善化寺 must be south of 九龙壁");
// everything core inside the geoFit window, which itself stays in canvas space
assert(corePts.every((p) => p[0] > geoFit.minX && p[0] < geoFit.maxX && p[1] > geoFit.minY && p[1] < geoFit.maxY), "core content outside geoFit window");
assert(geoFit.minX > 0 && geoFit.maxX < 960 && geoFit.minY > 0 && geoFit.maxY < 680, "geoFit window exceeds 960x680 canvas space");

// ── 375/390 viewport readability metrics ─────────────────────────────────
const w = geoFit.maxX - geoFit.minX, h = geoFit.maxY - geoFit.minY;
const report = { geoFit, contentWidthUnits: rnd(w), contentHeightUnits: rnd(h), viewports: {} };
for (const vw of [375, 390]) {
  const scale = vw / w; // px per canvas unit at this viewport width
  const vh = rnd(h * scale);
  const pair = (a, b) => rnd(Math.hypot(a[0] - b[0], a[1] - b[1]) * scale);
  const d = {
    intro_s1: pair(introXy, stopsXy[0]),
    s1_s2: pair(stopsXy[0], stopsXy[1]),
    s2_s3: pair(stopsXy[1], stopsXy[2]),
    s3_s4: pair(stopsXy[2], stopsXy[3]),
    s4_s5: pair(stopsXy[3], stopsXy[4])
  };
  report.viewports[String(vw)] = { scalePxPerUnit: +scale.toFixed(3), fittedHeightPx: vh, stopDiscSpacingPx: d, minStopSpacingPx: Math.min(...Object.values(d)) };
}
const minPx = Math.min(...Object.values(report.viewports).map((v) => v.minStopSpacingPx));
assert(minPx >= 20, `stop discs crowd below 20px at 375/390: ${minPx}`);

const outPath = path.join(here, "route-layout-proposal-20260915.json");
fs.writeFileSync(outPath, JSON.stringify({ "datong-city": entry }, null, 2));
fs.writeFileSync(path.join(here, "map-geometry-check-20260915.json"), JSON.stringify(report, null, 2));
console.log(`proposal written. geoFit=[${geoFit.minX},${geoFit.minY}..${geoFit.maxX},${geoFit.maxY}] (${rnd(w)}x${rnd(h)} units)`);
console.log("stopsXy:", JSON.stringify(stopsXy), "introXy:", JSON.stringify(introXy));
console.log("features:", `green=${features.green.length} water=${features.water.length}+${features.waterLines.length}L buildings=${features.buildings.length} plazas=${features.plazas.length} roads=${features.roads.length} legs=${features.routeLegs.length} labels=${features.labels.length}`);
for (const vw of [375, 390]) {
  const v = report.viewports[String(vw)];
  console.log(`viewport ${vw}px: scale=${v.scalePxPerUnit}px/u fittedHeight=${v.fittedHeightPx}px discSpacing=${JSON.stringify(v.stopDiscSpacingPx)}`);
}
