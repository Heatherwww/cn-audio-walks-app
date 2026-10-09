// Generate a self-contained real-render harness for datong-city map QA
// (P024 remediation): the VERBATIM miniprogram page module
// (miniprogram/miniprogram/pages/route/index.js) is executed inside a real
// Chromium canvas with real CJK fonts and real ctx.measureText, driven exactly
// the way the page's own drawMap() tail drives it (cssH clamp, dpr bitmap,
// renderMapCanvas with mapView transform). No page code is modified; shared
// files are only READ. Layout = route-layout-proposal-20260916.json (my
// isolated 20260916 version, not integrated into shared data).
// Output: real-render-20260916/harness.html (+ route/layout inlined).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const pageSrc = fs.readFileSync(path.join(root, "miniprogram/miniprogram/pages/route/index.js"), "utf8");
const store = createRequire(path.join(root, "miniprogram/miniprogram/data/routes.js"))(path.join(root, "miniprogram/miniprogram/data/routes.js"));
const route = (store.routes || store).find((r) => r.id === "datong-city");
if (!route) throw new Error("datong-city route not found in store");
const layout = JSON.parse(fs.readFileSync(path.join(here, "route-layout-proposal-20260916.json"), "utf8"))["datong-city"];
if (!layout.geoFit || !layout.stopsXy || !layout.features) throw new Error("layout missing geoFit/stopsXy/features");

const outDir = path.join(here, "real-render-20260916");
fs.mkdirSync(outDir, { recursive: true });
const esc = (s) => s.replace(/<\/script/gi, "<\\/script");

const harnessCode = `
window.__qaReady = false;
window.__err = null;
window.onerror = (m, s, l, c, e) => { window.__err = String(e && e.stack || m); };
const params = new URLSearchParams(location.search);
const cssW = Number(params.get("w") || 390);
const stopIndex = Number(params.get("stop") || 0);
const zoom = Number(params.get("zoom") || 1);
const introSel = params.get("intro") === "1";
const route = window.__ROUTE__;
const layout = window.__LAYOUT__;
let pageConfig = null;
const wxStub = new Proxy({}, { get: () => (...a) => undefined });
const run = new Function("require", "getApp", "Page", "wx", "module", "exports", window.__PAGESRC__);
run(
  (p) => ({ routes: [route] }),
  () => ({ globalData: {} }),
  (c) => { pageConfig = c; },
  wxStub,
  { exports: {} },
  {}
);
if (!pageConfig) throw new Error("Page config not captured");
const inst = Object.create(pageConfig);
inst.data = {
  route,
  detail: { layout },
  stopIndex,
  introSelected: introSel,
  playing: false,
  playingMode: "stop",
  tourMode: false,
  tourCompleted: false,
  transcriptOpen: false,
  settingsOpen: false,
  mapZoomed: zoom > 1,
  mapSchematic: false,
  mapGeoFit: true,
  rate: 1,
  musicOn: false
};
inst.setData = (o) => { Object.assign(inst.data, o); };
// replicate drawMap() tail exactly: cssH clamp, dpr bitmap, then render
const w = layout.geoFit;
const aspect = (w.maxY - w.minY) / (w.maxX - w.minX);
const cssH = Math.max(230, Math.min(250, cssW * aspect));
const dpr = 3; // iPhone X/11Pro/12/13 family device pixel ratio
const cv = document.getElementById("cv");
cv.style.width = cssW + "px";
cv.style.height = cssH + "px";
cv.width = cssW * dpr;
cv.height = cssH * dpr;
inst.canvasCssWidth = cssW;
inst.canvasCssHeight = cssH;
inst.canvasCtx = cv.getContext("2d");
inst.canvasDpr = dpr;
if (zoom > 1) {
  const pts = [0, 1, 2].map((i) => inst.toCanvas(layout.stopsXy[i][0], layout.stopsXy[i][1]));
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  inst.mapView = { scale: zoom, ox: cssW / 2 - cx * zoom, oy: cssH / 2 - cy * zoom };
}
inst.renderMapCanvas();
window.__qa = {
  cssW, cssH, dpr,
  mapView: inst.mapView || { scale: 1, ox: 0, oy: 0 },
  stopIndex, introSelected: introSel,
  geoDebug: inst.geoDebug || null,
  stopPoints: inst.stopPoints || null,
  introPoint: inst.introPoint || null,
  dataFlags: { mapSchematic: inst.data.mapSchematic, mapGeoFit: inst.data.mapGeoFit, mapHeight: inst.data.mapHeight ?? null }
};
window.__qaReady = true;
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>datong-city real-render harness 20260916</title>
<style>html,body{margin:0;padding:0;background:#f7f4ec}canvas{display:block}</style>
</head>
<body>
<canvas id="cv"></canvas>
<script>window.__ROUTE__ = ${esc(JSON.stringify(route))};</script>
<script>window.__LAYOUT__ = ${esc(JSON.stringify(layout))};</script>
<script>window.__PAGESRC__ = ${esc(JSON.stringify(pageSrc))};</script>
<script>${harnessCode}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(outDir, "harness.html"), html);
console.log("harness written:", path.join(outDir, "harness.html"), (html.length / 1024).toFixed(1), "KB");
console.log("route:", route.id, route.stops.length, "stops; layout legs:", layout.features.routeLegs.map((l) => l.length).join("/"));
