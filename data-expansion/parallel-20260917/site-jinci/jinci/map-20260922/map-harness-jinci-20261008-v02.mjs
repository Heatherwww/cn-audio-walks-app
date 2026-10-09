// Generate a self-contained map PROPOSAL-preview harness for jinci — v02 (2026-10-08).
// Absorbs parent-review-20260923-v01 JC-M001 / JC-M002:
//   * JC-M001: default-state overlap of 「开场」 and 「晋祠胜境」 labels (both anchored
//     at the shared east-entrance node; 晋祠胜境牌坊 has no OSM feature so no real
//     coordinate can separate them — fabricating one is forbidden). Fix chosen from
//     the parent's options (移动/省略重复标签): OMIT the on-map intro text label
//     「开场」 at the shared anchor. The 起 disc itself stays, and legend row 1
//     already explains 起=开场(入口), so no information is lost. Implemented as a
//     documented one-call-site patch on the INJECTED COPY of the page source inside
//     this proposal harness (two geoStationLabel intro call sites neutralized);
//     the shared miniprogram source stays READ-ONLY and unchanged. Any real
//     page-side change awaits parent approval + source owner.
//   * JC-M002: legend row 1 unit fix — "站点编号=章节顺序" (6 stations vs 17 chapters)
//     becomes "编号=站点顺序"; "终点(难老泉)" becomes "讲解终点(难老泉)·非出口" to
//     separate the narration end from the last chapter (水母楼) and the real park
//     exit. Chapter↔station mapping is documented in map-proposal v03.
// Everything else identical to map-harness-jinci-20260922-v01.mjs:
//   * NO routeLegs anywhere (route_unverified); overlay draws no chevrons.
//   * overlay = 终 end marker at last stop, screen-fixed compass/scale at zoom,
//     legend strip with visitor wording; zoom focus param ?focus=2,3,4.
// Output: overlay-preview-20261008/harness.html
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../../..");
let pageSrc = fs.readFileSync(path.join(root, "miniprogram/miniprogram/pages/route/index.js"), "utf8");
const store = createRequire(path.join(root, "miniprogram/miniprogram/data/routes.js"))(path.join(root, "miniprogram/miniprogram/data/routes.js"));
const route = (store.routes || store).find((r) => r.id === "jinci");
if (!route) throw new Error("jinci route not found in store");
const layout = JSON.parse(fs.readFileSync(path.join(here, "route-layout-proposal-jinci-20260922-v02.json"), "utf8"))["jinci"];
if (!layout.geoFit || !layout.stopsXy || !layout.features) throw new Error("layout missing geoFit/stopsXy/features");
if (!Array.isArray(layout.features.routeLegs) || layout.features.routeLegs.length !== 0) throw new Error("jinci must ship routeLegs: [] (route_unverified)");

// JC-M001 patch on the injected copy ONLY: drop the intro「开场」text label at the
// shared anchor (起 disc + legend row keep the meaning). Both call sites must patch.
const INTRO_LABEL_TRUE = 'this.geoStationLabel(ctx, intro, "开场", labelRects, markers, R_INTRO, true);';
const INTRO_LABEL_PLAIN = 'this.geoStationLabel(ctx, intro, "开场", labelRects, markers, R_INTRO);';
const PATCHED = '/* JC-M001 proposal: on-map intro text label omitted at shared anchor; 起 disc kept */';
const countTrue = pageSrc.split(INTRO_LABEL_TRUE).length - 1;
if (countTrue !== 1) throw new Error("unexpected page source: intro label (dry) call sites = " + countTrue);
pageSrc = pageSrc.replace(INTRO_LABEL_TRUE, PATCHED);
const countPlain = pageSrc.split(INTRO_LABEL_PLAIN).length - 1;
if (countPlain !== 1) throw new Error("unexpected page source: intro label call sites = " + countPlain);
pageSrc = pageSrc.replace(INTRO_LABEL_PLAIN, PATCHED);

const outDir = path.join(here, "overlay-preview-20261008");
fs.mkdirSync(outDir, { recursive: true });
const esc = (s) => s.replace(/<\/script/gi, "<\\/script");

// Self-contained proposal overlay; injected via Function.toString(), runs in
// the browser AFTER the (JC-M001-patched) page render. Returns debug info for __qa.
const overlayFn = function (inst, legendCanvas) {
  const dbg = { endMarker: null, screenFixed: null, legend: null, skipped: [] };
  const ctx = inst.canvasCtx;
  const dpr = inst.canvasDpr;
  const mv = inst.mapView || { scale: 1, ox: 0, oy: 0 };
  const k = 1 / mv.scale; // fit units per screen px (symbols stay screen-constant)
  const layout = inst.data.detail.layout;
  const RED = "#a83d31";
  const gd = inst.geoDebug || { discs: [], labels: [] };
  const chromeRects = [
    { x0: inst.canvasCssWidth - 48, y0: 12, x1: inst.canvasCssWidth - 12, y1: 48 },
    { x0: 8, y0: inst.canvasCssHeight - 26, x1: 8 + 100 * 0.625 * inst.mapTransform().scale + 40, y1: inst.canvasCssHeight - 8 }
  ];
  const hitsExisting = (rr) =>
    gd.labels.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1)) ||
    gd.discs.some((d) => !(rr.x1 < d.x - d.rOuter - 2 || rr.x0 > d.x + d.rOuter + 2 || rr.y1 < d.y - d.rOuter - 2 || rr.y0 > d.y + d.rOuter + 2)) ||
    chromeRects.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1));
  const segHitsRect = (ax, ay, bx, by, r) => {
    for (let s = 0; s <= 8; s += 1) {
      const px = ax + (bx - ax) * (s / 8), py = ay + (by - ay) * (s / 8);
      if (px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1) return true;
    }
    return false;
  };
  const v0x = -mv.ox / mv.scale, v1x = (inst.canvasCssWidth - mv.ox) / mv.scale;
  const v0y = -mv.oy / mv.scale, v1y = (inst.canvasCssHeight - mv.oy) / mv.scale;

  // ---- (a) route END marker 终 at the LAST stop (难老泉) -------------------
  // Content-order (narration) end marker, same symbol language as the page's 起
  // intro disc. NOT an exit/wayfinding promise (route_unverified): legend row 1
  // says 讲解终点(难老泉)·非出口, row 3 says 步行以现场标识为准.
  {
    const lastIdx = inst.data.route.stops.length - 1;
    const pt = layout.stopsXy[lastIdx];
    const ep = inst.toCanvas(pt[0], pt[1]);
    const exx = ep[0], eyy = ep[1];
    if (exx > v0x - 20 * k && exx < v1x + 20 * k && eyy > v0y - 20 * k && eyy < v1y + 20 * k) {
      const R_END = 9 * k;
      let done = false;
      outer: for (const rad of [0, 18, 28, 40, 54, 70]) {
        for (let deg = 0; deg < 360; deg += 30) {
          const a = (deg * Math.PI) / 180;
          const cx = exx + Math.cos(a) * rad * k, cy = eyy + Math.sin(a) * rad * k;
          const rr = { x0: cx - R_END - 2 * k, y0: cy - R_END - 2 * k, x1: cx + R_END + 2 * k, y1: cy + R_END + 2 * k };
          if (rr.x0 < v0x + 2 || rr.x1 > v1x - 2 || rr.y0 < v0y + 2 || rr.y1 > v1y - 2) continue;
          if (hitsExisting(rr)) continue;
          if (rad > 0 && gd.labels.some((r) => segHitsRect(exx, eyy, cx, cy, r))) continue;
          if (rad > 0) {
            ctx.beginPath();
            ctx.moveTo(exx, eyy);
            ctx.lineTo(cx, cy);
            ctx.strokeStyle = RED;
            ctx.lineWidth = 1 * k;
            ctx.setLineDash([3 * k, 3 * k]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.beginPath();
          ctx.arc(cx, cy, R_END, 0, Math.PI * 2);
          ctx.fillStyle = "#fff";
          ctx.fill();
          ctx.strokeStyle = RED;
          ctx.lineWidth = 1.6 * k;
          ctx.stroke();
          ctx.fillStyle = RED;
          ctx.font = `bold ${10 * k}px sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("终", cx, cy);
          dbg.endMarker = { x: cx, y: cy, trueX: exx, trueY: eyy, displaced: rad > 0 };
          done = true;
          break outer;
        }
      }
      if (!done) dbg.skipped.push({ kind: "endMarker" });
    }
  }

  // ---- (b) screen-fixed compass + scale bar when zoomed (P027) -----------
  if (mv.scale > 1.05) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = inst.canvasCssWidth, H = inst.canvasCssHeight;
    ctx.beginPath();
    ctx.arc(W - 30, 30, 16, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,250,238,0.6)";
    ctx.fill();
    ctx.strokeStyle = "rgba(22,33,31,0.3)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W - 30, 19); ctx.lineTo(W - 24.5, 36); ctx.lineTo(W - 30, 33); ctx.lineTo(W - 35.5, 36);
    ctx.closePath();
    ctx.fillStyle = "#16211f";
    ctx.fill();
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", W - 30, 43);
    const fit = inst.mapTransform().scale;
    let barM = 100, barPx = 0;
    for (const m of [100, 50, 25]) {
      barPx = m * 0.625 * fit * mv.scale;
      barM = m;
      if (barPx <= W * 0.35) break;
    }
    ctx.strokeStyle = "#5d564a";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(14, H - 12); ctx.lineTo(14 + barPx, H - 12); ctx.stroke();
    ctx.font = "9px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#5d564a";
    ctx.fillText(`${barM} m`, 14, H - 20);
    ctx.restore();
    dbg.screenFixed = { compass: true, scaleBarMeters: barM, scaleBarPx: Math.round(barPx * 10) / 10 };
  }

  // ---- (c) legend strip on the second canvas (page-element proposal) -----
  const lg = legendCanvas.getContext("2d");
  const W = inst.canvasCssWidth, H = 58;
  legendCanvas.style.width = W + "px";
  legendCanvas.style.height = H + "px";
  legendCanvas.width = W * dpr;
  legendCanvas.height = H * dpr;
  lg.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grad = lg.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#f5f2e9");
  grad.addColorStop(1, "#f1ede3");
  lg.fillStyle = grad;
  lg.fillRect(0, 0, W, H);
  lg.strokeStyle = "#d8d2c2";
  lg.lineWidth = 1;
  lg.beginPath(); lg.moveTo(0, 0.5); lg.lineTo(W, 0.5); lg.stroke();

  const legendRects = [];
  const item = (x, y, sampleFn, text, font) => {
    sampleFn(x, y);
    lg.font = font || "10px sans-serif"; // style AFTER the glyph (P026)
    lg.textAlign = "left";
    lg.textBaseline = "middle";
    lg.fillStyle = "#33413d";
    const sx = x + 30;
    lg.fillText(text, sx, y);
    const tw = lg.measureText(text).width;
    legendRects.push({ x0: x, y0: y - 7, x1: sx + tw, y1: y + 7, t: text });
    return sx + tw + 16;
  };
  const sStop = (x, y) => {
    lg.beginPath(); lg.arc(x + 14, y, 6.5, 0, Math.PI * 2);
    lg.fillStyle = "#fff"; lg.fill();
    lg.strokeStyle = "#16211f"; lg.lineWidth = 1.6; lg.stroke();
    lg.fillStyle = "#16211f"; lg.font = "bold 8px sans-serif";
    lg.textAlign = "center"; lg.textBaseline = "middle"; lg.fillText("1", x + 14, y + 0.5);
  };
  const sIntro = (x, y) => {
    lg.beginPath(); lg.arc(x + 14, y, 5.5, 0, Math.PI * 2);
    lg.fillStyle = "#fff"; lg.fill();
    lg.strokeStyle = RED; lg.lineWidth = 1.4; lg.stroke();
    lg.fillStyle = RED; lg.font = "bold 7px sans-serif";
    lg.textAlign = "center"; lg.textBaseline = "middle"; lg.fillText("起", x + 14, y + 0.5);
  };
  const sEnd = (x, y) => {
    lg.beginPath(); lg.arc(x + 14, y, 5.5, 0, Math.PI * 2);
    lg.fillStyle = "#fff"; lg.fill();
    lg.strokeStyle = RED; lg.lineWidth = 1.4; lg.stroke();
    lg.fillStyle = RED; lg.font = "bold 7px sans-serif";
    lg.textAlign = "center"; lg.textBaseline = "middle"; lg.fillText("终", x + 14, y + 0.5);
  };

  let x = 10;
  const y1 = 12, y2 = 31.5, y3 = 49;
  x = item(x, y1, sStop, "编号=站点顺序");
  x = item(x, y1, sIntro, "开场(入口)");
  x = item(x, y1, sEnd, "讲解终点(难老泉)·非出口");
  x = 10;
  const note2 = "底图 © OpenStreetMap contributors · 站点位置约示";
  lg.font = "8.5px sans-serif";
  lg.textAlign = "left";
  lg.textBaseline = "middle";
  lg.fillStyle = "#8a8172";
  lg.fillText(note2, x, y2);
  legendRects.push({ x0: x, y0: y2 - 6, x1: x + lg.measureText(note2).width, y1: y2 + 6, t: note2 });
  const note3 = "站间未画步行线：园内步道未核实 · 步行以现场标识为准";
  lg.fillText(note3, x, y3);
  legendRects.push({ x0: x, y0: y3 - 6, x1: x + lg.measureText(note3).width, y1: y3 + 6, t: note3 });
  const maxX1 = Math.max(...legendRects.map((r) => r.x1));
  dbg.legend = { w: W, h: H, rects: legendRects, maxX1: Math.round(maxX1 * 10) / 10, rowOverflow: maxX1 > W - 4 };
  return dbg;
};

const harnessCode = `
window.__qaReady = false;
window.__err = null;
window.onerror = (m, s, l, c, e) => { window.__err = String(e && e.stack || m); };
const params = new URLSearchParams(location.search);
const cssW = Number(params.get("w") || 390);
const stopIndex = Number(params.get("stop") || 0);
const zoom = Number(params.get("zoom") || 1);
const focus = (params.get("focus") || "0,1,2").split(",").map(Number);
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
const w = layout.geoFit;
const aspect = (w.maxY - w.minY) / (w.maxX - w.minX);
const cssH = Math.max(230, Math.min(250, cssW * aspect));
const dpr = 3;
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
  const pts = focus.map((i) => inst.toCanvas(layout.stopsXy[i][0], layout.stopsXy[i][1]));
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
  const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  inst.mapView = { scale: zoom, ox: cssW / 2 - cx * zoom, oy: cssH / 2 - cy * zoom };
}
inst.renderMapCanvas();
const overlayDebug = window.__drawProposalOverlay(inst, document.getElementById("lg"));
window.__qa = {
  cssW, cssH, dpr,
  mapView: inst.mapView || { scale: 1, ox: 0, oy: 0 },
  stopIndex, introSelected: introSel,
  geoDebug: inst.geoDebug || null,
  stopPoints: inst.stopPoints || null,
  introPoint: inst.introPoint || null,
  overlay: overlayDebug,
  dataFlags: { mapSchematic: inst.data.mapSchematic, mapGeoFit: inst.data.mapGeoFit, mapHeight: inst.data.mapHeight ?? null }
};
window.__qaReady = true;
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>jinci map proposal preview 20261008 v02 (JC-M001/M002 fix; route_unverified, no legs)</title>
<style>html,body{margin:0;padding:0;background:#f7f4ec}canvas{display:block}</style>
</head>
<body>
<canvas id="cv"></canvas>
<canvas id="lg"></canvas>
<script>window.__ROUTE__ = ${esc(JSON.stringify(route))};</script>
<script>window.__LAYOUT__ = ${esc(JSON.stringify(layout))};</script>
<script>window.__PAGESRC__ = ${esc(JSON.stringify(pageSrc))};</script>
<script>window.__drawProposalOverlay = ${overlayFn.toString()};</script>
<script>${harnessCode}</script>
</body>
</html>
`;
fs.writeFileSync(path.join(outDir, "harness.html"), html);
console.log("harness written:", path.join(outDir, "harness.html"), (html.length / 1024).toFixed(1), "KB");
console.log("JC-M001 patch: intro「开场」text label omitted at shared anchor (2 call sites patched); 起 disc kept");
console.log("JC-M002 legend: 编号=站点顺序 / 开场(入口) / 讲解终点(难老泉)·非出口");
console.log("route:", route.id, route.stops.length, "stops; routeLegs:", layout.features.routeLegs.length, "(must be 0); buildings:", layout.features.buildings.length, "roads:", layout.features.roads.length);
