// Build the native miniprogram layout PROPOSAL for datong-city (辽金古城线)
// from the render dataset datong-city-geo-20260916.json (OSM-derived; see
// datong-city-geo-extract-20260916.mjs for P016–P020 source discipline).
// Writes ONLY proposal + check files next to the dataset — it does NOT touch
// the shared data/route-layout.json (parent review integrates after review).
//
// Canvas-space convention matches the route page and the accepted Yungang
// entry (960x680 space, content center (480,340), 0.625 units per meter,
// north up):
//   x = 480 + (lon - lon0) * 111320*cos(lat0) * 0.625
//   y = 340 + (lat0 - lat) * 110574 * 0.625
// The page's toCanvas() subtracts a further 170 from y at draw time.
//
// P019 (2026-09-16): viewport metrics now use the REAL renderer canvas. The
// page (miniprogram/miniprogram/pages/route/index.js) measures the canvas
// element width and clamps its CSS height: rawHeight = cssW * geoFit aspect,
// heightCss = Math.max(230, Math.min(250, rawHeight)); the fit scale is
// min(cssW/winW, cssH/winH). For this window (762.6x650 units) the height
// clamp binds: real canvas = 375x250 / 390x250 CSS px, scale = 0.385 px/unit
// (not the 0.492/0.511 width-fit values reported in the 20260915 check).
// The check now covers ALL marker pairs (intro + 5 stops = 15 pairs), and
// simulates the page's screen-px spread relaxation for every selection
// state (default + each stop selected, ring included) at both viewports.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const geo = JSON.parse(fs.readFileSync(path.join(here, "datong-city-geo-20260916.json"), "utf8"));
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

// geoFit: curated bbox window + 14-unit margin (Yungang convention)
const nw = toCanvas(BB.minLon, BB.maxLat), se = toCanvas(BB.maxLon, BB.minLat);
const M = 14;
const geoFit = { minX: rnd(nw[0] - M), minY: rnd(nw[1] - M), maxX: rnd(se[0] + M), maxY: rnd(se[1] + M) };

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
assert(stopsXy[1][0] < stopsXy[0][0], "大雄宝殿 must be west of 山门");
assert(stopsXy[2][0] > stopsXy[1][0] && stopsXy[2][1] > stopsXy[1][1], "薄伽教藏殿 must be southeast of 大雄宝殿");
assert(stopsXy[3][0] > stopsXy[0][0], "九龙壁 must be east of 山门");
assert(stopsXy[4][1] > stopsXy[3][1], "善化寺 must be south of 九龙壁");
assert(corePts.every((p) => p[0] > geoFit.minX && p[0] < geoFit.maxX && p[1] > geoFit.minY && p[1] < geoFit.maxY), "core content outside geoFit window");
assert(geoFit.minX > 0 && geoFit.maxX < 960 && geoFit.minY > 0 && geoFit.maxY < 680, "geoFit window exceeds 960x680 canvas space");

// ── P019: real-canvas all-pairs readability metrics ──────────────────────
const winW = geoFit.maxX - geoFit.minX, winH = geoFit.maxY - geoFit.minY;
// page marker sizes (CSS px, screen-constant at any zoom): outer edges incl.
// selected ring; separation guarantee = outerA + outerB + 6 (240 iterations)
const OUTER = { intro: 9, stop: 12, stopSelected: 16.5 };
const markers = [
  { id: "intro", p: introXy, kind: "intro" },
  ...stopsXy.map((p, i) => ({ id: `s${i + 1}`, p, kind: "stop" }))
];
const pairIds = [];
for (let i = 0; i < markers.length; i += 1) for (let j = i + 1; j < markers.length; j += 1) pairIds.push([markers[i], markers[j]]);

// faithful port of the page's spread relaxation (screen px, all pairs)
const spread = (cssW, cssH, scale, selectedIdx) => {
  const t = (() => {
    const sc = Math.min(cssW / winW, cssH / winH);
    const padX = (cssW / sc - winW) / 2, padY = (cssH / sc - winH) / 2;
    return { minX: geoFit.minX - padX, minY: geoFit.minY - 170 - padY, scale: sc };
  })();
  const scr = markers.map((m, idx) => ({
    id: m.id,
    tx: (m.p[0] - t.minX) * t.scale, ty: (m.p[1] - 170 - t.minY) * t.scale,
    outer: m.kind === "intro" ? OUTER.intro : idx - 1 === selectedIdx ? OUTER.stopSelected : OUTER.stop
  }));
  scr.forEach((s) => { s.x = s.tx * scale; s.y = s.ty * scale; s.dx = 0; s.dy = 0; });
  let iterations = 0;
  for (let it = 0; it < 240; it += 1) {
    let moved = false;
    for (let i = 0; i < scr.length; i += 1) {
      for (let j = i + 1; j < scr.length; j += 1) {
        const a = scr[i], b = scr[j];
        const minSep = a.outer + b.outer + 6;
        let dx = b.x - a.x, dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        if (d >= minSep) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; }
        const px = -dy / d, py = dx / d;
        const push = (minSep - d) / 2 + 0.5;
        a.x -= px * push; a.y -= py * push; a.dx -= px * push; a.dy -= py * push;
        b.x += px * push; b.y += py * push; b.dx += px * push; b.dy += py * push;
        moved = true;
      }
    }
    iterations = it + 1;
    if (!moved) break;
  }
  const pairs = [];
  for (let i = 0; i < scr.length; i += 1) for (let j = i + 1; j < scr.length; j += 1) {
    const a = scr[i], b = scr[j];
    pairs.push({ pair: `${a.id}-${b.id}`, distPx: rnd(Math.hypot(b.x - a.x, b.y - a.y)), requiredPx: a.outer + b.outer + 6 });
  }
  return {
    baseScalePxPerUnit: +t.scale.toFixed(4),
    iterations,
    displaced: scr.filter((s) => Math.abs(s.dx) + Math.abs(s.dy) > 1).map((s) => s.id),
    minPairMarginPx: rnd(Math.min(...pairs.map((p) => p.distPx - p.requiredPx))),
    pairs
  };
};

const viewports = {};
for (const vw of [375, 390]) {
  // real page canvas sizing (index.js): height = clamp(vw * aspect, 230, 250)
  const rawH = vw * (winH / winW);
  const cssH = Math.max(230, Math.min(250, rawH));
  const scale = Math.min(vw / winW, cssH / winH);
  const states = {};
  for (let sel = -1; sel < 5; sel += 1) {
    states[sel === -1 ? "default" : `selected_s${sel + 1}`] = spread(vw, cssH, 1, sel);
  }
  const prePairs = pairIds.map(([a, b]) => rnd(Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) * scale));
  viewports[String(vw)] = {
    canvasCssPx: { width: vw, height: cssH, heightRule: "clamp(vw*aspect,230,250) per route page" },
    scalePxPerUnit: +scale.toFixed(4),
    fittedContentPx: { width: rnd(winW * scale), height: rnd(winH * scale) },
    horizontalPadPx: rnd((vw - winW * scale) / 2),
    allPairsPreSpreadPx: Object.fromEntries(pairIds.map(([a, b], i) => [`${a.id}-${b.id}`, prePairs[i]])),
    states
  };
}
const worstMargin = Math.min(...Object.values(viewports).flatMap((v) => Object.values(v.states).map((s) => s.minPairMarginPx)));
assert(worstMargin >= 0, `spread relaxation failed to reach the 6px visible gap: ${worstMargin}`);

const report = {
  checkVersion: "20260916-v02 (P019 rewrite: real canvas, all pairs, all selection states)",
  pageCanvasRule: "miniprogram/miniprogram/pages/route/index.js: cssH = clamp(cssW * geoFitAspect, 230, 250); fit scale = min(cssW/winW, cssH/winH); marker symbols are screen-constant CSS px (R_STOP=12, R_INTRO=9, R_SEL=13, R_RING=16.5) with all-pairs spread relaxation (outerA+outerB+6px, <=240 iterations)",
  supersedes: "map-geometry-check-20260915.json (wrongly assumed canvas grows to fitted height 319.6/332.4px; adjacent pairs only)",
  geoFit,
  contentWidthUnits: rnd(winW),
  contentHeightUnits: rnd(winH),
  zoomStateNote: "marker sizes and the separation guarantee are screen-px constant at any mapView zoom (page design), so default-zoom margins bound all zoom levels; a rendered zoom state is checked separately in map-render-check-20260916.json",
  viewports,
  worstCaseMinMarginPx: rnd(worstMargin)
};

const outPath = path.join(here, "route-layout-proposal-20260916.json");
fs.writeFileSync(outPath, JSON.stringify({ "datong-city": entry }, null, 2));
fs.writeFileSync(path.join(here, "map-geometry-check-20260916.json"), JSON.stringify(report, null, 2));
console.log(`proposal written. geoFit=[${geoFit.minX},${geoFit.minY}..${geoFit.maxX},${geoFit.maxY}] (${rnd(winW)}x${rnd(winH)} units)`);
for (const vw of [375, 390]) {
  const v = viewports[String(vw)];
  console.log(`viewport ${vw}x${v.canvasCssPx.height}: scale=${v.scalePxPerUnit}px/u content=${v.fittedContentPx.width}x${v.fittedContentPx.height}px hPad=${v.horizontalPadPx}px worstMargin=${v.states.default.minPairMarginPx}px (default), all-states worst=${Math.min(...Object.values(v.states).map((s) => s.minPairMarginPx))}px`);
}
console.log(`features: green=${features.green.length} water=${features.water.length}+${features.waterLines.length}L buildings=${features.buildings.length} plazas=${features.plazas.length} roads=${features.roads.length} legs=${features.routeLegs.length} labels=${features.labels.length}`);
