// Generate a self-contained PROPOSAL-preview harness for datong-city map
// (parent-review 20260916-v08: P022 direction + missing-segment user note,
// P023 legend). The map itself is rendered by the VERBATIM miniprogram page
// module (miniprogram/miniprogram/pages/route/index.js) exactly as the
// 20260916 real-render harness did; AFTER the page render returns, a clearly
// separated proposal layer is drawn:
//   (a) direction chevrons along each drawn routeLeg (geo mode has none);
//   (b) small grey gap ticks at the two documented missing-segment endpoints
//       (no fictional connector is drawn between them);
//   (c) a zoom-gated grey label near the temple gap ("回返段未绘制·按现场标识");
//   (d) a legend strip on a SECOND canvas below the map (page-level element
//       proposal, so the map canvas itself keeps zero overlap).
// Shared files are READ only. Output: overlay-preview-20260917/harness.html.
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
const layoutPath = path.join(root, "data-expansion/longrun-20260915/datong-city/map-source/route-layout-proposal-20260916.json");
const layout = JSON.parse(fs.readFileSync(layoutPath, "utf8"))["datong-city"];
if (!layout.geoFit || !layout.stopsXy || !layout.features) throw new Error("layout missing geoFit/stopsXy/features");
if (!Array.isArray(layout.features.routeLegs) || layout.features.routeLegs.length !== 4) throw new Error("expected 4 routeLegs");

const outDir = path.join(here, "overlay-preview-20260917");
fs.mkdirSync(outDir, { recursive: true });
const esc = (s) => s.replace(/<\/script/gi, "<\\/script");

// Self-contained proposal overlay; injected via Function.toString(), runs in
// the browser. Everything the page does not draw today lives here and only
// here, so the boundary stays auditable. Returns debug info for __qa.
const overlayFn = function (inst, legendCanvas) {
  const dbg = { arrows: [], gapTicks: [], gapLabels: [], legend: null, skipped: [] };
  const ctx = inst.canvasCtx;
  const mv = inst.mapView || { scale: 1, ox: 0, oy: 0 };
  const k = 1 / mv.scale; // fit units per screen px (symbols stay screen-constant)
  const layout = inst.data.detail.layout;
  const legs = (layout.features && layout.features.routeLegs) || [];
  const RED = "#a83d31";
  const gd = inst.geoDebug || { discs: [], labels: [] };
  const hitsExisting = (rr) =>
    gd.labels.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1)) ||
    gd.discs.some((d) => !(rr.x1 < d.x - d.rOuter - 2 || rr.x0 > d.x + d.rOuter + 2 || rr.y1 < d.y - d.rOuter - 2 || rr.y0 > d.y + d.rOuter + 2));

  // ---- (a) direction chevrons on each drawn leg --------------------------
  // current ctx transform is still dpr*mapView (page leaves it that way), so
  // drawing in toCanvas() fit coordinates lands exactly on the route.
  ctx.save();
  legs.forEach((leg, li) => {
    if (!leg || leg.length < 2) return;
    const pts = leg.map((p) => inst.toCanvas(p[0], p[1]));
    const cum = [0];
    for (let i = 1; i < pts.length; i += 1) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = cum[cum.length - 1];
    const screenLen = total * mv.scale;
    const fracs = screenLen > 240 ? [0.25, 0.5, 0.75] : [0.55];
    fracs.forEach((f) => {
      // pick the first non-colliding spot along the leg near the ideal frac
      let placed = false;
      for (const ff of [f, f - 0.08, f + 0.08, f - 0.16, f + 0.16, f - 0.24, f + 0.24]) {
        const fc = Math.min(0.85, Math.max(0.15, ff));
        const target = total * fc;
        let i = 1;
        while (i < cum.length - 1 && cum[i] < target) i += 1;
        const seg = cum[i] - cum[i - 1] || 1;
        const t = (target - cum[i - 1]) / seg;
        const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t;
        const y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
        const ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
        const rr = { x0: x - 5 * k, y0: y - 5 * k, x1: x + 5 * k, y1: y + 5 * k };
        if (hitsExisting(rr)) continue;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(6.2 * k, 0);
        ctx.lineTo(-3.4 * k, 4.0 * k);
        ctx.lineTo(-1.4 * k, 0);
        ctx.lineTo(-3.4 * k, -4.0 * k);
        ctx.closePath();
        ctx.fillStyle = RED;
        ctx.fill();
        ctx.restore();
        dbg.arrows.push({ leg: li + 1, x, y, ang });
        placed = true;
        break;
      }
      if (!placed) dbg.skipped.push({ kind: "arrow", leg: li + 1, frac: f });
    });
  });

  // ---- (b) gap ticks at the documented missing-segment endpoints ---------
  // missingSegments (geo JSON meta): leg2.end→leg3.start (temple interior
  // return), leg3.end→leg4.start (scenic-area return). Ticks only; NO line
  // between the endpoints (parent-review v08: 不可补虚构连接).
  const gaps = [
    { a: legs[1][legs[1].length - 1], b: legs[2][0], id: "gap1_temple_return" },
    { a: legs[2][legs[2].length - 1], b: legs[3][0], id: "gap2_jiulongbi_return" }
  ];
  gaps.forEach((g, gi) => {
    [["a", g.a, legs[gi + 1]], ["b", g.b, legs[gi + 2]]].forEach(([side, pt, leg]) => {
      const idx = side === "a" ? leg.length - 1 : 0;
      const other = side === "a" ? leg[idx - 1] : leg[1];
      const p0 = inst.toCanvas(pt[0], pt[1]);
      const p1 = inst.toCanvas(other[0], other[1]);
      const ang = Math.atan2(p0[1] - p1[1], p0[0] - p1[0]); // outward direction
      const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(p0[0] + nx * 3.6 * k, p0[1] + ny * 3.6 * k);
      ctx.lineTo(p0[0] - nx * 3.6 * k, p0[1] - ny * 3.6 * k);
      ctx.strokeStyle = "#7d7466";
      ctx.lineWidth = 1.8 * k;
      ctx.lineCap = "butt";
      ctx.stroke();
      dbg.gapTicks.push({ gap: g.id, side, x: p0[0], y: p0[1] });
    });
  });

  // ---- (c) zoom-gated label near the temple gap --------------------------
  if (mv.scale > 1.15) {
    ctx.font = `${9.5 * k}px sans-serif`;
    const g = gaps[0];
    const pa = inst.toCanvas(g.a[0], g.a[1]);
    const pb = inst.toCanvas(g.b[0], g.b[1]);
    const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2;
    const text = "回返段未绘制·按现场标识";
    const tw = ctx.measureText(text).width;
    const v0x = -mv.ox / mv.scale, v1x = (inst.canvasCssWidth - mv.ox) / mv.scale;
    const v0y = -mv.oy / mv.scale, v1y = (inst.canvasCssHeight - mv.oy) / mv.scale;
    const segHitsRect = (ax, ay, bx, by, r) => {
      // sample the leader segment; good enough at these short lengths
      for (let s = 0; s <= 8; s += 1) {
        const px = ax + (bx - ax) * (s / 8), py = ay + (by - ay) * (s / 8);
        if (px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1) return true;
      }
      return false;
    };
    const discRects = gd.discs.map((d) => ({ x0: d.x - d.rOuter - 2, y0: d.y - d.rOuter - 2, x1: d.x + d.rOuter + 2, y1: d.y + d.rOuter + 2 }));
    const allRects = [...gd.labels, ...discRects];
    outer: for (const rad of [18, 28, 40, 54, 70, 88]) {
      for (let deg = 0; deg < 360; deg += 30) {
        const a = (deg * Math.PI) / 180;
        const cx = mx + Math.cos(a) * rad * k; // rad in screen px
        const cy = my + Math.sin(a) * rad * k;
        const rr = { x0: cx - tw / 2 - 1, y0: cy - 6 * k, x1: cx + tw / 2 + 1, y1: cy + 6 * k };
        if (rr.x0 < v0x + 2 || rr.x1 > v1x - 2 || rr.y0 < v0y + 2 || rr.y1 > v1y - 2) continue;
        if (hitsExisting(rr)) continue;
        // leader from label edge toward gap midpoint must not cross discs/labels
        if (allRects.some((r) => segHitsRect(cx, cy, mx, my, r))) continue;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 3 * k;
        ctx.strokeStyle = "rgba(247,244,236,0.9)";
        ctx.lineJoin = "round";
        ctx.strokeText(text, cx, cy);
        ctx.fillStyle = "#6e6558";
        ctx.fillText(text, cx, cy);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(mx, my);
        ctx.strokeStyle = "#9a917f";
        ctx.lineWidth = 0.8 * k;
        ctx.setLineDash([2.5 * k, 2.5 * k]);
        ctx.stroke();
        ctx.setLineDash([]);
        dbg.gapLabels.push({ gap: g.id, x: cx, y: cy, w: tw });
        break outer;
      }
    }
  }
  ctx.restore();

  // ---- (d) legend strip on the second canvas (page-element proposal) -----
  const lg = legendCanvas.getContext("2d");
  const dpr = inst.canvasDpr;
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
    lg.font = font || "10px sans-serif";
    const sx = x + 30;
    lg.textAlign = "left";
    lg.textBaseline = "middle";
    lg.fillStyle = "#33413d";
    sampleFn(x, y);
    lg.fillText(text, sx, y);
    const tw = lg.measureText(text).width;
    legendRects.push({ x0: x, y0: y - 7, x1: sx + tw, y1: y + 7, t: text });
    return sx + tw + 16;
  };
  const sRoute = (x, y) => {
    lg.strokeStyle = "rgba(255,252,244,0.9)"; lg.lineWidth = 4.2; lg.lineCap = "round";
    lg.beginPath(); lg.moveTo(x + 4, y); lg.lineTo(x + 24, y); lg.stroke();
    lg.strokeStyle = RED; lg.lineWidth = 2.4;
    lg.beginPath(); lg.moveTo(x + 4, y); lg.lineTo(x + 24, y); lg.stroke();
  };
  const sArrow = (x, y) => {
    lg.fillStyle = RED;
    lg.save(); lg.translate(x + 14, y);
    lg.beginPath(); lg.moveTo(6.2, 0); lg.lineTo(-3.4, 4); lg.lineTo(-1.4, 0); lg.lineTo(-3.4, -4); lg.closePath(); lg.fill();
    lg.restore();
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
  const sGap = (x, y) => {
    lg.strokeStyle = RED; lg.lineWidth = 2.4; lg.lineCap = "round";
    lg.beginPath(); lg.moveTo(x + 4, y); lg.lineTo(x + 11, y); lg.stroke();
    lg.beginPath(); lg.moveTo(x + 17, y); lg.lineTo(x + 24, y); lg.stroke();
    lg.strokeStyle = "#7d7466"; lg.lineWidth = 1.6; lg.lineCap = "butt";
    lg.beginPath(); lg.moveTo(x + 11, y - 3.4); lg.lineTo(x + 11, y + 3.4); lg.stroke();
    lg.beginPath(); lg.moveTo(x + 17, y - 3.4); lg.lineTo(x + 17, y + 3.4); lg.stroke();
  };

  let x = 10;
  const y1 = 12, y2 = 31.5, y3 = 49;
  x = item(x, y1, sRoute, "步行路线");
  x = item(x, y1, sArrow, "行走方向");
  x = item(x, y1, sStop, "站点顺序");
  x = item(x, y1, sIntro, "开场");
  x = 10;
  x = item(x, y2, sGap, "断口＝回返段未绘制，按现场标识");
  // third row: scale/attribution discipline (P016/P018/P020) in small grey
  const note = "底图 © OpenStreetMap contributors · 站点为要素锚点 · 全程里程未核实不标注";
  lg.font = "8.5px sans-serif";
  const nw = lg.measureText(note).width;
  lg.fillStyle = "#8a8172";
  lg.textAlign = "left";
  lg.textBaseline = "middle";
  lg.fillText(note, 10, y3);
  legendRects.push({ x0: 10, y0: y3 - 6, x1: 10 + nw, y1: y3 + 6, t: note });
  dbg.legend = { w: W, h: H, rects: legendRects, noteOverflow: nw + 18 > W };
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
  const pts = [0, 1, 2].map((i) => inst.toCanvas(layout.stopsXy[i][0], layout.stopsXy[i][1]));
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
<title>datong-city map P022/P023 proposal preview 20260917</title>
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
console.log("route:", route.id, route.stops.length, "stops; layout legs:", layout.features.routeLegs.map((l) => l.length).join("/"));
