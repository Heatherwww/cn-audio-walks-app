// Build the layout PROPOSAL for datong-wall (大同古城墙步行线) from
// datong-wall-geo-20260916.json (OSM-derived; see datong-wall-geo-extract-20260916.mjs
// and map-proposal-20260916-v01.md for P016–P020 source discipline).
// Writes ONLY proposal + check files next to the dataset — shared
// data/route-layout.json is NOT touched (parent review decides integration).
//
// KEY FINDING driving this proposal (verified by reading
// miniprogram/miniprogram/pages/route/index.js):
//   - geoLayout() activates only when layout.stopsXy && geoFit && features.
//   - pointAt(i) falls back to route.stops[i].xy (the OLD schematic coords)
//     for any missing stopsXy entry — so a partial stopsXy would draw
//     unplaced stops at fake positions on a real-geography map.
//   - stopsXy: null (anchorOnly) renders the clean schematic fallback.
// datong-wall has NO verified positions for page stops 1 (城墙顶步道南段,
// moving chapter, no wall-top geometry in OSM) and 3 (雁塔, zero OSM hits in
// both snapshots). Therefore this proposal is anchorOnly: stopsXy stays null,
// the three real anchors + intro are carried as anchorCandidates for parent
// decision, and the full OSM context layers are supplied for a future geo
// integration once the two missing positions have authoritative sources.
//
// Canvas-space convention matches the route page / accepted Yungang entry:
//   x = 480 + (lon - lon0) * 111320*cos(lat0) * 0.625
//   y = 340 + (lat0 - lat) * 110574 * 0.625
// DEVIATION from the Yungang/datong-city convention: the geoFit window here
// exceeds the hand-authored 960x680 space because the real corridor
// (永泰门→东南角楼→和阳门) spans ~1.1km N-S and ~1.6km W-E, which at the
// shared 0.625 units-per-meter scale cannot fit inside 960x680. The geo
// renderer path (mapTransform/toCanvas/spread/scale-bar) is purely linear in
// geoFit and imposes no 960x680 bound; the scale convention is kept so the
// page's 100m scale bar stays truthful.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const geo = JSON.parse(fs.readFileSync(path.join(here, "datong-wall-geo-20260916.json", ), "utf8"));
const BB = geo.meta.bbox;
const lat0 = (BB.minLat + BB.maxLat) / 2, lon0 = (BB.minLon + BB.maxLon) / 2;
const KX = 111320 * Math.cos((lat0 * Math.PI) / 180), KY = 110574;
const S0 = 0.625, CX = 480, CY = 340;
const rnd = (v) => Math.round(v * 10) / 10;
const toCanvas = (lon, lat) => [rnd(CX + (lon - lon0) * KX * S0), rnd(CY + (lat0 - lat) * KY * S0)];
const proj = (pts) => pts.map((p) => toCanvas(p[0], p[1]));
const meters = (a, b) => Math.hypot((b[0] - a[0]) / S0, (b[1] - a[1]) / S0); // canvas-unit distance back to meters

// ── Anchor candidates (manuscript station n ↔ page stop index = n-1) ──────
// Only feature-anchored positions. Page stops 1 (墙顶南段) and 3 (雁塔) are
// deliberately absent — no verified geometry.
const stations = geo.stations;
const anchorCandidates = stations.map((s) => ({
  key: s.key,
  pageStopIndex: s.key === "intro" ? -1 : s.n - 1, // intro, then stops 0/2/4
  manuscriptStation: s.key === "intro" ? "0.1" : String(s.n),
  label: s.label,
  xy: toCanvas(s.lon, s.lat),
  lon: s.lon, lat: s.lat,
  approx: s.approx,
  anchor_kind: s.anchor_kind,
  visitor_stop: s.visitor_stop,
  note: s.note
}));
const unplacedStations = geo.meta.unplacedStations.map((u) => ({
  pageStopIndex: u.n - 1,
  manuscriptStation: String(u.n),
  label: u.label,
  reason: u.reason
}));

// ── Features in canvas xy (identical key style to the datong-city proposal,
// plus wallFragments / gatePassages which the page has no layer for yet —
// supplied for the future integration, harmless if unused) ────────────────
const features = {
  green: geo.greens.map((g) => proj(g.pts)),
  water: geo.waterAreas.map(proj),
  waterLines: geo.waterLines.map((w) => ({ name: w.name, pts: proj(w.pts) })),
  buildings: geo.buildings.map((b) => ({ name: b.name, pts: proj(b.pts) })),
  plazas: geo.plazas.map((p) => ({ name: p.name, pts: proj(p.pts) })),
  roads: geo.roads.map((r) => proj(r.pts)),
  wallFragments: geo.wallFragments.map((w) => ({ id: w.id, pts: proj(w.pts) })),
  gatePassages: geo.gatePassages.map((g) => ({ name: g.name, id: g.id, pts: proj(g.pts) })),
  routeLegs: [], // P017/P020: no wall-top geometry in OSM → nothing drawn
  labels: geo.labels.map((l) => ({ text: l.text, zoomOnly: !!l.zoomOnly, p: toCanvas(l.lon, l.lat) }))
};

// ── geoFit: curated corridor window (not the raw extraction bbox) ─────────
// Covers 永泰门广场南端 → 和阳门北端, 西墙内侧 context → 和阳广场东缘, so the
// whole walk corridor + labelled context sits inside the view.
const WIN = { minLon: 113.2895, maxLon: 113.3090, minLat: 40.0790, maxLat: 40.0945 };
const nw = toCanvas(WIN.minLon, WIN.maxLat), se = toCanvas(WIN.maxLon, WIN.minLat);
const M = 14; // Yungang margin convention
const geoFit = { minX: rnd(nw[0] - M), minY: rnd(nw[1] - M), maxX: rnd(se[0] + M), maxY: rnd(se[1] + M) };
const winW = geoFit.maxX - geoFit.minX, winH = geoFit.maxY - geoFit.minY;

const entry = {
  anchorOnly: true,
  anchorOnlyReason: "页面 geo 模式不支持部分锚点（pointAt 会回退旧示意坐标 = 假位置）；第2站（墙顶移动章）与第4站（雁塔）无已核实位置。保持 stopsXy:null 即维持现行示意图行为，零回归、零虚构；锚点与真实地景层作为候选交付父代理决策。",
  anchorName: "永泰门",
  bbox: [BB.minLat, BB.minLon, BB.maxLat, BB.maxLon],
  stopsXy: null,
  anchorCandidates,
  unplacedStations,
  geoFit,
  features,
  meta: {
    source: geo.meta.source,
    sourceFallbackNote: geo.meta.sourceFallbackNote,
    geometryDiscipline: geo.meta.geometryDiscipline,
    stationAnchorPolicy: geo.meta.stationAnchorPolicy,
    missingSegments: geo.meta.missingSegments,
    knownSegmentsMeters: geo.meta.knownSegmentsMeters,
    fullRouteDistanceMeters: null,
    fullRouteNote: geo.meta.fullRouteNote,
    walkabilityNote: geo.meta.walkabilityNote,
    pageIntegrationBlocker: "现行页面 geo 渲染对缺失 stopsXy 的站会回退到旧示意 xy；接入 geo 模式前需要 (a) 雁塔与墙顶段获得权威位置来源，或 (b) 页面支持未定点站不画盘。两者都超出 K3 隔离范围，交父代理决策。",
    generated: new Date().toISOString()
  }
};

// ── Sanity asserts (hard-fail like the extract script) ────────────────────
const assert = (cond, msg) => { if (!cond) { console.error("LAYOUT FAIL:", msg); process.exit(1); } };
assert(anchorCandidates.length === 4, `expected intro + 3 anchored stops, got ${anchorCandidates.length}`);
assert(unplacedStations.length === 2, `expected 2 unplaced stations, got ${unplacedStations.length}`);
assert(unplacedStations.every((u) => u.pageStopIndex === 1 || u.pageStopIndex === 3), "unplaced must be page stops 1 and 3");
assert(anchorCandidates.every((a) => a.approx === true && a.visitor_stop === false), "P016: every anchor must be approx/non-visitor-stop");
const inside = (p) => p[0] > geoFit.minX && p[0] < geoFit.maxX && p[1] > geoFit.minY && p[1] < geoFit.maxY;
assert(anchorCandidates.every((a) => inside(a.xy)), "anchor outside geoFit window");
assert(features.labels.every((l) => inside(l.p)), "label outside geoFit window");
// real-geography sanity: 角楼 is east & slightly south of 瓮城; 和阳门 is far north-east
const ac = Object.fromEntries(anchorCandidates.map((a) => [a.manuscriptStation, a.xy]));
assert(ac["3"][0] > ac["1"][0] && ac["3"][1] > ac["1"][1], "东南角楼 must be east/south of 瓮城");
assert(ac["5"][0] > ac["3"][0] && ac["5"][1] < ac["3"][1], "和阳门 must be north-east of 东南角楼");
assert(Math.abs(meters(ac["0.1"], ac["1"])) < 1, "intro and stop1 share the 瓮城 anchor (coincident by design)");
const d13 = meters(ac["1"], ac["3"]), d35 = meters(ac["3"], ac["5"]);
assert(d13 > 250 && d13 < 500, `瓮城→东南角楼 ${rnd(d13)}m outside expected 250–500m`);
assert(d35 > 800 && d35 < 1400, `东南角楼→和阳门 ${rnd(d35)}m outside expected 800–1400m`);

// ── L1 geometric model: marker separation among the FOUR anchored markers
// (intro + stops 0/2/4), using the page's documented algorithm (240-iteration
// all-pairs spread, outerA+outerB+6px, screen-constant marker sizes) at the
// REAL canvas sizes (cssH = clamp(cssW*aspect,230,250)). This models what a
// future geo render of the anchored subset would look like — it is NOT page
// verification: the current shared page cannot render partial anchors.
const OUTER = { intro: 9, stop: 12, stopSelected: 16.5 };
const markers = anchorCandidates.map((a) => ({
  id: a.key === "intro" ? "intro" : `s${a.pageStopIndex + 1}`,
  p: a.xy,
  kind: a.key === "intro" ? "intro" : "stop",
  pageStopIndex: a.pageStopIndex
}));
const pairIds = [];
for (let i = 0; i < markers.length; i += 1) for (let j = i + 1; j < markers.length; j += 1) pairIds.push([markers[i], markers[j]]);

const spread = (cssW, cssH, scale, selectedPageIdx) => {
  const sc = Math.min(cssW / winW, cssH / winH);
  const padX = (cssW / sc - winW) / 2, padY = (cssH / sc - winH) / 2;
  const t = { minX: geoFit.minX - padX, minY: geoFit.minY - 170 - padY, scale: sc };
  const scr = markers.map((m) => ({
    id: m.id,
    tx: (m.p[0] - t.minX) * t.scale, ty: (m.p[1] - 170 - t.minY) * t.scale,
    outer: m.kind === "intro" ? OUTER.intro : m.pageStopIndex === selectedPageIdx ? OUTER.stopSelected : OUTER.stop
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
  const rawH = vw * (winH / winW);
  const cssH = Math.max(230, Math.min(250, rawH));
  const scale = Math.min(vw / winW, cssH / winH);
  const states = {};
  const selectable = [-1, 0, 2, 4]; // default + each anchored page stop
  for (const sel of selectable) {
    states[sel === -1 ? "default" : `selected_s${sel + 1}`] = spread(vw, cssH, 1, sel);
  }
  viewports[String(vw)] = {
    canvasCssPx: { width: vw, height: cssH, heightRule: "clamp(vw*aspect,230,250) per route page" },
    scalePxPerUnit: +scale.toFixed(4),
    fittedContentPx: { width: rnd(winW * scale), height: rnd(winH * scale) },
    horizontalPadPx: rnd((vw - winW * scale) / 2),
    states
  };
}
const worstMargin = Math.min(...Object.values(viewports).flatMap((v) => Object.values(v.states).map((s) => s.minPairMarginPx)));
assert(worstMargin >= 0, `spread relaxation failed the 6px visible-gap model: ${worstMargin}`);

const check = {
  checkVersion: "20260916-v01 (anchorOnly: data-layer model for the 4 anchored markers only)",
  pageCanvasRule: "miniprogram/miniprogram/pages/route/index.js: cssH = clamp(cssW * geoFitAspect, 230, 250); fit scale = min(cssW/winW, cssH/winH); markers screen-constant (R_STOP=12, R_INTRO=9, R_SEL=13, R_RING=16.5 css px) with all-pairs spread (outerA+outerB+6px, <=240 iterations)",
  evidenceLevel: "L1 data-layer geometric model. NOT page verification: the current shared page cannot render partial anchors (pointAt falls back to old schematic xy), so no geo-mode screenshot exists for datong-wall. Page-layer evidence = current anchorOnly schematic fallback (unchanged production behavior).",
  geoFit,
  contentWidthUnits: rnd(winW),
  contentHeightUnits: rnd(winH),
  geoFitExceeds960x680: winW > 960 || winH > 680,
  geoFitDeviationNote: "真实走廊尺度（约1.6km宽×1.7km高）在 0.625u/m 共享比例下超出手绘 960x680 约定空间；geo 渲染路径对 geoFit 纯线性，无 960 上限；保留共享比例使 100m 比例尺真实。",
  anchorDistancesMeters: {
    "intro=stop1 (coincident, 瓮城)": rnd(meters(ac["0.1"], ac["1"])),
    "s1_瓮城→s3_东南角楼": rnd(d13),
    "s3_东南角楼→s5_和阳门": rnd(d35)
  },
  unplacedStations,
  viewports,
  worstCaseMinMarginPx: rnd(worstMargin)
};

fs.writeFileSync(path.join(here, "route-layout-proposal-20260916.json"), JSON.stringify({ "datong-wall": entry }, null, 2));
fs.writeFileSync(path.join(here, "map-geometry-check-20260916.json"), JSON.stringify(check, null, 2));
console.log(`proposal written. anchorOnly=true, anchors=${anchorCandidates.length}, unplaced=${unplacedStations.length}`);
console.log(`geoFit=[${geoFit.minX},${geoFit.minY}..${geoFit.maxX},${geoFit.maxY}] (${rnd(winW)}x${rnd(winH)} units, exceeds960x680=${check.geoFitExceeds960x680})`);
console.log(`anchor distances: 瓮城→角楼=${rnd(d13)}m 角楼→和阳门=${rnd(d35)}m`);
for (const vw of [375, 390]) {
  const v = viewports[String(vw)];
  console.log(`viewport ${vw}x${v.canvasCssPx.height}: scale=${v.scalePxPerUnit}px/u content=${v.fittedContentPx.width}x${v.fittedContentPx.height}px worstMargin(default)=${v.states.default.minPairMarginPx}px allStates=${Math.min(...Object.values(v.states).map((s) => s.minPairMarginPx))}px`);
}
console.log(`features: green=${features.green.length} water=${features.water.length}+${features.waterLines.length}L buildings=${features.buildings.length} plazas=${features.plazas.length} roads=${features.roads.length} wallFrag=${features.wallFragments.length} gates=${features.gatePassages.length} legs=0 labels=${features.labels.length}`);
