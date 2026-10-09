// Generate a self-contained PROPOSAL-preview harness for datong-city map — v05 (2026-10-08).
// v01: data-expansion/parallel-20260917/visual/datong-city/map-overlay-harness-20260917.mjs
// v02: map-overlay-harness-20260921-v02.mjs — P026–P029 + 终点标识 per parent-review-20260917-v11.
// v03: map-overlay-harness-20260922-v03.mjs — VE-CT-07 collision-searched compass (eval 93ce0fd7…).
// v04: document-only correction (VE-CT-09), no product change.
// v05 fixes per parent-review-20260923-v02 (sha256 3e00d3e4…, map paragraph), registered by
//   visual-eval-20261006-v05 as DT-C-MAP-P01/P02/P03:
//   P01 不透明盘底+绘制顺序: v03 图中 3/4 号盘内杂线 = overlay 断口刻度落在位移后的盘内
//       (实测 tick 中心距盘心 6.5px/3.8px < r12)；1 号盘"1 像 L" = 选中盘 r13 与 r16.5 之间
//       的环形带透明，页面"开场"标签引线(开场标签先于全部站盘绘制)与 leg3 线从环带透出。
//       v05: overlay 最后按 geoDebug 原位置重绘全部编号盘——先按 rOuter 不透明铺底
//       (盖住环带与任何先绘线条),再复原 选中环/盘体/数字;断口刻度加盘体避让
//       (4→20px 逐级回拉,仍碰盘则按"宁缺不压"跳过,图例行2常驻解释)。
//   P02 默认态起点/开场/山门密集: 默认态(仅默认态)遮盖页面"开场"文字标签及其引线——
//       "起" 符号盘保留,图例行3 "起 开场" 已承载该含义;遮盖区涉及的道路线按页面原样式
//       (#b0a89a/0.9) 回补。zoom 态保持页面原样。此为页面层简化提案的预览演示,
//       接入仍需父代理授权(VE-CT-01 保持 open)。
//   P03 图例区分可走段与未核参考: 派生 layout 副本将 routeLegs 按证据分级拆分为
//       routeLegs=[leg3,leg4](街道段:OSM 共节点连通链在册,含已测绘人行横道/人行道链)
//       与 referenceLegs=[leg1,leg2](寺内段:仅 OSM 寺内步道几何,leg1 起点锚距例外在册,
//       均未现场核验)。页面只画街道段实线;寺内段由 overlay 以页面 connector 惯用语
//       ( casing + 红色虚线 1.6/[4,4] )绘制,不再使用相同实线。几何逐点未改。
//       图例新增"寺内参考段·按现场标识"虚线样符;不用"已核"字样——route_unverified
//       未解除,全部四段均无现场核验,区分依据仅为连通证据层级(见提案文档)。
// No geography/history claims added; no fabricated connections drawn; geometry unchanged.
// The map itself is rendered by the VERBATIM miniprogram page module
// (miniprogram/miniprogram/pages/route/index.js); AFTER the page render returns,
// the clearly separated proposal layer draws. Shared files are READ only.
// Output: overlay-preview-20261008/harness.html + route-layout-derived-20261008-v05.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../../..");
const pageSrc = fs.readFileSync(path.join(root, "miniprogram/miniprogram/pages/route/index.js"), "utf8");
const store = createRequire(path.join(root, "miniprogram/miniprogram/data/routes.js"))(path.join(root, "miniprogram/miniprogram/data/routes.js"));
const route = (store.routes || store).find((r) => r.id === "datong-city");
if (!route) throw new Error("datong-city route not found in store");
const layoutPath = path.join(root, "data-expansion/longrun-20260915/datong-city/map-source/route-layout-proposal-20260916.json");
const layoutOrig = JSON.parse(fs.readFileSync(layoutPath, "utf8"))["datong-city"];
if (!layoutOrig.geoFit || !layoutOrig.stopsXy || !layoutOrig.features) throw new Error("layout missing geoFit/stopsXy/features");
if (!Array.isArray(layoutOrig.features.routeLegs) || layoutOrig.features.routeLegs.length !== 4) throw new Error("expected 4 routeLegs");

// v05 derived layout (P03): split legs by evidence class. Geometry is copied
// point-for-point; only the grouping changes. The page draws only the street
// legs (solid); the overlay draws the temple-interior reference legs dashed.
const layout = JSON.parse(JSON.stringify(layoutOrig));
layout.features.referenceLegs = [layout.features.routeLegs[0], layout.features.routeLegs[1]];
layout.features.routeLegs = [layout.features.routeLegs[2], layout.features.routeLegs[3]];
layout.legEvidenceNote = "v05 派生副本:routeLegs=leg3/leg4 街道段(OSM 共节点连通在册);referenceLegs=leg1/leg2 寺内段(仅步道几何,未现场核验);几何与原 route-layout-proposal-20260916.json 逐点一致,仅分组。原文件未改。";

const outDir = path.join(here, "overlay-preview-20261008");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "route-layout-derived-20261008-v05.json"), JSON.stringify(layout));
const esc = (s) => s.replace(/<\/script/gi, "<\\/script");

// Self-contained proposal overlay; injected via Function.toString(), runs in
// the browser. Everything the page does not draw today lives here and only
// here, so the boundary stays auditable. Returns debug info for __qa.
const overlayFn = function (inst, legendCanvas) {
  const dbg = { refLegs: [], arrows: [], gapTicks: [], gapLabels: [], endMarker: null, screenFixed: null, legend: null, skipped: [], discRepaint: [], simplification: null };
  const ctx = inst.canvasCtx;
  const dpr = inst.canvasDpr;
  const mv = inst.mapView || { scale: 1, ox: 0, oy: 0 };
  const k = 1 / mv.scale; // fit units per screen px (symbols stay screen-constant)
  const layout = inst.data.detail.layout;
  const streets = (layout.features && layout.features.routeLegs) || [];
  const refLegs = (layout.features && layout.features.referenceLegs) || [];
  const RED = "#a83d31";
  const gd = inst.geoDebug || { discs: [], labels: [] };
  const hitsExisting = (rr) =>
    gd.labels.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1)) ||
    gd.discs.some((d) => !(rr.x1 < d.x - d.rOuter - 2 || rr.x0 > d.x + d.rOuter + 2 || rr.y1 < d.y - d.rOuter - 2 || rr.y0 > d.y + d.rOuter + 2)) ||
    chromeRects.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1));
  const segHitsRect = (ax, ay, bx, by, r) => {
    // sample the leader segment; good enough at these short lengths
    for (let s = 0; s <= 8; s += 1) {
      const px = ax + (bx - ax) * (s / 8), py = ay + (by - ay) * (s / 8);
      if (px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1) return true;
    }
    return false;
  };
  const discRects = gd.discs.map((d) => ({ x0: d.x - d.rOuter - 2, y0: d.y - d.rOuter - 2, x1: d.x + d.rOuter + 2, y1: d.y + d.rOuter + 2 }));
  // the page's world-space compass + scale bar sit at fixed toCanvas coords
  // (drawn at raw (w-30,30) / (14,h-12..h-20)); keep proposal labels off them
  const chromeRects = [
    { x0: inst.canvasCssWidth - 48, y0: 12, x1: inst.canvasCssWidth - 12, y1: 48 },
    { x0: 8, y0: inst.canvasCssHeight - 26, x1: 8 + 100 * 0.625 * inst.mapTransform().scale + 40, y1: inst.canvasCssHeight - 8 }
  ];

  // ---- (0) screen-fixed chrome planning (VE-CT-07) -----------------------
  // When zoomed, the proposal pins compass + scale bar to the SCREEN. Their
  // positions are chosen BEFORE any overlay label placement, collision-checked
  // against page labels/discs in screen space, and their rects are converted
  // back to world(fit) coords and pushed into chromeRects so hitsExisting()
  // keeps gap labels / end marker from sliding underneath them.
  const toScreen = (wx, wy) => [wx * mv.scale + mv.ox, wy * mv.scale + mv.oy];
  const screenRects = [
    ...gd.labels.map((p) => { const [a, b] = toScreen(p.x0, p.y0); const [c, d] = toScreen(p.x1, p.y1); return { x0: a, y0: b, x1: c, y1: d }; }),
    ...gd.discs.map((d) => { const [sx, sy] = toScreen(d.x, d.y); const rr = d.rOuter * mv.scale + 2; return { x0: sx - rr, y0: sy - rr, x1: sx + rr, y1: sy + rr }; })
  ];
  const hitsScreen = (rr) => screenRects.some((p) => !(rr.x1 < p.x0 || rr.x0 > p.x1 || rr.y1 < p.y0 || rr.y0 > p.y1));
  let compassPos = null;
  let barM = 100, barPx = 0;
  if (mv.scale > 1.05) {
    const W = inst.canvasCssWidth, H = inst.canvasCssHeight;
    // compass bounding: circle r16 at (cx,cy) + "N" glyph near cy+13
    outer2: for (const dy of [0, 22, 44, 66]) {
      for (const dx of [0, -40, -80]) {
        const cx = W - 30 + dx, cy = 30 + dy;
        const rr = { x0: cx - 19, y0: cy - 18, x1: cx + 19, y1: cy + 17 };
        if (rr.x0 < 4 || rr.x1 > W - 4 || rr.y0 < 4 || rr.y1 > H - 4) continue;
        if (hitsScreen(rr)) continue;
        compassPos = { x: cx, y: cy, displaced: dx !== 0 || dy !== 0 };
        break outer2;
      }
    }
    if (!compassPos) compassPos = { x: W - 30, y: 30, displaced: false, forced: true }; // no clean spot: keep corner, flag it
    const fit = inst.mapTransform().scale;
    for (const m of [100, 50, 25]) {
      barPx = m * 0.625 * fit * mv.scale;
      barM = m;
      if (barPx <= W * 0.35) break;
    }
    // world-space rects of the pinned chrome, so overlay labels avoid them
    chromeRects.push({
      x0: (compassPos.x - 19 - mv.ox) / mv.scale, y0: (compassPos.y - 18 - mv.oy) / mv.scale,
      x1: (compassPos.x + 19 - mv.ox) / mv.scale, y1: (compassPos.y + 17 - mv.oy) / mv.scale
    });
    chromeRects.push({
      x0: (10 - mv.ox) / mv.scale, y0: (H - 26 - mv.oy) / mv.scale,
      x1: (14 + barPx + 40 - mv.ox) / mv.scale, y1: (H - 8 - mv.oy) / mv.scale
    });
  }
  const allRects = [...gd.labels, ...discRects, ...chromeRects];
  const v0x = -mv.ox / mv.scale, v1x = (inst.canvasCssWidth - mv.ox) / mv.scale;
  const v0y = -mv.oy / mv.scale, v1y = (inst.canvasCssHeight - mv.oy) / mv.scale;

  // ---- (a0) temple-interior reference legs, drawn by the PROPOSAL layer ----
  // (P03) The page drew only the street legs (solid). These two legs carry the
  // page's own connector idiom (joinLegIndex style): same casing, dashed 1.6
  // red core — NOT the same solid line as the street legs.
  ctx.save();
  refLegs.forEach((leg, li) => {
    if (!leg || leg.length < 2) return;
    const trace = () => {
      ctx.beginPath();
      leg.forEach((p, pi) => {
        const [x, y] = inst.toCanvas(p[0], p[1]);
        if (pi === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
    };
    trace();
    ctx.strokeStyle = "rgba(255,252,244,0.85)";
    ctx.lineWidth = 4.8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    trace();
    ctx.strokeStyle = RED;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    dbg.refLegs.push({ leg: li + 1, pts: leg.length });
  });

  // ---- (a) direction chevrons on each drawn leg --------------------------
  // current ctx transform is still dpr*mapView (page leaves it that way), so
  // drawing in toCanvas() fit coordinates lands exactly on the route.
  // v05: leg numbering keeps the ORIGINAL 1..4 ids (temple 1/2, street 3/4)
  // so the debug payload stays comparable with v01–v03 captures.
  const allLegs = [...refLegs.map((l, i) => ({ pts: l, id: i + 1 })), ...streets.map((l, i) => ({ pts: l, id: i + 3 }))];
  allLegs.forEach(({ pts: leg, id: legId }) => {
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
        dbg.arrows.push({ leg: legId, x, y, ang });
        placed = true;
        break;
      }
      if (!placed) dbg.skipped.push({ kind: "arrow", leg: legId, frac: f });
    });
  });

  // ---- (b) gap ticks at the documented missing-segment endpoints ---------
  // missingSegments (geo JSON meta): leg2.end→leg3.start (temple interior
  // return), leg3.end→leg4.start (scenic-area return). Ticks only; NO line
  // between the endpoints (parent-review v08: 不可补虚构连接).
  // v02 (P029): each tick is pulled 4 screen px back along its leg so it sits
  // on the VISIBLE line end instead of touching a displaced disc edge; the
  // true endpoints are unchanged and recorded in the debug payload.
  // v05 (P01): pullback WALKS THE LEG POLYLINE (not the first-segment
  // straight line) with a ladder 4→32px and disc-rect avoidance — v03 ticks
  // landed INSIDE displaced discs 3/4 (6.5px/3.8px from centre < r12), and a
  // straight-line pull cannot follow leg3's north turn out of the disc ring.
  // The tick is drawn perpendicular to the LOCAL TANGENT at the walked point.
  // A tick that cannot clear every disc is skipped (宁缺不压; legend row 2
  // always explains the gaps).
  const walkLeg = (leg, fromEnd, dist) => {
    const pts = leg.map((pt) => inst.toCanvas(pt[0], pt[1]));
    const segs = [];
    if (fromEnd) for (let i = pts.length - 1; i > 0; i--) segs.push([pts[i], pts[i - 1]]);
    else for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
    let rem = dist;
    for (const [a, b] of segs) {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len === 0) continue;
      if (rem <= len) return { x: a[0] + dx * (rem / len), y: a[1] + dy * (rem / len), ang: Math.atan2(dy, dx) };
      rem -= len;
    }
    const last = segs[segs.length - 1];
    return { x: last[1][0], y: last[1][1], ang: Math.atan2(last[1][1] - last[0][1], last[1][0] - last[0][0]) };
  };
  const gaps = [
    { a: refLegs[1][refLegs[1].length - 1], b: streets[0][0], id: "gap1_temple_return", legA: refLegs[1], legB: streets[0] },
    { a: streets[0][streets[0].length - 1], b: streets[1][0], id: "gap2_jiulongbi_return", legA: streets[0], legB: streets[1] }
  ];
  gaps.forEach((g, gi) => {
    [["a", g.a, g.legA, true], ["b", g.b, g.legB, false]].forEach(([side, pt, leg, atEnd]) => {
      const p0 = inst.toCanvas(pt[0], pt[1]);
      let done = false;
      for (const pull of [4, 8, 12, 16, 20, 24, 28, 32]) {
        const w = walkLeg(leg, atEnd, pull * k);
        const bx = w.x, by = w.y, ang = w.ang; // local tangent at the walked point
        const rr = { x0: bx - 5 * k, y0: by - 5 * k, x1: bx + 5 * k, y1: by + 5 * k };
        if (discRects.some((d) => !(rr.x1 < d.x0 || rr.x0 > d.x1 || rr.y1 < d.y0 || rr.y0 > d.y1))) continue;
        const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(bx + nx * 4.2 * k, by + ny * 4.2 * k);
        ctx.lineTo(bx - nx * 4.2 * k, by - ny * 4.2 * k);
        ctx.strokeStyle = "#7d7466";
        ctx.lineWidth = 1.8 * k;
        ctx.lineCap = "butt";
        ctx.stroke();
        dbg.gapTicks.push({ gap: g.id, side, x: bx, y: by, pull, trueX: p0[0], trueY: p0[1] });
        done = true;
        break;
      }
      if (!done) dbg.skipped.push({ kind: "gapTick", gap: g.id, side });
    });
  });

  // ---- (c) gap note labels near BOTH gaps --------------------------------
  // Zoomed: full wording; default view: short form. Ring search around the gap
  // midpoint; label AND its leader must clear every disc/label, otherwise the
  // note is skipped (宁缺不压) — legend row 2 always explains the ticks.
  const placeGapLabel = (g) => {
    const text = mv.scale > 1.15 ? "回返段未绘制·按现场标识" : "回返段未绘制";
    ctx.font = `${9.5 * k}px sans-serif`;
    const pa = inst.toCanvas(g.a[0], g.a[1]);
    const pb = inst.toCanvas(g.b[0], g.b[1]);
    const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2;
    const tw = ctx.measureText(text).width;
    for (const rad of [18, 28, 40, 54, 70, 88, 110, 132]) {
      for (let deg = 0; deg < 360; deg += 30) {
        const a = (deg * Math.PI) / 180;
        const cx = mx + Math.cos(a) * rad * k; // rad in screen px
        const cy = my + Math.sin(a) * rad * k;
        const rr = { x0: cx - tw / 2 - 1, y0: cy - 6 * k, x1: cx + tw / 2 + 1, y1: cy + 6 * k };
        if (rr.x0 < v0x + 2 || rr.x1 > v1x - 2 || rr.y0 < v0y + 2 || rr.y1 > v1y - 2) continue;
        if (hitsExisting(rr)) continue;
        // leader from label toward gap midpoint must not cross discs/labels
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
        dbg.gapLabels.push({ gap: g.id, x: cx, y: cy, w: tw, text });
        return true;
      }
    }
    dbg.skipped.push({ kind: "gapLabel", gap: g.id });
    return false;
  };
  gaps.forEach(placeGapLabel);

  // ---- (c2) route END marker 终 at the street-leg-4 terminus (善化寺) -----
  // parent v11: 终点标识仍缺. Same symbol language as the page's 起 intro
  // disc; when the true spot is crowded the disc is displaced with a dashed
  // leader back to it (the page's own displaced-marker idiom). Skipped when
  // the terminus is outside the visible window (e.g. temple zoom states).
  {
    const lastLeg = streets[streets.length - 1];
    const endPt = lastLeg[lastLeg.length - 1];
    const ep = inst.toCanvas(endPt[0], endPt[1]);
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
          // leader follows the page's displaced-marker idiom: drawn regardless
          // of nearby discs (it necessarily starts beside the terminus disc),
          // but it must not cross any drawn LABEL text.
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

  // ---- (c3) default-state simplification (P02) ----------------------------
  // Parent 20260923-v02: 默认起点/开场/华严寺山门密集，仍需简化. The 起 disc
  // already means 开场 and legend row 3 says so; the page's displaced "开场"
  // text label + its leader are therefore redundant in the DEFAULT view.
  // Proposal preview: cover that label (with the page's own bg gradient) and
  // its leader, then restore any base-map road line crossing the covered rect
  // (roads are re-stroked in the page's exact style). Zoom states untouched —
  // the label stays there. VE-CT-01 stays open; page integration still needs
  // parent authorization. This is a preview of the proposed page behaviour.
  if (mv.scale <= 1.05) {
    const lab = gd.labels.find((l) => l.t === "开场");
    const intro = inst.introPoint;
    if (lab && intro) {
      const H = inst.canvasCssHeight;
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, "#f7f4ec");
      grad.addColorStop(1, "#f1ede3");
      ctx.save();
      ctx.fillStyle = grad;
      ctx.fillRect(lab.x0 - 3 * k, lab.y0 - 3 * k, (lab.x1 - lab.x0) + 6 * k, (lab.y1 - lab.y0) + 6 * k);
      // erase the leader (page drew it from the intro disc edge to the label)
      const lcx = (lab.x0 + lab.x1) / 2;
      ctx.beginPath();
      ctx.moveTo(intro.x, intro.y + 10 * k);
      ctx.lineTo(lcx, lab.y0 + 6 * k);
      ctx.strokeStyle = "#f4f1e8";
      ctx.lineWidth = 1.8 * k;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
      // restore base-map road lines crossing the covered rect (page style)
      const cover = { x0: lab.x0 - 4 * k, y0: lab.y0 - 4 * k, x1: lab.x1 + 4 * k, y1: lab.y1 + 4 * k };
      let restored = 0;
      ((layout.features && layout.features.roads) || []).forEach((r) => {
        if (!r || r.length < 2) return;
        const pts = r.map((p) => inst.toCanvas(p[0], p[1]));
        const rx0 = Math.min(...pts.map((p) => p[0])), rx1 = Math.max(...pts.map((p) => p[0]));
        const ry0 = Math.min(...pts.map((p) => p[1])), ry1 = Math.max(...pts.map((p) => p[1]));
        if (rx1 < cover.x0 || rx0 > cover.x1 || ry1 < cover.y0 || ry0 > cover.y1) return;
        ctx.beginPath();
        pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.strokeStyle = "#b0a89a";
        ctx.lineWidth = 0.9;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
        restored += 1;
      });
      dbg.simplification = { coveredLabel: "开场", rect: { x0: lab.x0, y0: lab.y0, x1: lab.x1, y1: lab.y1 }, roadsRestored: restored };
    }
  }

  // ---- (c4) opaque disc repaint (P01), LAST among map-space elements -----
  // The page fills discs white/red but leaves the selected disc's ring annulus
  // (r13..r16.5) transparent, and page/overlay lines drawn after or through
  // (displaced-label leaders, gap ticks, leg lines) can sit inside a displaced
  // disc or show through the annulus — v03: ticks inside discs 3/4, the 开场
  // leader sliver through disc 1's ring making "1" read like "L". Repaint
  // every page disc IN PLACE from geoDebug: opaque backing to rOuter first,
  // then ring/disc/numeral, replicating the page's exact symbol spec.
  {
    const intro = inst.introPoint;
    const sps = inst.stopPoints || [];
    gd.discs.forEach((d) => {
      let numeral = null, isIntro = false, stopIdx = -1;
      if (intro && Math.abs(intro.x - d.x) < 0.01 && Math.abs(intro.y - d.y) < 0.01) {
        isIntro = true; numeral = "起";
      } else {
        for (let i = 0; i < sps.length; i += 1) {
          if (sps[i] && Math.abs(sps[i].x - d.x) < 0.01 && Math.abs(sps[i].y - d.y) < 0.01) { stopIdx = i; break; }
        }
        if (stopIdx >= 0) numeral = String(stopIdx + 1);
      }
      if (!numeral) { dbg.discRepaint.push({ x: d.x, y: d.y, skipped: "unmatched" }); return; }
      ctx.save();
      // opaque backing to the OUTER symbol edge (covers annulus + any line
      // that ended up inside the disc footprint)
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.rOuter, 0, Math.PI * 2);
      ctx.fillStyle = "#fff";
      ctx.fill();
      if (isIntro) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.strokeStyle = RED;
        ctx.lineWidth = 1.6 * k;
        ctx.stroke();
        ctx.fillStyle = RED;
        ctx.font = `bold ${10 * k}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("起", d.x, d.y);
      } else if (d.sel) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.rOuter, 0, Math.PI * 2);
        ctx.strokeStyle = RED;
        ctx.lineWidth = 2.5 * k;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(d.x, d.y, 13 * k, 0, Math.PI * 2); // R_SEL, screen-constant
        ctx.fillStyle = RED;
        ctx.fill();
        ctx.strokeStyle = "#16211f";
        ctx.lineWidth = 2 * k;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = `bold ${11 * k}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(numeral, d.x, d.y);
      } else {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.strokeStyle = "#16211f";
        ctx.lineWidth = 2 * k;
        ctx.stroke();
        ctx.fillStyle = "#16211f";
        ctx.font = `bold ${11 * k}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(numeral, d.x, d.y);
      }
      ctx.restore();
      dbg.discRepaint.push({ x: d.x, y: d.y, numeral, sel: !!d.sel, intro: isIntro });
    });
  }
  ctx.restore();

  // ---- (d) screen-fixed compass + scale bar when zoomed (P027, VE-CT-07) --
  // The page draws both in world space, so they pan out of view at zoom
  // (v01 doc §5.3). Proposal: pin them to the screen; the bar length is
  // recomputed at the CURRENT scale (0.625 layout units per metre) and steps
  // down 100→50→25 m rather than keeping a fixed 100 m line. v03: the compass
  // is drawn at the collision-searched position from section (0), not blindly
  // at the corner — the v02 corner position overlapped the 钟楼 label.
  if (mv.scale > 1.05 && compassPos) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = inst.canvasCssWidth, H = inst.canvasCssHeight;
    const cx = compassPos.x, cy = compassPos.y;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,250,238,0.6)";
    ctx.fill();
    ctx.strokeStyle = "rgba(22,33,31,0.3)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 5.5, cy + 6); ctx.lineTo(cx, cy + 3); ctx.lineTo(cx - 5.5, cy + 6);
    ctx.closePath();
    ctx.fillStyle = "#16211f";
    ctx.fill();
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", cx, cy + 13);
    ctx.strokeStyle = "#5d564a";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(14, H - 12); ctx.lineTo(14 + barPx, H - 12); ctx.stroke();
    ctx.font = "9px sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "#5d564a";
    ctx.fillText(`${barM} m`, 14, H - 20);
    ctx.restore();
    dbg.screenFixed = {
      compass: { x: cx, y: cy, displaced: !!compassPos.displaced, forced: !!compassPos.forced },
      scaleBarMeters: barM,
      scaleBarPx: Math.round(barPx * 10) / 10
    };
  }

  // ---- (e) legend strip on the second canvas (page-element proposal) -----
  // v05 (P03): the route sample is split into street (solid) and temple
  // reference (dashed) entries so the unverified-by-field segments no longer
  // share the same solid line. No "已核" claim: route_unverified stands; the
  // distinction is the documented connectivity-evidence level only.
  const lg = legendCanvas.getContext("2d");
  const W = inst.canvasCssWidth, H = 74;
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
    // P026: style the text AFTER the glyph — v01 let the glyph's font/align
    // leak into fillText, causing the overlap and baseline mismatch.
    sampleFn(x, y);
    lg.font = font || "10px sans-serif";
    lg.textAlign = "left";
    lg.textBaseline = "middle";
    lg.fillStyle = "#33413d";
    const sx = x + 30;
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
  const sRef = (x, y) => {
    lg.strokeStyle = "rgba(255,252,244,0.9)"; lg.lineWidth = 4.2; lg.lineCap = "round";
    lg.beginPath(); lg.moveTo(x + 4, y); lg.lineTo(x + 24, y); lg.stroke();
    lg.strokeStyle = RED; lg.lineWidth = 1.6;
    lg.setLineDash([4, 4]);
    lg.beginPath(); lg.moveTo(x + 4, y); lg.lineTo(x + 24, y); lg.stroke();
    lg.setLineDash([]);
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
  const sEnd = (x, y) => {
    lg.beginPath(); lg.arc(x + 14, y, 5.5, 0, Math.PI * 2);
    lg.fillStyle = "#fff"; lg.fill();
    lg.strokeStyle = RED; lg.lineWidth = 1.4; lg.stroke();
    lg.fillStyle = RED; lg.font = "bold 7px sans-serif";
    lg.textAlign = "center"; lg.textBaseline = "middle"; lg.fillText("终", x + 14, y + 0.5);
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
  const y1 = 11, y2 = 28.5, y3 = 46, y4 = 63.5;
  x = item(x, y1, sRoute, "街道段");
  x = item(x, y1, sArrow, "行走方向");
  x = item(x, y1, sStop, "站点顺序");
  x = 10;
  x = item(x, y2, sRef, "寺内参考段·按现场标识");
  x = item(x, y2, sGap, "断口＝回返段未绘制");
  x = 10;
  x = item(x, y3, sIntro, "开场");
  x = item(x, y3, sEnd, "善化寺");
  // bottom row: OSM attribution (P018) + visitor-facing precision wording
  // (parent v11 P028: "站点位置约示；步行以现场标识为准"). The technical
  // anchor/mileage definitions stay in the proposal doc, not on the page.
  const note = "底图 © OpenStreetMap contributors · 站点位置约示 · 步行以现场标识为准";
  lg.font = "8.5px sans-serif";
  const nw = lg.measureText(note).width;
  lg.fillStyle = "#8a8172";
  lg.textAlign = "left";
  lg.textBaseline = "middle";
  lg.fillText(note, 10, y4);
  legendRects.push({ x0: 10, y0: y4 - 6, x1: 10 + nw, y1: y4 + 6, t: note });
  const maxX1 = Math.max(...legendRects.map((r) => r.x1));
  dbg.legend = { w: W, h: H, rects: legendRects, maxX1: Math.round(maxX1 * 10) / 10, noteOverflow: nw + 18 > W, rowOverflow: maxX1 > W - 4 };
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
<title>datong-city map proposal preview 20261008 v05 (DT-C-MAP-P01/P02/P03)</title>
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
console.log("route:", route.id, route.stops.length, "stops; street legs:", layout.features.routeLegs.map((l) => l.length).join("/"), "; reference legs:", layout.features.referenceLegs.map((l) => l.length).join("/"));
